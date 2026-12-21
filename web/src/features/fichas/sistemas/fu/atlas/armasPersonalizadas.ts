import type { TipoDeDano } from '@/lib/api/rolagens'
import { novoId } from '../../../componentes/edicao'
import { numerosVazios, type Atributo, type ItemDoInventario } from '../dados'
import type { LivroDoAtlas } from '../classes'
import type { CategoriaDeArma } from '../equipamento'

/**
 * Armas Personalizadas (Custom Weapons) do Atlas High Fantasy (p. 106–113): uma arma de duas mãos
 * de 300 zenit, que não é marcial por padrão, com três personalizações. Nomes em inglês incertos
 * (glossário); resumos nossos.
 */

export const CUSTO_BASE = 300
export const CUSTO_DA_MUTAVEL = 100
export const PERSONALIZACOES_POR_ARMA = 3

export interface Personalizacao {
  id: string
  nome: string
  /** Quantas das três personalizações ela ocupa. */
  vale: number
  /** Escolhê-la torna a arma marcial. */
  marcial: boolean
  resumo: string
}

export const PERSONALIZACOES: Personalizacao[] = [
  {
    id: 'defense-boost',
    nome: 'Aumento na Defesa',
    vale: 1,
    marcial: false,
    resumo:
      '+2 na Defesa, e conta como escudo equipado para requisitos de poderes (Maestria Defensiva, Esquiva).',
  },
  {
    id: 'magic-defense-boost',
    nome: 'Aumento na Defesa Mágica',
    vale: 1,
    marcial: true,
    resumo: '+2 na Defesa Mágica.',
  },
  { id: 'accurate', nome: 'Certeira', vale: 1, marcial: false, resumo: '+2 no teste de Precisão.' },
  {
    id: 'elemental',
    nome: 'Elemental',
    vale: 1,
    marcial: false,
    resumo: 'O dano vira de um tipo elemental à escolha (em vez de físico) e soma 2.',
  },
  {
    id: 'shifting',
    nome: 'Mutável',
    vale: 1,
    marcial: false,
    resumo:
      'Tem uma segunda forma (outra arma personalizada, de graça; +100 zênites no total). Troca de forma no turno, antes ou depois da ação, uma vez por turno. Cada forma só pode ter uma característica.',
  },
  {
    id: 'powerful',
    nome: 'Poderosa',
    vale: 1,
    marcial: true,
    resumo:
      '+5 de dano (+7 em arma pesada). Não vale em arma arcana, em adaga nem junto com Rápida.',
  },
  {
    id: 'quick',
    nome: 'Rápida',
    vale: 2,
    marcial: true,
    resumo:
      'Ocupa duas personalizações. Na ação Ataque faz dois ataques (mesmo alvo ou não), nas regras de ataque com duas armas.',
  },
]

export const personalizacaoDoCatalogo = (id: string) => PERSONALIZACOES.find((p) => p.id === id)

export interface EspecDaForma {
  categoria: CategoriaDeArma
  distancia: boolean
  precisao: readonly [Atributo, Atributo]
  personalizacoes: string[]
  /** O tipo do dano da Elemental. */
  elemento?: TipoDeDano
}

export const PRECISOES: {
  valor: string
  rotulo: string
  atributos: readonly [Atributo, Atributo]
}[] = [
  { valor: 'dex-ins', rotulo: 'DES + AST', atributos: ['dex', 'ins'] },
  { valor: 'dex-mig', rotulo: 'DES + VIG', atributos: ['dex', 'mig'] },
]

/** O que falta ou está errado na forma (null = pronta). */
export function problemaDaForma(e: EspecDaForma): string | null {
  const usadas = e.personalizacoes.reduce(
    (s, id) => s + (personalizacaoDoCatalogo(id)?.vale ?? 0),
    0,
  )
  if (usadas !== PERSONALIZACOES_POR_ARMA)
    return `Escolha ${PERSONALIZACOES_POR_ARMA} personalizações (Rápida conta duas): faltam ${PERSONALIZACOES_POR_ARMA - usadas}.`
  const tem = (id: string) => e.personalizacoes.includes(id)
  if (tem('powerful') && (e.categoria === 'arcane' || e.categoria === 'dagger' || tem('quick')))
    return 'Poderosa não vale em arma arcana, em adaga nem com Rápida.'
  if (tem('elemental') && !e.elemento) return 'Escolha o tipo de dano da Elemental.'
  return null
}

