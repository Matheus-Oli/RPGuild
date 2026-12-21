import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo, DadosFu, ItemDoInventario, ModuloDoVeiculo, QualityDoItem } from '../dados'
import { numerosVazios } from '../dados'
import type { CategoriaDeArma } from '../equipamento'
import { qualityDoCatalogo, type TipoComQuality } from '../qualidades'
import { deDano } from '../textos'

/**
 * O Veículo Pessoal do Pilot (Atlas Techno Fantasy, p. 158–170 e 86–87): estruturas, módulos de
 * armadura, de arma e de suporte, os módulos raros de exemplo e os veículos prontos. Funções puras;
 * o NP (nível da Skill Personal Vehicle, o "NP" do livro) vem como parâmetro. Os nomes dos módulos são
 * os da edição brasileira (o inglês não está à mão: marcados como incertos no glossário); os resumos
 * são nossos.
 */

// ---------------------------------------------------------------- estruturas

export const ESTRUTURAS = ['exoskeleton', 'mecha', 'mount'] as const
export type Estrutura = (typeof ESTRUTURAS)[number]

export interface InfoDaEstrutura {
  id: Estrutura
  nome: string
  /** Tamanho da criatura que pilota (p. 65): rótulo com dica, sem bloqueio. */
  tamanho: 'Pequeno' | 'Médio'
  passageiros: string
  distancia: string
  maxArmas: number
  maxArmaduras: number
  resumo: string
  /** O custo que a estrutura dispensa nos poderes do Pilot. */
  gratis: string
}

export const INFO_DA_ESTRUTURA: Record<Estrutura, InfoDaEstrutura> = {
  exoskeleton: {
    id: 'exoskeleton',
    nome: 'Exoesqueleto',
    tamanho: 'Pequeno',
    passageiros: 'Nenhum',
    distancia: 'sem modificador',
    maxArmas: 2,
    maxArmaduras: 1,
    resumo: 'Armaduras energizadas e membros mecânicos. Até 2 módulos de arma e 1 de armadura.',
    gratis: 'Compressão Tecnológica sem custo em PI.',
  },
  mecha: {
    id: 'mecha',
    nome: 'Mecha',
    tamanho: 'Médio',
    passageiros: 'Nenhum',
    distancia: '×2',
    maxArmas: 2,
    maxArmaduras: 1,
    resumo: 'Grandes robôs pilotados por dentro. Até 2 módulos de arma e 1 de armadura.',
    gratis: '',
  },
  mount: {
    id: 'mount',
    nome: 'Montaria',
    tamanho: 'Médio',
    passageiros: 'Até um',
    distancia: '×2',
    maxArmas: 1,
    maxArmaduras: 1,
    resumo:
      'Animais de montaria, motos, caças pequenos e skates voadores. 1 módulo de arma e 1 de armadura.',
    gratis: 'Coração no Motor sem custo em PM.',
  },
}

/** O tamanho de cada estrutura no texto: o piloto de Exoesqueleto é Pequeno, o de Mecha e Montaria é Médio. */
export const NOME_DO_TAMANHO = {
  Pequeno: 'Pequeno (como um personagem)',
  Médio: 'Médio (veículos terrestres, caças, mechas)',
}

// ---------------------------------------------------------------- módulos

export type TipoDeModulo = 'weapon' | 'armor' | 'support'

export const NOME_DO_TIPO_DE_MODULO: Record<TipoDeModulo, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  support: 'Suporte',
}

interface ModuloBase {
  /** A chave gravada no `data` (`vehicle.modules[].catalog`). Nunca mude. */
  id: string
  nome: string
  tipo: TipoDeModulo
  custo: number
  /** O que o módulo faz, em palavras nossas. */
  nota: string
  /** Só nestas estruturas (ausente = qualquer). */
  apenas?: Estrutura[]
  /** Módulo raro de exemplo (p. 86–87). */
  raro?: boolean
}

export interface ModuloDeArma extends ModuloBase {
  tipo: 'weapon'
  categoria: CategoriaDeArma
  precisao: readonly [Atributo, Atributo]
  bonusDePrecisao: number
  /** O "n" do dano: HR + n. */
  dano: number
  tipoDeDano: TipoDeDano
  distancia: boolean
  /** Impede outros módulos de arma ativos (incluindo Escudo). */
  exclusivo?: boolean
  /** Conta como escudo equipado (Escudo, Defletor Reativo, Morfescudo): sem ataque, +2 em Defense e M. Defense. */
  escudo?: boolean
  /** Soma o NP em Personal Vehicle ao dano (Crescens). */
  danoPorNp?: boolean
  /** Bônus fixo na Defense enquanto pilota (Aerowitzer). */
  defesaExtra?: number
}

export interface ModuloDeArmadura extends ModuloBase {
  tipo: 'armor'
  /** Armadura marcial para poderes e efeitos; define Defense e M. Defense com valores fixos. */
  marcial: boolean
  defesaFixa: number | null
  defesaMagicaFixa: number | null
  /** Cobertura Flexível: soma ao dado de DEX. */
  defesa: number
  /** Cobertura Flexível: soma ao dado de INS. */
  defesaMagica: number
}

