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
    nome: 'Defense Boost',
    vale: 1,
    marcial: false,
    resumo:
      '+2 na Defense, e conta como escudo equipado para requisitos de poderes (Defensive Mastery, Dodge).',
  },
  {
    id: 'magic-defense-boost',
    nome: 'Magic Defense Boost',
    vale: 1,
    marcial: true,
    resumo: '+2 na Magic Defense.',
  },
  { id: 'accurate', nome: 'Accurate', vale: 1, marcial: false, resumo: '+2 no Accuracy Check.' },
  {
    id: 'elemental',
    nome: 'Elemental',
    vale: 1,
    marcial: false,
    resumo: 'O dano vira de um tipo elemental à escolha (em vez de physical) e soma 2.',
  },
  {
    id: 'shifting',
    nome: 'Shifting',
    vale: 1,
    marcial: false,
    resumo:
      'Tem uma segunda forma (outra arma personalizada, de graça; +100 zenit no total). Troca de forma no turno, antes ou depois da ação, uma vez por turno. Cada forma só pode ter uma característica.',
  },
  {
    id: 'powerful',
    nome: 'Powerful',
    vale: 1,
    marcial: true,
    resumo:
      '+5 de dano (+7 em arma pesada). Não vale em arma arcana, em adaga nem junto com Quick.',
  },
  {
    id: 'quick',
    nome: 'Quick',
    vale: 2,
    marcial: true,
    resumo:
      'Ocupa duas personalizações. Na ação Attack faz dois ataques (mesmo alvo ou não), nas regras de ataque com duas armas.',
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
  { valor: 'dex-ins', rotulo: 'DEX + INS', atributos: ['dex', 'ins'] },
  { valor: 'dex-mig', rotulo: 'DEX + MIG', atributos: ['dex', 'mig'] },
]