/** Os números de uma forma (HR + n, precisão, defesas). */
export function numerosDaForma(e: EspecDaForma) {
  const tem = (id: string) => e.personalizacoes.includes(id)
  const dano =
    5 + (tem('powerful') ? (e.categoria === 'heavy' ? 7 : 5) : 0) + (tem('elemental') ? 2 : 0)
  return {
    dano,
    tipo: (tem('elemental') && e.elemento ? e.elemento : 'physical') as TipoDeDano,
    bonusDePrecisao: tem('accurate') ? 2 : 0,
    defesa: tem('defense-boost') ? 2 : 0,
    defesaMagica: tem('magic-defense-boost') ? 2 : 0,
    marcial: e.personalizacoes.some((id) => personalizacaoDoCatalogo(id)?.marcial),
  }
}

/** O custo da arma: 300, mais 100 se for Shifting (a segunda forma é de graça). */
export const custoDaArma = (formas: EspecDaForma[]) =>
  CUSTO_BASE + (formas[0]?.personalizacoes.includes('shifting') ? CUSTO_DA_MUTAVEL : 0)

const nomeDasPersonalizacoes = (e: EspecDaForma) =>
  e.personalizacoes.map((id) => personalizacaoDoCatalogo(id)?.nome ?? id).join(', ')

/** O item do inventário de uma forma. `pair` liga as duas formas de uma arma Shifting. */
export function itemDaForma(
  nome: string,
  e: EspecDaForma,
  cost: number,
  form: 'I' | 'II',
  pair: string | null,
  id = novoId(),
  extra: {
    notas?: string
    bonusDePrecisao?: number
    dano?: number
    defesa?: number
    defesaMagica?: number
    tipo?: TipoDeDano
  } = {},
): ItemDoInventario {
  const n = numerosDaForma(e)
  const stats = {
    ...numerosVazios(),
    category: e.categoria,
    accuracy: [...e.precisao] as [Atributo, Atributo],
    accuracyBonus: extra.bonusDePrecisao ?? n.bonusDePrecisao,
    damage: extra.dano ?? n.dano,
    damageType: extra.tipo ?? n.tipo,
    twoHanded: true,
    ranged: e.distancia,
    martial: n.marcial,
    defense: extra.defesa ?? n.defesa,
    magicDefense: extra.defesaMagica ?? n.defesaMagica,
  }
  return {
    id,
    catalog: null,
    kind: 'weapon',
    name: nome,
    cost,
    qualities: '',
    notes: [`Personalizada: ${nomeDasPersonalizacoes(e)}.`, extra.notas].filter(Boolean).join(' '),
    stats,
    rare: null,
    custom: { customizations: e.personalizacoes, pair, form },
  }
}

/** Monta a arma (e a segunda forma, se for Shifting) pronta para a mochila. */
export function montarArma(nome: string, formas: EspecDaForma[]): ItemDoInventario[] {
  const custo = custoDaArma(formas)
  if (!formas[0].personalizacoes.includes('shifting') || formas.length < 2)
    return [itemDaForma(nome, formas[0], custo, 'I', null)]
  const id1 = novoId()
  const id2 = novoId()
  return [
    itemDaForma(`${nome} (forma I)`, formas[0], custo, 'I', id2, id1),
    itemDaForma(`${nome} (forma II)`, formas[1], 0, 'II', id1, id2),
  ]
}

// ---------------------------------------------------------------- exemplos do livro (p. 108–113)

interface FormaDeExemplo {
  nome: string
  spec: EspecDaForma
  /** Os números do livro, quando a versão rara muda o que a conta das personalizações daria. */
  numeros?: { bonusDePrecisao?: number; dano?: number; defesa?: number; defesaMagica?: number }
  notas?: string
}

export interface ArmaDeExemplo {
  id: string
  /** A família (a arma básica e a evolução rara). */
  familia: string
  nome: string
  custo: number
  rara: boolean
  /** O livro de onde vem (padrão: Atlas High Fantasy). */
  livro?: LivroDoAtlas
  formas: FormaDeExemplo[]
}

const f = (
  categoria: CategoriaDeArma,
  distancia: boolean,
  precisao: readonly [Atributo, Atributo],
  personalizacoes: string[],
  elemento?: TipoDeDano,
): EspecDaForma => ({ categoria, distancia, precisao, personalizacoes, elemento })
const DEX_VIG = ['dex', 'mig'] as const
const DEX_AST = ['dex', 'ins'] as const