export interface ModuloDeSuporte extends ModuloBase {
  tipo: 'support'
  /** Quantos módulos ativos ele conta (Aéreo conta 2). */
  espacos: 1 | 2
}

export type ModuloDoCatalogo = ModuloDeArma | ModuloDeArmadura | ModuloDeSuporte

const arma = (
  id: string,
  nome: string,
  categoria: CategoriaDeArma,
  precisao: readonly [Atributo, Atributo],
  bonusDePrecisao: number,
  dano: number,
  {
    tipoDeDano = 'physical' as TipoDeDano,
    distancia = false,
    exclusivo = false,
    nota = '',
    custo = 500,
    raro = false,
    ...resto
  }: Partial<ModuloDeArma> = {},
): ModuloDeArma => ({
  tipo: 'weapon',
  id,
  nome,
  categoria,
  precisao,
  bonusDePrecisao,
  dano,
  tipoDeDano,
  distancia,
  exclusivo,
  nota,
  custo,
  ...(raro ? { raro } : {}),
  ...resto,
})

const cobertura = (
  id: string,
  nome: string,
  marcial: boolean,
  defesaFixa: number | null,
  defesaMagicaFixa: number | null,
  defesa: number,
  defesaMagica: number,
  nota: string,
): ModuloDeArmadura => ({
  tipo: 'armor',
  id,
  nome,
  custo: 500,
  marcial,
  defesaFixa,
  defesaMagicaFixa,
  defesa,
  defesaMagica,
  nota,
})

const suporte = (
  id: string,
  nome: string,
  nota: string,
  { espacos = 1 as 1 | 2, apenas }: { espacos?: 1 | 2; apenas?: Estrutura[] } = {},
): ModuloDeSuporte => ({
  tipo: 'support',
  id,
  nome,
  custo: 1000,
  nota,
  espacos,
  ...(apenas ? { apenas } : {}),
})

/** Módulos de armadura (p. 165). */
export const MODULOS_DE_ARMADURA: ModuloDeArmadura[] = [
  cobertura(
    'flexible-cover',
    'Cobertura Flexível',
    false,
    null,
    null,
    2,
    1,
    'Defesa = dado de DES +2; Defesa Mágica = dado de AST +1.',
  ),
  cobertura(
    'heavy-cover',
    'Cobertura Pesada',
    true,
    12,
    8,
    0,
    0,
    'Defesa 12 e Defesa Mágica 8 (marcial).',
  ),
  cobertura(
    'runic-cover',
    'Cobertura Rúnica',
    true,
    10,
    11,
    0,
    0,
    'Defesa 10 e Defesa Mágica 11 (marcial).',
  ),
  cobertura(
    'standard-cover',
    'Cobertura Padrão',
    true,
    11,
    10,
    0,
    0,
    'Defesa 11 e Defesa Mágica 10 (marcial).',
  ),
]

/** Módulos de arma (p. 166–167). */
export const MODULOS_DE_ARMA: ModuloDeArma[] = [
  arma('arcane', 'Arcano', 'arcane', ['dex', 'wlp'], 0, 8),
  arma('axe', 'Machado', 'heavy', ['dex', 'ins'], 0, 12),
  arma('blade', 'Lâmina', 'dagger', ['dex', 'ins'], 1, 6),
  arma('bow', 'Arco', 'bow', ['dex', 'ins'], 1, 12, {
    distancia: true,
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos.',
  }),
  arma('cannon', 'Canhão', 'firearm', ['dex', 'ins'], 0, 14, {
    distancia: true,
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos.',
  }),
  arma('claw', 'Garra', 'brawling', ['dex', 'ins'], 0, 8, {
    nota: 'Serve como mão livre para interagir com a cena.',
  }),
  arma('claymore', 'Claymore', 'brawling', ['dex', 'ins'], 1, 14, {
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos.',
  }),
  arma('esoteric', 'Esotérico', 'arcane', ['dex', 'wlp'], 0, 12, {
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos.',
  }),
  arma('maul', 'Malho', 'brawling', ['dex', 'ins'], 0, 10),
  arma('flamethrower', 'Lança-chamas', 'firearm', ['dex', 'ins'], 0, 8, { tipoDeDano: 'fire' }),
  arma('machine-gun', 'Metralhadora', 'firearm', ['dex', 'ins'], 0, 10, {
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos. Na ação Ataque, dá para fazer dois ataques separados em vez de um (mesmo alvo ou não), como ataque com duas armas: sem multi e com a RA do teste de Precisão contando 0 no dano.',
  }),
  arma('rifle', 'Rifle', 'firearm', ['dex', 'ins'], 0, 10, { distancia: true }),
  arma('scythe', 'Foice', 'heavy', ['dex', 'ins'], 0, 16, {
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos.',
  }),
  arma('spear', 'Lança', 'spear', ['dex', 'ins'], 0, 10),
  arma('sword', 'Espada', 'sword', ['dex', 'ins'], 1, 8),
  arma('trident', 'Tridente', 'spear', ['dex', 'ins'], 1, 14, {
    exclusivo: true,
    nota: 'Impede outros módulos de arma ativos.',
  }),
  {
    ...arma('shield', 'Escudo', 'brawling', ['dex', 'ins'], 0, 0, {
      nota: 'Conta como escudo equipado: +2 em Defesa e Defesa Mágica. Não ocupa a mão dominante sem Duplo Escudeiro (com ele, os Escudos Gêmeos dão +2 de dano por módulo Escudo ativo).',
      escudo: true,
      apenas: ['exoskeleton', 'mecha'],
    }),
  },
]