/** O que falta ou está errado na forma (null = pronta). */
export function problemaDaForma(e: EspecDaForma): string | null {
  const usadas = e.personalizacoes.reduce(
    (s, id) => s + (personalizacaoDoCatalogo(id)?.vale ?? 0),
    0,
  )
  if (usadas !== PERSONALIZACOES_POR_ARMA)
    return `Escolha ${PERSONALIZACOES_POR_ARMA} personalizações (Quick conta duas): faltam ${PERSONALIZACOES_POR_ARMA - usadas}.`
  const tem = (id: string) => e.personalizacoes.includes(id)
  if (tem('powerful') && (e.categoria === 'arcane' || e.categoria === 'dagger' || tem('quick')))
    return 'Powerful não vale em arma arcana, em adaga nem com Quick.'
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
    familia: 'Chain Daggers',
    nome: 'Dancing Daggers',
    custo: 400,
    rara: false,
    formas: [
      {
        nome: 'Dancing Daggers (forma I)',
        spec: f('dagger', false, DEX_VIG, ['quick', 'shifting']),
      },
      {
        nome: 'Dancing Daggers (forma II)',
        spec: f('flail', true, DEX_VIG, ['accurate', 'shifting', 'powerful']),
      },
    ],
  },
  {
    id: 'blazing-chains',
    familia: 'Chain Daggers',
    nome: 'Blazing Chains',
    custo: 1200,
    rara: true,
    formas: [
      {
        nome: 'Blazing Chains (forma I)',
        spec: f('dagger', false, DEX_VIG, ['quick', 'shifting'], 'fire'),
        numeros: { dano: 9 },
        notas: '+5 de dano contra demônios e mortos-vivos.',
      },
      {
        nome: 'Blazing Chains (forma II)',
        spec: f('flail', true, DEX_VIG, ['accurate', 'shifting', 'powerful'], 'fire'),
        numeros: { dano: 14 },
        notas: '+5 de dano contra demônios e mortos-vivos.',
      },
    ],
  },
  {
    id: 'grimoire-of-force',
    familia: 'Combat Grimoires',
    nome: 'Grimoire of Force',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Grimoire of Force',
        spec: f('arcane', true, DEX_AST, ['quick', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'grimoire-of-wind',
    familia: 'Combat Grimoires',
    nome: 'Grimoire of Wind',
    custo: 1200,
    rara: true,
    formas: [
      {
        nome: 'Grimoire of Wind',
        spec: f('arcane', true, DEX_AST, ['quick', 'magic-defense-boost'], 'air'),
        numeros: { bonusDePrecisao: 1, dano: 9 },
        notas: 'Dá imunidade a slow.',
      },
    ],
  },
  {
    id: 'thunder-gloves',
    familia: 'Thunder Gloves',
    nome: 'Thunder Gloves',
    custo: 400,
    rara: false,
    formas: [
      {
        nome: 'Thunder Gloves (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting']),
      },
      {
        nome: 'Thunder Gloves (forma II)',
        spec: f('firearm', false, DEX_VIG, ['accurate', 'shifting', 'powerful']),
      },
    ],
  },
  {
    id: 'earthquake',
    familia: 'Thunder Gloves',
    nome: 'Earthquake',
    custo: 2000,
    rara: true,
    formas: [
      {
        nome: 'Earthquake (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting'], 'earth'),
        numeros: { dano: 5 },
        notas: 'Criaturas atingidas ficam dazed.',
      },
      {
        nome: 'Earthquake (forma II)',
        spec: f('firearm', false, DEX_VIG, ['accurate', 'shifting', 'powerful'], 'earth'),
        numeros: { dano: 10 },
        notas: 'Criaturas atingidas ficam dazed.',
      },
    ],
  },
  {
    id: 'hoplite-axe',
    familia: 'Meta-Spears',
    nome: 'Hoplite Axe',
    custo: 400,
    rara: false,
    formas: [
      {
        nome: 'Hoplite Axe (forma I)',
        spec: f('spear', false, DEX_VIG, ['accurate', 'shifting', 'defense-boost']),
      },
      {
        nome: 'Hoplite Axe (forma II)',
        spec: f('heavy', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'bolt'),
      },
    ],
  },
  {
    id: 'draconic-column',
    familia: 'Meta-Spears',
    nome: 'Draconic Column',
    custo: 1600,
    rara: true,
    formas: [
      {
        nome: 'Draconic Column (forma I)',
        spec: f('spear', false, DEX_VIG, ['accurate', 'shifting', 'defense-boost']),
        numeros: { dano: 9 },
        notas: 'Resistant a fire e ice.',
      },
      {
        nome: 'Draconic Column (forma II)',
        spec: f('heavy', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'bolt'),
        numeros: { dano: 18, bonusDePrecisao: 0 },
        notas: 'Resistant a fire e ice.',
      },
    ],
  },
  {
    id: 'guardian-claymore',
    familia: 'Protector’s Greatswords',
    nome: 'Guardian Claymore',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Guardian Claymore',
        spec: f('sword', false, DEX_VIG, ['powerful', 'defense-boost', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'queens-sentinel',
    familia: 'Protector’s Greatswords',
    nome: 'Queen’s Sentinel',
    custo: 2700,
    rara: true,
    formas: [
      {
        nome: 'Queen’s Sentinel',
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
    familia: 'Two-handed Shuriken',
    nome: 'Giant Shuriken',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Giant Shuriken',
        spec: f('thrown', true, DEX_AST, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'subtle-presence',
    familia: 'Two-handed Shuriken',
    nome: 'Subtle Presence',
    custo: 1600,
    rara: true,
    formas: [
      {
        nome: 'Subtle Presence',
        spec: f('thrown', true, DEX_AST, ['accurate', 'powerful', 'defense-boost'], 'ice'),
        numeros: { dano: 14 },
        notas: 'Os ataques com ela têm a propriedade multi (2).',
      },
    ],
  },
  {
    id: 'dark-memory',
    familia: 'Avengers',
    nome: 'Dark Memory',
    custo: 300,
    rara: false,
    formas: [
      {
        nome: 'Dark Memory',
        spec: f('bow', true, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost']),
      },
    ],
  },
  {
    id: 'angel-destroyer',
    familia: 'Avengers',
    nome: 'Angel Destroyer',
    custo: 1600,
    rara: true,
    formas: [
      {
        nome: 'Angel Destroyer',
        spec: f('bow', true, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost'], 'dark'),
        numeros: { dano: 14 },
        notas: 'Ao atingir um alvo voando, pode forçá-lo a pousar na hora.',
      },
    ],
  },
  {
    id: 'gastrafetes',
    familia: 'Heavy Crossbows',
    nome: 'Gastrafetes',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Gastrafetes',
        spec: f('bow', true, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'helepolis',
    familia: 'Heavy Crossbows',
    nome: 'Helepolis',
    custo: 1600,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Helepolis',
        spec: f('bow', true, DEX_VIG, ['accurate', 'powerful', 'defense-boost'], 'fire'),
        numeros: { dano: 14 },
        notas: '+5 de dano contra criaturas slow.',
      },
    ],
  },
  {
    id: 'hammer-drill',
    familia: 'Jackhammers',
    nome: 'Hammer Drill',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Hammer Drill',
        spec: f('spear', false, DEX_AST, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'self-destroyer',
    familia: 'Jackhammers',
    nome: 'Self-Destroyer',
    custo: 1400,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Self-Destroyer',
        spec: f('spear', false, DEX_AST, ['accurate', 'powerful', 'defense-boost'], 'earth'),
        numeros: { dano: 14 },
        notas:
          'Ao reduzir um inimigo a 0 PV com esta arma, recebe um material (escolhido pelo mestre) de valor até 100 × seu nível de Tinkerer.',
      },
    ],
  },
  {
    id: 'brass-key',
    familia: 'Wind-up Keys',
    nome: 'Brass Key',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Brass Key',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'defense-boost'], 'bolt'),
      },
    ],
  },
  {
    id: 'rusted-key',
    familia: 'Wind-up Keys',
    nome: 'Rusted Key',
    custo: 800,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Rusted Key',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'defense-boost'], 'bolt'),
        notas:
          'Todo o dano dos seus feitiços vira air (não muda). Quando um aliado presente faz Guard, pode trocar a chave por outra da mochila.',
      },
    ],
  },
  {
    id: 'eyre',
    familia: 'Rain-shooters',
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
    familia: 'Rain-shooters',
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
        notas: 'Com um aliado de Bond de afeição na cena, o dano ignora Immunities e Resistances.',
      },
      {
        nome: 'Earnshaw (forma II)',
        spec: f('firearm', true, DEX_AST, ['accurate', 'shifting', 'powerful'], 'dark'),
        numeros: { dano: 14 },
        notas: 'Com um aliado de Bond de afeição na cena, o dano ignora Immunities e Resistances.',
      },
    ],
  },
  {
    id: 'rosenschwert',
    familia: 'Floral Shears',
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
    familia: 'Floral Shears',
    nome: 'Crescent Shears',
    custo: 1000,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Crescent Shears',
        spec: f('sword', false, DEX_AST, ['accurate', 'powerful', 'magic-defense-boost'], 'light'),
        numeros: { dano: 10 },
        notas: 'Ao usar Graft, pode apagar 1 seção do Relógio de Germinação.',
      },
    ],
  },
  {
    id: 'pickaxe',
    familia: 'Crystal Gatherer Spades',
    nome: 'Pickaxe',
    custo: 300,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Pickaxe',
        spec: f('heavy', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
      },
    ],
  },
  {
    id: 'vanguard-spade',
    familia: 'Crystal Gatherer Spades',
    nome: 'Vanguard Spade',
    custo: 1300,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Vanguard Spade',
        spec: f('heavy', false, DEX_VIG, ['accurate', 'powerful', 'defense-boost']),
        numeros: { dano: 16 },
        notas: 'Resistant a dano earth; ao sofrer dano earth, recebe 50 zenit e recupera 1 IP.',
      },
    ],
  },
  {
    id: 'copper-rattles',
    familia: 'Meteor Bells',
    nome: 'Copper Rattles',
    custo: 400,
    rara: false,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Copper Rattles (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting']),
      },
      {
        nome: 'Copper Rattles (forma II)',
        spec: f('flail', false, DEX_VIG, ['elemental', 'shifting', 'powerful'], 'ice'),
      },
    ],
  },
  {
    id: 'water-bell',
    familia: 'Meteor Bells',
    nome: 'Water Bell',
    custo: 1500,
    rara: true,
    livro: 'natural-fantasy',
    formas: [
      {
        nome: 'Water Bell (forma I)',
        spec: f('brawling', false, DEX_VIG, ['quick', 'shifting']),
        numeros: { dano: 9 },
        notas:
          'Depois de resolver uma invocação de água, pode fazer um ataque livre com esta arma (RA conta como 0 no dano).',
      },
      {
        nome: 'Water Bell (forma II)',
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
        notas: 'Criaturas atingidas ficam shaken.',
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
          'Depois de um Accuracy Check, recupera 1 Ponto de Inventário por dado com 8 ou mais.',
      },
      {
        nome: 'Arquivo Frio (forma II)',
        spec: f('firearm', true, DEX_VIG, ['accurate', 'powerful', 'shifting'], 'ice'),
        numeros: { dano: 14 },
        notas:
          'Depois de um Accuracy Check, recupera 1 Ponto de Inventário por dado com 8 ou mais.',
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
        notas: 'Com Poder Curativo, considera o SL nele 1 ponto maior (máximo SL 3).',
      },
      {
        nome: 'Esculápio (forma II)',
        spec: f('arcane', true, DEX_AST, ['accurate', 'elemental', 'shifting'], 'light'),
        numeros: { dano: 11 },
        notas: 'Com Poder Curativo, considera o SL nele 1 ponto maior (máximo SL 3).',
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