export const ARMAS_DE_EXEMPLO: ArmaDeExemplo[] = [
  {
    id: 'dancing-daggers',
    familia: 'Adagas de corrente',
    nome: 'Adagas Dançantes',
    custo: 400,
    rara: false,
    formas: [
      {
        nome: 'Adagas Dançantes (forma I)',
        spec: f('dagger', false, DEX_VIG, ['quick', 'shifting']),
      },
      {
        nome: 'Adagas Dançantes (forma II)',
        spec: f('flail', true, DEX_VIG, ['accurate', 'shifting', 'powerful']),
      },
    ],
  },
  {
    id: 'blazing-chains',
    familia: 'Adagas de corrente',
    nome: 'Correntes Ardentes',
    custo: 1200,
    rara: true,
    formas: [
      {
        nome: 'Correntes Ardentes (forma I)',
        spec: f('dagger', false, DEX_VIG, ['quick', 'shifting'], 'fire'),
        numeros: { dano: 9 },
        notas: '+5 de dano contra demônios e mortos-vivos.',
      },
      {
        nome: 'Correntes Ardentes (forma II)',
        spec: f('flail', true, DEX_VIG, ['accurate', 'shifting', 'powerful'], 'fire'),
        numeros: { dano: 14 },
        notas: '+5 de dano contra demônios e mortos-vivos.',
      },
    ],
  },
  {
    id: 'grimoire-of-force',
    familia: 'Grimórios de combate',
    nome: 'Grimório da Força',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Grimório da Força',
        spec: f('arcane', true, DEX_AST, ['quick', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'grimoire-of-wind',
    familia: 'Grimórios de combate',
    nome: 'Grimório do Vento',
    custo: 1200,
    rara: true,
    formas: [
      {
        nome: 'Grimório do Vento',
        spec: f('arcane', true, DEX_AST, ['quick', 'magic-defense-boost'], 'air'),
        numeros: { bonusDePrecisao: 1, dano: 9 },
        notas: 'Dá imunidade a lento.',
      },
    ],
  },
  {
    id: 'thunder-gloves',
    familia: 'Luvas do Trovão',
    nome: 'Luvas do Trovão',
    custo: 400,
    rara: false,
    formas: [
      {
        nome: 'Luvas do Trovão (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting']),
      },
      {
        nome: 'Luvas do Trovão (forma II)',
        spec: f('firearm', false, DEX_VIG, ['accurate', 'shifting', 'powerful']),
      },
    ],
  },
  {
    id: 'earthquake',
    familia: 'Luvas do Trovão',
    nome: 'Terremoto',
    custo: 2000,
    rara: true,
    formas: [
      {
        nome: 'Terremoto (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting'], 'earth'),
        numeros: { dano: 5 },
        notas: 'Criaturas atingidas ficam atordoadas.',
      },
      {
        nome: 'Terremoto (forma II)',
        spec: f('firearm', false, DEX_VIG, ['accurate', 'shifting', 'powerful'], 'earth'),
        numeros: { dano: 10 },
        notas: 'Criaturas atingidas ficam atordoadas.',
      },
    ],
  },
  {
    id: 'hoplite-axe',
    familia: 'Meta-lanças',
    nome: 'Machado Hoplita',
    custo: 400,
    rara: false,
    formas: [
      {
        nome: 'Machado Hoplita (forma I)',
        spec: f('spear', false, DEX_VIG, ['accurate', 'shifting', 'defense-boost']),
      },
      {
        nome: 'Machado Hoplita (forma II)',
        spec: f('heavy', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'bolt'),
      },
    ],
  },
  {
    id: 'draconic-column',
    familia: 'Meta-lanças',
    nome: 'Coluna Dracônica',
    custo: 1600,
    rara: true,
    formas: [
      {
        nome: 'Coluna Dracônica (forma I)',
        spec: f('spear', false, DEX_VIG, ['accurate', 'shifting', 'defense-boost']),
        numeros: { dano: 9 },
        notas: 'Resistente a fogo e gelo.',
      },
      {
        nome: 'Coluna Dracônica (forma II)',
        spec: f('heavy', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'bolt'),
        numeros: { dano: 18, bonusDePrecisao: 0 },
        notas: 'Resistente a fogo e gelo.',
      },
    ],
  },
  {
    id: 'guardian-claymore',
    familia: 'Montantes do protetor',
    nome: 'Claymore Guardiã',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Claymore Guardiã',
        spec: f('sword', false, DEX_VIG, ['powerful', 'defense-boost', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'queens-sentinel',
    familia: 'Montantes do protetor',
    nome: 'Sentinela da Rainha',
    custo: 2700,
    rara: true,
    formas: [
      {
        nome: 'Sentinela da Rainha',
        spec: f(
          'sword',
          false,
          DEX_VIG,
          ['powerful', 'defense-boost', 'magic-defense-boost'],
          'light',
        ),
        numeros: { bonusDePrecisao: 1, dano: 14, defesa: 3, defesaMagica: 3 },
      },
    ],
  },
  {
    id: 'giant-shuriken',
    familia: 'Shuriken de duas mãos',
    nome: 'Shuriken Gigante',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Shuriken Gigante',
        spec: f('thrown', true, DEX_AST, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'subtle-presence',
    familia: 'Shuriken de duas mãos',
    nome: 'Presença Sutil',
    custo: 1600,
    rara: true,
    formas: [
      {
        nome: 'Presença Sutil',
        spec: f('thrown', true, DEX_AST, ['accurate', 'powerful', 'defense-boost'], 'ice'),
        numeros: { dano: 14 },
        notas: 'Os ataques com ela têm a propriedade multi (2).',
      },
    ],
  },
  {
    id: 'dark-memory',
    familia: 'Vingadoras',
    nome: 'Memória Sombria',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Memória Sombria',
        spec: f('bow', true, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'angel-destroyer',
    familia: 'Vingadoras',
    nome: 'Destruidora de Anjos',
    custo: 1600,
    rara: true,
    formas: [
      {
        nome: 'Destruidora de Anjos',
        spec: f('bow', true, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost'], 'dark'),
        numeros: { dano: 14 },
        notas: 'Ao atingir um alvo voando, pode forçá-lo a pousar na hora.',
      },
    ],
  },
  {
    id: 'gastrafetes',
    familia: 'Arbaletas pesadas',
    nome: 'Gastrafetas',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Gastrafetas',
        spec: f('bow', true, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'helepolis',
    familia: 'Arbaletas pesadas',
    nome: 'Helépole',
    custo: 1600,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Helépole',
        spec: f('bow', true, DEX_VIG, ['accurate', 'powerful', 'defense-boost'], 'fire'),
        numeros: { dano: 14 },
        notas: '+5 de dano contra criaturas lentas.',
      },
    ],
  },
  {
    id: 'hammer-drill',
    familia: 'Britadeiras',
    nome: 'Martelete',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Martelete',
        spec: f('spear', false, DEX_AST, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'self-destroyer',
    familia: 'Britadeiras',
    nome: 'Autodestruidor',
    custo: 1400,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Autodestruidor',
        spec: f('spear', false, DEX_AST, ['accurate', 'powerful', 'defense-boost'], 'earth'),
        numeros: { dano: 14 },
        notas:
          'Ao reduzir um inimigo a 0 PV com esta arma, recebe um material (escolhido pelo mestre) de valor até 100 × seu nível de Inventor.',
      },
    ],
  },
  {
    id: 'brass-key',
    familia: 'Chaves de corda',
    nome: 'Chave de Latão',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Chave de Latão',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'defense-boost'], 'bolt'),
      },
    ],
  },
  {
    id: 'rusted-key',
    familia: 'Chaves de corda',
    nome: 'Chave Oxidada',
    custo: 800,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Chave Oxidada',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'defense-boost'], 'bolt'),
        notas:
          'Todo o dano dos seus feitiços vira ar (não muda). Quando um aliado presente faz Guarda, pode trocar a chave por outra da mochila.',
      },
    ],
  },
  {
    id: 'eyre',
    familia: 'Dispara-chuvas',
    nome: 'Eyre',
    custo: 400,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Eyre (forma I)',
        spec: f('dagger', false, DEX_AST, ['defense-boost', 'magic-defense-boost', 'shifting']),
      },
      {
        nome: 'Eyre (forma II)',
        spec: f('firearm', true, DEX_AST, ['accurate', 'shifting', 'powerful']),
      },
    ],
  },
  {
    id: 'earnshaw',
    familia: 'Dispara-chuvas',
    nome: 'Earnshaw',
    custo: 1000,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Earnshaw (forma I)',
        spec: f(
          'dagger',
          false,
          DEX_AST,
          ['defense-boost', 'magic-defense-boost', 'shifting'],
          'dark',
        ),
        numeros: { dano: 9 },
        notas: 'Com um aliado de Laço de afeição na cena, o dano ignora Imunidades e Resistências.',
      },
      {
        nome: 'Earnshaw (forma II)',
        spec: f('firearm', true, DEX_AST, ['accurate', 'shifting', 'powerful'], 'dark'),
        numeros: { dano: 14 },
        notas: 'Com um aliado de Laço de afeição na cena, o dano ignora Imunidades e Resistências.',
      },
    ],
  },
  {
    id: 'rosenschwert',
    familia: 'Tesouras florais',
    nome: 'Rosenschwert',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Rosenschwert',
        spec: f('sword', false, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'crescent-shears',
    familia: 'Tesouras florais',
    nome: 'Tesouras Crescentes',
    custo: 1000,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Tesouras Crescentes',
        spec: f('sword', false, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost'], 'light'),
        numeros: { dano: 10 },
        notas: 'Ao usar Enxerto, pode apagar 1 seção do Relógio de Germinação.',
      },
    ],
  },
  {
    id: 'pickaxe',
    familia: 'Pás dos catadores de cristal',
    nome: 'Picareta',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Picareta',
        spec: f('heavy', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'vanguard-spade',
    familia: 'Pás dos catadores de cristal',
    nome: 'Pá do Prospector',
    custo: 1300,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Pá do Prospector',
        spec: f('heavy', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
        numeros: { dano: 16 },
        notas:
          'Resistente a dano de terra; ao sofrer dano de terra, recebe 50 zênites e recupera 1 PI.',
      },
    ],
  },
  {
    id: 'copper-rattles',
    familia: 'Sinos-meteoro',
    nome: 'Chocalhos de Cobre',
    custo: 400,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Chocalhos de Cobre (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting']),
      },
      {
        nome: 'Chocalhos de Cobre (forma II)',
        spec: f('flail', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'ice'),
      },
    ],
  },
  {
    id: 'water-bell',
    familia: 'Sinos-meteoro',
    nome: 'Sino d’Água',
    custo: 1500,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Sino d’Água (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting']),
        numeros: { dano: 9 },
        notas:
          'Depois de resolver uma invocação de água, pode fazer um ataque livre com esta arma (RA conta como 0 no dano).',
      },
      {
        nome: 'Sino d’Água (forma II)',
        spec: f('flail', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'ice'),
        numeros: { dano: 16 },
        notas:
          'Depois de resolver uma invocação de água, pode fazer um ataque livre com esta arma (RA conta como 0 no dano).',
      },
    ],
  },
  {
    id: 'escudo-gladio',
    familia: 'Aegislâminas',
    nome: 'Escudo Gládio',
    custo: 300,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Escudo Gládio',
        spec: f('sword', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'aegis-flamejante',
    familia: 'Aegislâminas',
    nome: 'Aegis Flamejante',
    custo: 2000,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Aegis Flamejante',
        spec: f('sword', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost'], 'fire'),
        numeros: { dano: 14 },
        notas:
          'Ao entrar no veículo pessoal em conflito, os módulos de arma causam +5 de dano e todo o dano vira fogo até você sair dele.',
      },
    ],
  },
  {
    id: 'lanca-explosiva',
    familia: 'Alabardas-morteiro',
    nome: 'Lança Explosiva',
    custo: 300,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Lança Explosiva',
        spec: f('firearm', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'boca-de-trovao',
    familia: 'Alabardas-morteiro',
    nome: 'Boca de Trovão',
    custo: 900,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Boca de Trovão',
        spec: f('firearm', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost'], 'bolt'),
        notas: '+5 de dano contra feras e monstros.',
      },
    ],
  },
  {
    id: 'quebra-muralha',
    familia: 'Botas blindadas',
    nome: 'Quebra-muralha',
    custo: 300,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Quebra-muralha',
        spec: f('brawling', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'botas-megatomicas',
    familia: 'Botas blindadas',
    nome: 'Botas Megatômicas',
    custo: 2100,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Botas Megatômicas',
        spec: f('brawling', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost'], 'earth'),
        numeros: { dano: 14 },
        notas: 'Criaturas atingidas ficam abaladas.',
      },
    ],
  },
  {
    id: 'chave-inglesa',
    familia: 'Chaves gigantes',
    nome: 'Chave Inglesa',
    custo: 300,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Chave Inglesa',
        spec: f('heavy', false, DEX_VIG, ['powerful', 'defense-boost', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'fixador',
    familia: 'Chaves gigantes',
    nome: 'Fixador',
    custo: 1000,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Fixador',
        spec: f('heavy', false, DEX_VIG, ['powerful', 'defense-boost', 'magic-defense-boost']),
        numeros: { dano: 16 },
        notas: 'No fim do seu turno em conflito, restaura 5 PV de um construto que você veja.',
      },
    ],
  },
  {
    id: 'girador-de-combustao',
    familia: 'Ioiôs de combustão',
    nome: 'Girador de Combustão',
    custo: 300,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Girador de Combustão',
        spec: f('flail', false, DEX_AST, ['elemental', 'quick'], 'fire'),
      },
    ],
  },
  {
    id: 'tornado-infernal',
    familia: 'Ioiôs de combustão',
    nome: 'Tornado Infernal',
    custo: 1600,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Tornado Infernal',
        spec: f('flail', false, DEX_AST, ['elemental', 'quick'], 'fire'),
        numeros: { bonusDePrecisao: 1, dano: 11 },
        notas:
          'Causa dano adicional igual ao número de vezes que você atingiu criaturas com esta arma na cena.',
      },
    ],
  },
  {
    id: 'calibre-noturno',
    familia: 'Maletas de espião',
    nome: 'Calibre Noturno',
    custo: 400,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Calibre Noturno (forma I)',
        spec: f('brawling', false, DEX_VIG, ['defense-boost', 'magic-defense-boost', 'shifting']),
      },
      {
        nome: 'Calibre Noturno (forma II)',
        spec: f('firearm', true, DEX_VIG, ['accurate', 'powerful', 'shifting']),
      },
    ],
  },
  {
    id: 'arquivo-frio',
    familia: 'Maletas de espião',
    nome: 'Arquivo Frio',
    custo: 1600,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Arquivo Frio (forma I)',
        spec: f(
          'brawling',
          false,
          DEX_VIG,
          ['defense-boost', 'magic-defense-boost', 'shifting'],
          'ice',
        ),
        numeros: { dano: 9 },
        notas:
          'Depois de um teste de Precisão, recupera 1 Ponto de Inventário por dado com 8 ou mais.',
      },
      {
        nome: 'Arquivo Frio (forma II)',
        spec: f('firearm', true, DEX_VIG, ['accurate', 'powerful', 'shifting'], 'ice'),
        numeros: { dano: 14 },
        notas:
          'Depois de um teste de Precisão, recupera 1 Ponto de Inventário por dado com 8 ou mais.',
      },
    ],
  },
  {
    id: 'ectorrifle',
    familia: 'Rifles de fluxo',
    nome: 'Ectorrifle',
    custo: 400,
    rara: false,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Ectorrifle (forma I)',
        spec: f('firearm', true, DEX_AST, ['accurate', 'powerful', 'shifting']),
      },
      {
        nome: 'Ectorrifle (forma II)',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'shifting'], 'light'),
      },
    ],
  },
  {
    id: 'esculapio',
    familia: 'Rifles de fluxo',
    nome: 'Esculápio',
    custo: 1200,
    rara: true,
    livro: 'techno-fantasy',
    formas: [
      {
        nome: 'Esculápio (forma I)',
        spec: f('firearm', true, DEX_AST, ['accurate', 'powerful', 'shifting']),
        numeros: { dano: 14 },
        notas: 'Com Poder Curativo, considera o NP nele 1 ponto maior (máximo NP 3).',
      },
      {
        nome: 'Esculápio (forma II)',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'shifting'], 'light'),
        numeros: { dano: 11 },
        notas: 'Com Poder Curativo, considera o NP nele 1 ponto maior (máximo NP 3).',
      },
    ],
  },
]

/** As formas do exemplo como itens prontos para a mochila (duas, se for Shifting). */
export function itensDoExemplo(a: ArmaDeExemplo): ItemDoInventario[] {
  const dupla = a.formas.length > 1
  const id1 = novoId()
  const id2 = novoId()
  return a.formas.map((fo, i) =>
    itemDaForma(
      fo.nome,
      fo.spec,
      i === 0 ? a.custo : 0,
      i === 0 ? 'I' : 'II',
      dupla ? (i === 0 ? id2 : id1) : null,
      i === 0 ? id1 : id2,
      {
        ...fo.numeros,
        notas: fo.notas,
        tipo: fo.spec.elemento,
      },
    ),
  )
}