/** Módulos de suporte (p. 168–169). */
export const MODULOS_DE_SUPORTE: ModuloDeSuporte[] = [
  suporte(
    'aerial',
    'Aéreo',
    'O veículo voa e a distância vira ×3. Ataques corpo a corpo atingem voadores e quem está a bordo só é atingido por quem voa. Cessa em terra, em crise, ao dar cobertura (Guarda) e até seu próximo turno se alguém a bordo sofrer dano de ar, raio ou gelo.',
    { espacos: 2 },
  ),
  suporte(
    'anti-element',
    'Antielemento',
    'Ao ativar, escolha ar, fogo, gelo, raio ou terra: quem está a bordo é Resistente a esse dano enquanto ele ficar ativo.',
  ),
  suporte('seat', 'Assento', 'Leva um passageiro extra de tamanho humano.', {
    apenas: ['mecha', 'mount'],
  }),
  suporte(
    'expanded-cover',
    'Cobertura Expandida',
    'Com Cobertura Pesada, Rúnica ou Padrão ativa, os passageiros usam a Defesa e a Defesa Mágica dela (se forem melhores que as suas).',
    { apenas: ['mecha', 'mount'] },
  ),
  suporte(
    'counterstrike',
    'Contragolpe',
    'Quando alguém a bordo é atingido por ataque à distância, gaste 1 PI para causar 10 de dano físico ao atacante (15 do nível 20, 20 do nível 40).',
  ),
  suporte('excavation', 'Escavação', 'Luzes potentes e capacidade de escavar o solo.'),
  suporte(
    'quick-interface',
    'Interface Rápida',
    'Ao entrar no veículo no seu turno, num conflito, você faz uma ação a mais.',
  ),
  suporte(
    'magistatic',
    'Magistático',
    'Com arma arcana equipada, ao pagar o custo de um arcano, feitiço ou verso você recupera 5 PM (10 PM se o custo for 30 ou mais).',
  ),
  suporte(
    'advanced-aim',
    'Mira Avançada',
    '+2 nos testes de Precisão e nos testes de Magia de feitiços ofensivos.',
  ),
  suporte('navigator', 'Navegante', 'O veículo viaja na água e debaixo dela.'),
  suporte(
    'secondary-offense',
    'Ofensiva Secundária',
    'Ao ativar, escolha um módulo de arma inativo: enquanto ele ficar inativo, uma ação faz um ataque livre com ele.',
    { apenas: ['exoskeleton', 'mecha'] },
  ),
  suporte('power', 'Poder', '+2 nos testes opostos de força bruta ou resistência física.', {
    apenas: ['exoskeleton', 'mecha'],
  }),
  suporte(
    'sensor',
    'Sensor',
    '+2 nos testes abertos para examinar criaturas, itens e locais próximos.',
  ),
  suporte('turbo', 'Turbo', '+2 nos testes opostos de velocidade e manobras rápidas.'),
]

/** Módulos raros de exemplo (p. 86–87). */
export const MODULOS_RAROS: ModuloDoCatalogo[] = [
  arma('rare-richter-pliers', 'Alicate Richter', 'brawling', ['dex', 'ins'], 0, 12, {
    tipoDeDano: 'earth',
    custo: 800,
    raro: true,
    nota: 'Serve como mão livre para interagir com a cena.',
  }),
  arma('rare-dismantler', 'Desmontador', 'heavy', ['dex', 'ins'], 1, 12, {
    custo: 900,
    raro: true,
    nota: '+5 de dano contra construtos.',
  }),
  arma('rare-fimbulvetr-battery', 'Bateria Fimbulvetr', 'firearm', ['dex', 'ins'], 0, 10, {
    tipoDeDano: 'ice',
    distancia: true,
    custo: 1000,
    raro: true,
    nota: 'O dano ignora Resistências.',
  }),
  arma('rare-emp-cannon', 'Canhão de PEM', 'firearm', ['dex', 'ins'], 0, 14, {
    tipoDeDano: 'bolt',
    distancia: true,
    exclusivo: true,
    custo: 1100,
    raro: true,
    nota: 'Todo construto atingido por um ataque desta arma fica atordoado. Impede outros módulos de arma ativos.',
  }),
  arma('rare-vanguard-pike', 'Pique de Vanguarda', 'spear', ['dex', 'ins'], 1, 14, {
    exclusivo: true,
    custo: 1100,
    raro: true,
    nota: '+5 de dano na primeira rodada de cada conflito. Impede outros módulos de arma ativos.',
  }),
  arma('rare-crescens', 'Crescens', 'sword', ['dex', 'ins'], 1, 12, {
    custo: 1200,
    raro: true,
    danoPorNp: true,
    nota: 'Causa dano adicional igual ao NP em Veículo Pessoal.',
  }),
  arma('rare-grapple-maul', 'Garragancho', 'brawling', ['dex', 'ins'], 0, 10, {
    custo: 1200,
    raro: true,
    nota: 'Os ataques atingem criaturas voadoras.',
  }),
  arma('rare-arbalest-mk2', 'Arbalesta Mk II', 'bow', ['dex', 'ins'], 1, 16, {
    distancia: true,
    exclusivo: true,
    custo: 1300,
    raro: true,
    nota: '+5 de dano contra criaturas voadoras ou no ar. Impede outros módulos de arma ativos.',
  }),
  arma('rare-reactive-deflector', 'Defletor Reativo', 'brawling', ['dex', 'ins'], 0, 0, {
    custo: 1500,
    raro: true,
    escudo: true,
    apenas: ['exoskeleton', 'mecha'],
    nota: 'Todos os efeitos de um módulo Escudo. Com Contragolpe ativo, vale também quando um personagem a bordo é atingido por ataque corpo a corpo.',
  }),
  arma('rare-mercurialis', 'Mercurialis', 'arcane', ['dex', 'wlp'], 0, 12, {
    tipoDeDano: 'fire',
    exclusivo: true,
    custo: 1600,
    raro: true,
    nota: 'Feitiço seu que causa dano a uma única criatura causa +5 de dano. Impede outros módulos de arma ativos.',
  }),
  arma('rare-morphshield', 'Morfescudo', 'brawling', ['dex', 'ins'], 0, 0, {
    custo: 1800,
    raro: true,
    escudo: true,
    apenas: ['exoskeleton', 'mecha'],
    nota: 'Todos os efeitos de um módulo Escudo. No começo do turno, num conflito, pode se desativar para ativar um módulo de arma inativo; no fim do turno, desativa esse e se ativa de novo.',
  }),
  arma('rare-plasma-rifle', 'Rifle de Plasma', 'firearm', ['dex', 'ins'], 1, 14, {
    tipoDeDano: 'light',
    distancia: true,
    custo: 1800,
    raro: true,
    nota: 'O teste de Precisão é sucesso crítico se os dois dados saírem iguais (e não for falha crítica).',
  }),
  arma('rare-aerowitzer', 'Aerowitzer', 'firearm', ['dex', 'ins'], 0, 18, {
    tipoDeDano: 'air',
    distancia: true,
    exclusivo: true,
    custo: 2000,
    raro: true,
    defesaExtra: 2,
    nota: '+2 na Defesa enquanto pilota. Impede outros módulos de arma ativos.',
  }),
  arma('rare-warp-cannon', 'Canhão de Dobra', 'firearm', ['dex', 'ins'], 1, 18, {
    tipoDeDano: 'dark',
    distancia: true,
    exclusivo: true,
    custo: 2800,
    raro: true,
    nota: 'Os ataques têm multi (2) e o dano ignora Resistências, Imunidades e Absorção. Impede outros módulos de arma ativos.',
  }),
]

export const MODULOS: ModuloDoCatalogo[] = [
  ...MODULOS_DE_ARMADURA,
  ...MODULOS_DE_ARMA,
  ...MODULOS_DE_SUPORTE,
  ...MODULOS_RAROS,
]

export const moduloDoCatalogo = (id: string | null | undefined) =>
  MODULOS.find((m) => m.id === id) ?? null

// ---------------------------------------------------------------- limites e custos

/** Módulos ativos ao mesmo tempo: 3 + NP (p. 160). */
export const limiteDeAtivos = (np: number) => 3 + np
/** Módulos que o piloto tem: 3 no primeiro nível do poder e mais 2 a cada nível. */
export const limiteDeModulos = (np: number) => (np > 0 ? 1 + 2 * np : 0)
/** Conserto narrativo do veículo (p. 162): 100 × NP zenit. */
export const custoDoConserto = (np: number) => 100 * np
/** Custo base de um módulo de arma ou de armadura (p. 163). */
export const CUSTO_BASE_DO_MODULO = 500
/** O limite de dano de um módulo raro por 200 z (p. 163). */
export const DANO_POR_UPGRADE = 4

/** Quanto custa 1 PI de Compressão Tecnológica (2 PI; de graça no Exoesqueleto). */
export const custoDaCompressao = (e: Estrutura | null) => (e === 'exoskeleton' ? 0 : 2)
/** Coração no Motor: 10 PM (de graça na Montaria). */
export const custoDoCoracao = (e: Estrutura | null) => (e === 'mount' ? 0 : 10)

// ---------------------------------------------------------------- módulo da ficha, resolvido

export const MUDANCAS_DO_MODULO = ['none', 'precision', 'damage', 'attributes'] as const
export type MudancaDoModulo = (typeof MUDANCAS_DO_MODULO)[number]

export const NOME_DA_MUDANCA: Record<MudancaDoModulo, string> = {
  none: 'Nenhuma',
  precision: '+1 na Precisão (+100 z)',
  damage: '+4 de dano (+200 z)',
  attributes: 'Outros atributos na Precisão (+50 z se for o mesmo duas vezes)',
}

/** Os números de um módulo de arma, já com a versão rara e o NP. */
export interface NumerosDoModuloDeArma {
  categoria: CategoriaDeArma
  precisao: readonly [Atributo, Atributo]
  bonusDePrecisao: number
  dano: number
  tipoDeDano: TipoDeDano
  distancia: boolean
}

export interface ModuloResolvido {
  def: ModuloDoCatalogo
  /** O nome na tela: o escrito na ficha ou o do catálogo. */
  nome: string
  /** O custo (rara: base 500 + mudanças + Quality). */
  custo: number
  conta: string[]
  arma: NumerosDoModuloDeArma | null
}

/** A mudança vale neste módulo de arma? Null = vale. */
export function motivoDaMudanca(def: ModuloDeArma, m: MudancaDoModulo): string | null {
  if (m === 'precision' && def.bonusDePrecisao >= 1) return 'a base já tem +1 ou mais na Precisão'
  if ((m === 'damage' || m === 'precision' || m === 'attributes') && def.escudo)
    return 'o Escudo não ataca'
  return null
}

const qualityDoModulo = (q: QualityDoItem | null) => (q ? qualityDoCatalogo(q.catalog) : null)

/** O tipo de Quality que a tabela do livro oferece para o módulo. */
export const tipoDeQualityDoModulo = (def: ModuloDoCatalogo): TipoComQuality | null =>
  def.tipo === 'weapon' ? (def.escudo ? 'shield' : 'weapon') : def.tipo === 'armor' ? 'armor' : null

/** O custo de um módulo de arma ou armadura raro (versão de um módulo base, p. 163). */
export function resolverModulo(m: ModuloDoVeiculo, np: number): ModuloResolvido | null {
  const def = moduloDoCatalogo(m.catalog)
  if (!def) return null
  const nome = m.name.trim() || def.nome
  const conta: string[] = [`${def.nome} ${def.custo} z`]
  let custo = def.custo
  let numeros: NumerosDoModuloDeArma | null = null
  if (def.tipo === 'weapon' && !def.escudo) {
    numeros = {
      categoria: def.categoria,
      precisao: def.precisao,
      bonusDePrecisao: def.bonusDePrecisao,
      dano: def.dano + (def.danoPorNp ? np : 0),
      tipoDeDano: def.tipoDeDano,
      distancia: def.distancia,
    }
  }
  const raro = m.rare
  if (raro && !def.raro && (def.tipo === 'weapon' || def.tipo === 'armor')) {
    if (numeros) {
      if (raro.type !== 'physical') {
        custo += 100
        conta.push(`dano ${deDano(raro.type)} +100 z`)
        numeros = { ...numeros, tipoDeDano: raro.type }
      }
      if (raro.change === 'precision' && !motivoDaMudanca(def as ModuloDeArma, 'precision')) {
        custo += 100
        conta.push('+1 na Precisão +100 z')
        numeros = { ...numeros, bonusDePrecisao: numeros.bonusDePrecisao + 1 }
      }
      if (raro.change === 'damage') {
        custo += 200
        conta.push(`+${DANO_POR_UPGRADE} de dano +200 z`)
        numeros = { ...numeros, dano: numeros.dano + DANO_POR_UPGRADE }
      }
      if (raro.change === 'attributes') {
        if (raro.attributes[0] === raro.attributes[1]) {
          custo += 50
          conta.push('um atributo só na Precisão +50 z')
        }
        numeros = { ...numeros, precisao: raro.attributes }
      }
    }
    const q = qualityDoModulo(raro.quality)
    if (q) {
      custo += q.custo
      conta.push(`${q.nome} +${q.custo} z`)
    } else if (raro.quality && raro.quality.name.trim()) {
      custo += raro.quality.cost
      conta.push(`${raro.quality.name} +${raro.quality.cost} z`)
    }
  }
  return { def, nome, custo, conta, arma: numeros }
}

// ---------------------------------------------------------------- regras de ativação

const ativos = (modulos: ModuloDoVeiculo[]) => modulos.filter((m) => m.active)

const defsAtivas = (modulos: ModuloDoVeiculo[], tipo: TipoDeModulo) =>
  ativos(modulos).flatMap((m) => {
    const d = moduloDoCatalogo(m.catalog)
    return d && d.tipo === tipo ? [{ m, d }] : []
  })

/** Quantos módulos ativos o veículo tem, contando o Aéreo como dois. */
export const espacosAtivos = (modulos: ModuloDoVeiculo[]) =>
  ativos(modulos).reduce((s, m) => {
    const d = moduloDoCatalogo(m.catalog)
    return s + (d?.tipo === 'support' ? d.espacos : 1)
  }, 0)

/**
 * Por que o módulo não pode ser ativado agora (null = pode): estrutura sem lugar, outro módulo de
 * arma que trava os demais, ou suporte do mesmo nome já ativo. O limite de 3 + NP só avisa.
 */
export function motivoParaNaoAtivar(
  estrutura: Estrutura | null,
  modulos: ModuloDoVeiculo[],
  id: string,
): string | null {
  const alvo = modulos.find((m) => m.id === id)
  const def = alvo && moduloDoCatalogo(alvo.catalog)
  if (!alvo || !def) return 'módulo desconhecido'
  if (!estrutura) return 'escolha a estrutura primeiro'
  if (def.apenas && !def.apenas.includes(estrutura))
    return `só em ${def.apenas.map((e) => INFO_DA_ESTRUTURA[e].nome).join(' e ')}`
  const outros = modulos.filter((m) => m.id !== id)
  if (def.tipo === 'weapon') {
    const armas = defsAtivas(outros, 'weapon') as { m: ModuloDoVeiculo; d: ModuloDeArma }[]
    if (armas.length >= INFO_DA_ESTRUTURA[estrutura].maxArmas)
      return `${INFO_DA_ESTRUTURA[estrutura].nome} leva no máximo ${INFO_DA_ESTRUTURA[estrutura].maxArmas} módulo(s) de arma ativos`
    if (def.exclusivo && armas.length > 0) return 'impede outros módulos de arma ativos'
    const trava = armas.find((a) => a.d.exclusivo)
    if (trava) return `${trava.d.nome} impede outros módulos de arma ativos`
  }
  if (
    def.tipo === 'armor' &&
    defsAtivas(outros, 'armor').length >= INFO_DA_ESTRUTURA[estrutura].maxArmaduras
  )
    return 'só um módulo de armadura ativo'
  if (def.tipo === 'support' && defsAtivas(outros, 'support').some((s) => s.d.id === def.id))
    return 'um módulo de suporte de mesmo nome já está ativo'
  return null
}

/** O que dá para ativar, desativar ou conferir; usado para validar o "trocar módulos" da Configuração Flexível. */
export function motivoDaTroca(
  estrutura: Estrutura | null,
  modulos: ModuloDoVeiculo[],
  desativar: string[],
  ativar: string[],
): string | null {
  let atual = modulos.map((m) => (desativar.includes(m.id) ? { ...m, active: false } : m))
  for (const id of ativar) {
    const motivo = motivoParaNaoAtivar(estrutura, atual, id)
    if (motivo)
      return `${moduloDoCatalogo(modulos.find((m) => m.id === id)?.catalog)?.nome ?? 'Módulo'}: ${motivo}.`
    atual = atual.map((m) => (m.id === id ? { ...m, active: true } : m))
  }
  return null
}

/** Os avisos do veículo (limites do livro e escolhas estranhas): não bloqueiam. */
export function avisosDoVeiculo(d: DadosFu, np: number, duploEscudeiro: boolean): string[] {
  const v = d.vehicle
  const avisos: string[] = []
  if (np === 0 && (v.frame || v.modules.length))
    avisos.push('A ficha não tem o poder Veículo Pessoal (Piloto): o veículo vale como anotação.')
  if (np > 0 && v.modules.length > limiteDeModulos(np))
    avisos.push(`Módulos demais: o livro dá ${limiteDeModulos(np)} com NP ${np}.`)
  if (np > 0 && v.modules.length < limiteDeModulos(np) && v.frame)
    avisos.push(`Faltam módulos: o livro dá ${limiteDeModulos(np)} com NP ${np}.`)
  const ocupados = espacosAtivos(v.modules)
  if (np > 0 && ocupados > limiteDeAtivos(np))
    avisos.push(`Módulos ativos demais: ${ocupados} de no máximo ${limiteDeAtivos(np)} (3 + NP).`)
  const maos = maosDoVeiculo(v.modules)
  const escudoNaPrincipal = maos.principal && moduloDoCatalogo(maos.principal.catalog)
  if (
    !duploEscudeiro &&
    escudoNaPrincipal &&
    escudoNaPrincipal.tipo === 'weapon' &&
    escudoNaPrincipal.escudo
  )
    avisos.push('Escudo na mão dominante só vale com Duplo Escudeiro.')
  const nomes = new Map<string, number>()
  for (const { d: def } of defsAtivas(v.modules, 'support'))
    nomes.set(def.id, (nomes.get(def.id) ?? 0) + 1)
  for (const [id, n] of nomes)
    if (n > 1)
      avisos.push(`${moduloDoCatalogo(id)?.nome}: só um módulo de suporte de mesmo nome ativo.`)
  return avisos
}

// ---------------------------------------------------------------- mãos

/**
 * Os módulos de arma ativos nas duas mãos: o declarado na `hand` fica onde está; o que sobra preenche
 * a mão vazia. No máximo dois (a estrutura limita).
 */
export function maosDoVeiculo(modulos: ModuloDoVeiculo[]): {
  principal: ModuloDoVeiculo | null
  secundaria: ModuloDoVeiculo | null
} {
  const armas = defsAtivas(modulos, 'weapon').map((x) => x.m)
  let principal = armas.find((m) => m.hand === 'main') ?? null
  let secundaria = armas.find((m) => m.hand === 'off' && m !== principal) ?? null
  for (const m of armas) {
    if (m === principal || m === secundaria) continue
    if (!principal) principal = m
    else if (!secundaria) secundaria = m
  }
  return { principal, secundaria }
}

export const idDoItemVirtual = (moduloId: string) => `vm:${moduloId}`
export const ehItemVirtual = (id: string | null | undefined) => !!id && id.startsWith('vm:')

// ---------------------------------------------------------------- itens virtuais (o motor)

/**
 * O módulo como item do inventário, só para o motor (nunca gravado): arma de uma mão não marcial,
 * escudo (módulo Escudo) ou armadura (Defense fixa nos marciais).
 */
export function itemVirtualDoModulo(m: ModuloDoVeiculo, np: number): ItemDoInventario | null {
  const r = resolverModulo(m, np)
  if (!r) return null
  const base = {
    id: idDoItemVirtual(m.id),
    catalog: null,
    name: r.nome,
    cost: r.custo,
    qualities: '',
    notes: r.def.nota,
    custom: null,
  }
  const qualidade = m.rare?.quality ?? null
  const raro = qualidade ? { base: null, example: null, quality: qualidade } : null
  const stats = numerosVazios()
  const def = r.def
  if (def.tipo === 'weapon' && def.escudo)
    return {
      ...base,
      kind: 'shield',
      stats: { ...stats, defense: 2, magicDefense: 2 },
      rare: raro,
    }
  if (def.tipo === 'weapon' && r.arma)
    return {
      ...base,
      kind: 'weapon',
      stats: {
        ...stats,
        category: r.arma.categoria,
        accuracy: [r.arma.precisao[0], r.arma.precisao[1]],
        accuracyBonus: r.arma.bonusDePrecisao,
        damage: r.arma.dano,
        damageType: r.arma.tipoDeDano,
        twoHanded: false,
        ranged: r.arma.distancia,
        martial: false,
      },
      rare: raro,
    }
  if (def.tipo === 'armor')
    return {
      ...base,
      kind: 'armor',
      stats: {
        ...stats,
        defenseFixed: def.marcial ? def.defesaFixa : null,
        defense: def.marcial ? 0 : def.defesa,
        magicDefense: def.marcial ? 0 : def.defesaMagica,
        martial: def.marcial,
      },
      rare: raro,
    }
  return null
}

/** O veículo está ligado: a ficha pilota e tem estrutura. */
export const estaPilotando = (d: DadosFu) => d.vehicle.piloting && !!d.vehicle.frame

/** Os módulos ativos de um tipo (só enquanto pilota). */
export const modulosAtivosDoTipo = (d: DadosFu, tipo: TipoDeModulo) =>
  estaPilotando(d) ? defsAtivas(d.vehicle.modules, tipo) : []

/** Um módulo de suporte está ativo (e a ficha pilota). */
export const temSuporteAtivo = (d: DadosFu, id: string) =>
  modulosAtivosDoTipo(d, 'support').some((x) => x.d.id === id)

/**
 * O que o veículo põe nos espaços de equipamento enquanto pilota (id do item virtual, ou ausente = o
 * espaço da ficha vale): mãos com os módulos de arma ativos e armadura com o módulo de armadura.
 */
export function espacosDoVeiculo(
  d: DadosFu,
): Partial<Record<'mainHand' | 'offHand' | 'armor', string>> {
  if (!estaPilotando(d)) return {}
  const r: Partial<Record<'mainHand' | 'offHand' | 'armor', string>> = {}
  const { principal, secundaria } = maosDoVeiculo(d.vehicle.modules)
  if (principal) r.mainHand = idDoItemVirtual(principal.id)
  if (principal || secundaria) r.offHand = secundaria ? idDoItemVirtual(secundaria.id) : ''
  const armadura = defsAtivas(d.vehicle.modules, 'armor')[0]
  if (armadura) r.armor = idDoItemVirtual(armadura.m.id)
  return r
}

// ---------------------------------------------------------------- efeitos nos números

/** Mira Avançada ativa: +2 nos Accuracy Checks e nos Magic Checks de feitiços ofensivos. */
export const BONUS_DA_MIRA = 2

/** A Defense extra do módulo de arma ativo (Aerowitzer: +2). */
export function defesaExtraDosModulos(d: DadosFu): { valor: number; origem: string }[] {
  return modulosAtivosDoTipo(d, 'weapon').flatMap(({ d: def }) =>
    def.tipo === 'weapon' && def.defesaExtra ? [{ valor: def.defesaExtra, origem: def.nome }] : [],
  )
}

/** Os tipos de dano que o Antielemento aceita. */
export const TIPOS_DO_ANTIELEMENTO = ['air', 'fire', 'ice', 'bolt', 'earth'] as const

/** O tipo de dano a que o Antielemento ativo torna resistente (null = nenhum escolhido). */
export function resistenciaDoAntielemento(d: DadosFu): { tipo: string; origem: string } | null {
  const x = modulosAtivosDoTipo(d, 'support').find(({ d: def }) => def.id === 'anti-element')
  const tipo = x?.m.option
  return x && tipo && (TIPOS_DO_ANTIELEMENTO as readonly string[]).includes(tipo)
    ? { tipo, origem: 'Antielemento' }
    : null
}

/** Os lembretes dos módulos de suporte ativos (+2 nos testes, Contragolpe, etc.), só enquanto pilota. */
export function lembretesDoVeiculo(d: DadosFu): { nome: string; nota: string }[] {
  const lembrete = (id: string, nota: string) => {
    const x = modulosAtivosDoTipo(d, 'support').find(({ d: def }) => def.id === id)
    return x ? [{ nome: x.d.nome, nota }] : []
  }
  const nivel = d.level >= 40 ? 20 : d.level >= 20 ? 15 : 10
  return [
    ...lembrete('power', '+2 nos testes opostos de força bruta ou resistência física.'),
    ...lembrete('turbo', '+2 nos testes opostos de velocidade e manobras rápidas.'),
    ...lembrete(
      'sensor',
      '+2 nos testes abertos para examinar criaturas, itens e locais próximos.',
    ),
    ...lembrete(
      'counterstrike',
      `Ataque à distância contra quem está a bordo: 1 PI para causar ${nivel} de dano físico ao atacante.`,
    ),
    ...lembrete('quick-interface', 'Ao entrar no veículo no seu turno, uma ação a mais.'),
    ...lembrete(
      'magistatic',
      'Com arma arcana: +5 PM ao pagar arcano, feitiço ou verso (+10 PM se o custo for 30 ou mais).',
    ),
    ...lembrete('aerial', 'Voo: distância ×3; ataques corpo a corpo atingem voadores.'),
    ...lembrete('navigator', 'Viaja na água e debaixo dela.'),
    ...lembrete('excavation', 'Escava o solo.'),
    ...lembrete('seat', 'Leva um passageiro extra.'),
    ...lembrete('expanded-cover', 'Passageiros usam a Defesa e a Defesa Mágica da cobertura.'),
  ]
}

// ---------------------------------------------------------------- veículos prontos (p. 164)

export interface VeiculoPronto {
  id: string
  nome: string
  estrutura: Estrutura
  np: number
  /** Ids do catálogo (cada um uma vez; repetidos = dois módulos). */
  ativos: string[]
  inativos: string[]
  /** Ofensiva Secundária: o módulo de arma que ela libera (id do catálogo). */
  ofensiva?: string
}

export const VEICULOS_PRONTOS: VeiculoPronto[] = [
  {
    id: 'scorpion-armor',
    nome: 'Armadura Classe Escorpião',
    estrutura: 'exoskeleton',
    np: 2,
    ativos: ['flexible-cover', 'blade', 'blade', 'secondary-offense'],
    inativos: ['scythe'],
    ofensiva: 'scythe',
  },
  {
    id: 'space-fighter',
    nome: 'Caça Espacial',
    estrutura: 'mount',
    np: 2,
    ativos: ['aerial', 'standard-cover', 'machine-gun', 'advanced-aim'],
    inativos: ['cannon'],
  },
  {
    id: 'mechanical-crab',
    nome: 'Caranguejo Mecânico',
    estrutura: 'mecha',
    np: 2,
    ativos: ['heavy-cover', 'claw', 'claw', 'navigator', 'power'],
    inativos: [],
  },
  {
    id: 'biped-destroyer',
    nome: 'Destróier Bípede',
    estrutura: 'mecha',
    np: 2,
    ativos: ['standard-cover', 'flamethrower', 'axe', 'secondary-offense'],
    inativos: ['cannon'],
    ofensiva: 'cannon',
  },
  {
    id: 'assault-exoskeleton',
    nome: 'Exoesqueleto de Assalto',
    estrutura: 'exoskeleton',
    np: 3,
    ativos: ['heavy-cover', 'counterstrike', 'shield', 'advanced-aim', 'rifle', 'sensor'],
    inativos: ['aerial'],
  },
  {
    id: 'infiltrator-explorer',
    nome: 'Explorador Infiltrador',
    estrutura: 'mecha',
    np: 2,
    ativos: ['anti-element', 'runic-cover', 'spear', 'rifle', 'sensor'],
    inativos: [],
  },
  {
    id: 'armored-motorcycle',
    nome: 'Motocicleta Blindada',
    estrutura: 'mount',
    np: 2,
    ativos: ['seat', 'expanded-cover', 'heavy-cover', 'machine-gun', 'turbo'],
    inativos: [],
  },
  {
    id: 'flying-skate',
    nome: 'Skate Voador',
    estrutura: 'mount',
    np: 1,
    ativos: ['aerial', 'claymore', 'quick-interface'],
    inativos: [],
  },
]

/** O veículo pronto como módulos da ficha (ids novos vêm de quem chama). */
export function modulosDoPronto(p: VeiculoPronto, novoId: () => string): ModuloDoVeiculo[] {
  const feitos: ModuloDoVeiculo[] = []
  const criar = (catalog: string, active: boolean) => {
    const m: ModuloDoVeiculo = {
      id: novoId(),
      catalog,
      name: '',
      active,
      hand: null,
      option: '',
      rare: null,
      notes: '',
    }
    feitos.push(m)
    return m
  }
  for (const c of p.ativos) criar(c, true)
  for (const c of p.inativos) criar(c, false)
  if (p.ofensiva) {
    const alvo = feitos.find((m) => !m.active && m.catalog === p.ofensiva)
    const oso = feitos.find((m) => m.catalog === 'secondary-offense')
    if (alvo && oso) oso.option = alvo.id
  }
  return feitos
}
