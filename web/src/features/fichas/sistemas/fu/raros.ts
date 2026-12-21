import type { TipoDeDano } from '@/lib/api/rolagens'
import { novoId } from '../../componentes/edicao'
import {
  numerosVazios,
  type Atributo,
  type ItemDoInventario,
  type NumerosDoItem,
  type QualityDoItem,
} from './dados'
import {
  ARMADURAS,
  ARMAS,
  ESCUDOS,
  type ArmaDoCatalogo,
  type CategoriaDeArma,
  type EquipamentoDoCatalogo,
  type ProtecaoDoCatalogo,
} from './equipamento'
import { qualityDoCatalogo, resumoDaQuality, type TipoComQuality } from './qualidades'
import { deDano } from './textos'

/**
 * Rare Items (livro básico, p. 266–287): criar uma arma, armadura, escudo ou acessório raro pela
 * regra do livro, ou pegar um dos exemplos prontos. O item raro grava os números em `stats` (como o
 * item livre) e a origem em `rare` (base, exemplo e Quality). Os nomes em inglês dos exemplos são do
 * glossário (todos "incerto"); os efeitos próprios são resumos nossos.
 */

// ---------------------------------------------------------------- armas (p. 268)

/** Bases que não viram arma rara: Unarmed Strike e as improvisadas (p. 268). */
export const BASES_DE_ARMA = ARMAS.filter((a) => a.custo > 0)
export const BASES_DE_ARMADURA = ARMADURAS
export const BASES_DE_ESCUDO = ESCUDOS

/** Tipo de dano diferente de physical: +100 zenit. */
export const CUSTO_DO_TIPO = 100
/** As mudanças da arma (uma só, p. 268). */
export const ALTERACOES = [
  'nenhuma',
  'uma-mao',
  'duas-maos',
  'precisao',
  'dano',
  'atributos',
] as const
export type Alteracao = (typeof ALTERACOES)[number]

export const NOME_DA_ALTERACAO: Record<Alteracao, string> = {
  nenhuma: 'Nenhuma',
  'uma-mao': 'Vira de uma mão (−4 de dano)',
  'duas-maos': 'Vira de duas mãos (+4 de dano)',
  precisao: '+1 na Precisão (+100 z)',
  dano: '+4 de dano (+200 z)',
  atributos: 'Outros atributos na Precisão (+50 z se for o mesmo duas vezes)',
}

/** Categorias que não viram arma de duas mãos. */
const SO_UMA_MAO: CategoriaDeArma[] = ['dagger', 'thrown', 'brawling']

/** Dano a partir do qual a arma rara vira marcial (p. 268). */
export const DANO_MARCIAL = 10

/** Por que a mudança não vale nesta base (null = vale). */
export function motivoDaAlteracao(base: ArmaDoCatalogo, a: Alteracao): string | null {
  if (a === 'uma-mao' && !base.duasMaos) return 'a base já é de uma mão'
  if (a === 'duas-maos' && base.duasMaos) return 'a base já é de duas mãos'
  if (a === 'duas-maos' && SO_UMA_MAO.includes(base.categoria))
    return 'Adaga, arremesso e luta não viram de duas mãos'
  if (a === 'precisao' && base.bonusDePrecisao >= 1) return 'a base já tem +1 ou mais na Precisão'
  return null
}

/** O que a pessoa escolhe para uma arma rara. */
export interface ArmaRara {
  base: string
  tipoDeDano: TipoDeDano
  alteracao: Alteracao
  /** Só com a alteração "atributos". */
  atributos: readonly [Atributo, Atributo]
  quality: QualityDoItem | null
}

/** O que a pessoa escolhe para armadura, escudo ou acessório raro. */
export interface ProtecaoRara {
  /** O id da base (armadura ou escudo); null no acessório. */
  base: string | null
  quality: QualityDoItem | null
}

export interface ItemCalculado {
  stats: NumerosDoItem
  custo: number
  /** "base 200 · tipo +100 · +4 de dano +200 · Bulwark +800". */
  conta: string[]
}

export const baseDeArma = (id: string | null) => BASES_DE_ARMA.find((a) => a.id === id) ?? null
export const baseDeProtecao = (id: string | null) =>
  [...BASES_DE_ARMADURA, ...BASES_DE_ESCUDO].find((a) => a.id === id) ?? null

/** Os números e o custo da arma rara (null se a base não existe ou a mudança não vale). */
export function calcularArma(e: ArmaRara): ItemCalculado | null {
  const base = baseDeArma(e.base)
  if (!base || motivoDaAlteracao(base, e.alteracao)) return null
  const conta = [`${base.nome} ${base.custo} z`]
  let custo = base.custo
  let dano = base.dano
  let duasMaos = base.duasMaos
  let bonus = base.bonusDePrecisao
  let precisao: [Atributo, Atributo] = [...base.precisao]
  if (e.tipoDeDano !== 'physical') {
    custo += CUSTO_DO_TIPO
    conta.push(`dano ${deDano(e.tipoDeDano)} +${CUSTO_DO_TIPO} z`)
  }
  switch (e.alteracao) {
    case 'uma-mao':
      dano -= 4
      duasMaos = false
      conta.push('uma mão (−4 de dano)')
      break
    case 'duas-maos':
      dano += 4
      duasMaos = true
      conta.push('duas mãos (+4 de dano)')
      break
    case 'precisao':
      bonus += 1
      custo += 100
      conta.push('+1 na Precisão +100 z')
      break
    case 'dano':
      dano += 4
      custo += 200
      conta.push('+4 de dano +200 z')
      break
    case 'atributos':
      precisao = [...e.atributos]
      if (precisao[0] === precisao[1]) {
        custo += 50
        conta.push('um atributo só na Precisão +50 z')
      } else conta.push('outros atributos na Precisão')
      break
  }
  if (e.quality) {
    custo += e.quality.cost
    conta.push(`${e.quality.name || 'Característica'} +${e.quality.cost} z`)
  }
  const stats: NumerosDoItem = {
    ...numerosVazios(),
    category: base.categoria,
    accuracy: precisao,
    accuracyBonus: bonus,
    damage: dano,
    damageType: e.tipoDeDano,
    twoHanded: duasMaos,
    ranged: base.distancia,
    martial: base.marcial || dano >= DANO_MARCIAL,
  }
  return { stats, custo, conta }
}

/** Os números e o custo da armadura, escudo (base + Quality) ou acessório (só a Quality). */
export function calcularProtecao(tipo: TipoComQuality, e: ProtecaoRara): ItemCalculado | null {
  if (tipo === 'accessory') {
    const custo = e.quality?.cost ?? 0
    return {
      stats: numerosVazios(),
      custo,
      conta: e.quality ? [`${e.quality.name || 'Característica'} ${custo} z`] : [],
    }
  }
  const base = baseDeProtecao(e.base)
  if (!base || base.tipo !== tipo) return null
  const conta = [`${base.nome} ${base.custo} z`]
  if (e.quality) conta.push(`${e.quality.name || 'Característica'} +${e.quality.cost} z`)
  return {
    stats: numerosDaProtecaoBase(base),
    custo: base.custo + (e.quality?.cost ?? 0),
    conta,
  }
}

const numerosDaProtecaoBase = (base: ProtecaoDoCatalogo): NumerosDoItem => ({
  ...numerosVazios(),
  defenseFixed: base.defesaFixa,
  defense: base.defesa,
  magicDefense: base.defesaMagica,
  initiative: base.initiative,
  martial: base.marcial,
})

/** O item raro novo para o inventário. */
export function novoItemRaro(
  kind: TipoComQuality,
  nome: string,
  calculado: ItemCalculado,
  rare: { base: string | null; example: string | null; quality: QualityDoItem | null },
): ItemDoInventario {
  return {
    id: novoId(),
    catalog: null,
    kind,
    name: nome,
    cost: calculado.custo,
    qualities: '',
    notes: '',
    stats: calculado.stats,
    rare,
    custom: null,
  }
}

/** A Quality do catálogo pronta para gravar (sem a escolha, se ela pede uma). */
export function qualityEscolhida(id: string, option = ''): QualityDoItem | null {
  const q = qualityDoCatalogo(id)
  return q ? { catalog: q.id, name: q.nome, cost: q.custo, option, notes: '' } : null
}

/** O texto da Quality do item: o resumo do catálogo (com a escolha) ou o que foi escrito. */
export function textoDaQuality(q: QualityDoItem) {
  const c = qualityDoCatalogo(q.catalog)
  return c ? resumoDaQuality(c, q.option) : q.notes
}

// ---------------------------------------------------------------- encomendar (p. 267)

/** Os números de um item do catálogo, para virar Rare Item (a encomenda de Quality). */
export function numerosDoCatalogo(e: EquipamentoDoCatalogo): NumerosDoItem {
  if (e.tipo !== 'weapon') return numerosDaProtecaoBase(e)
  return {
    ...numerosVazios(),
    category: e.categoria,
    accuracy: [...e.precisao],
    accuracyBonus: e.bonusDePrecisao,
    damage: e.dano,
    damageType: e.tipoDeDano,
    twoHanded: e.duasMaos,
    ranged: e.distancia,
    martial: e.marcial,
  }
}

/**
 * O item aceita a encomenda (regra opcional "Comprar Qualities", p. 267): arma, armadura ou escudo
 * comum do catálogo (menos as improvisadas), ou um Rare Item desses tipos (troca a Quality).
 */
export function podeEncomendar(item: ItemDoInventario) {
  if (item.kind !== 'weapon' && item.kind !== 'armor' && item.kind !== 'shield') return false
  return item.catalog
    ? [...BASES_DE_ARMA, ...BASES_DE_ARMADURA, ...BASES_DE_ESCUDO].some(
        (b) => b.id === item.catalog,
      )
    : !!item.rare
}

// ---------------------------------------------------------------- exemplos do livro (p. 270–287)

export interface ExemploDeRaro {
  /** A chave gravada em `rare.example`. Nunca mude. */
  id: string
  nome: string
  tipo: TipoComQuality
  custo: number
  stats: NumerosDoItem
  quality: QualityDoItem | null
  /** O grupo na lista ("Bow", "Armaduras"...). */
  grupo: string
}

/** Uma Quality do catálogo, com a escolha. */
const q = (id: string, option = ''): QualityDoItem => qualityEscolhida(id, option)!
/** Um efeito próprio do item (resumo nosso), sem custo à parte (o custo já está no item). */
const propria = (notes: string): QualityDoItem => ({
  catalog: null,
  name: '',
  cost: 0,
  option: '',
  notes,
})

const MARCIAIS: CategoriaDeArma[] = ['firearm', 'flail', 'spear', 'sword']
const NOME_DO_GRUPO_DA_ARMA: Record<CategoriaDeArma, string> = {
  arcane: 'Armas Arcanas',
  bow: 'Arcos',
  brawling: 'Luta',
  dagger: 'Adagas',
  firearm: 'Armas de Fogo',
  flail: 'Malhos',
  heavy: 'Armas Pesadas',
  spear: 'Lanças',
  sword: 'Espadas',
  thrown: 'Armas de Arremesso',
}

interface OpcoesDaArma {
  duas?: boolean
  dist?: boolean
  /** Marcial pelo ícone do livro, além do dano 10+ e das categorias marciais. */
  marcial?: boolean
  /** Só o ícone do livro decide (os Atlas marcam cada item; ex.: a Garrucha "não é marcial"). */
  soIcone?: boolean
}

const arma =
  (categoria: CategoriaDeArma, padrao: OpcoesDaArma = {}) =>
  (
    id: string,
    nome: string,
    custo: number,
    precisao: readonly [Atributo, Atributo],
    bonus: number,
    dano: number,
    tipoDeDano: TipoDeDano,
    quality: QualityDoItem | null,
    o: OpcoesDaArma = {},
  ): ExemploDeRaro => {
    const op = { ...padrao, ...o }
    return {
      id,
      nome,
      tipo: 'weapon',
      custo,
      grupo: `Armas: ${NOME_DO_GRUPO_DA_ARMA[categoria]}`,
      quality,
      stats: {
        ...numerosVazios(),
        category: categoria,
        accuracy: [...precisao],
        accuracyBonus: bonus,
        damage: dano,
        damageType: tipoDeDano,
        twoHanded: !!op.duas,
        ranged: !!op.dist,
        martial: op.soIcone
          ? !!op.marcial
          : !!op.marcial || dano >= DANO_MARCIAL || MARCIAIS.includes(categoria),
      },
    }
  }

const arcane = arma('arcane')
const bow = arma('bow', { duas: true, dist: true })
const brawling = arma('brawling')
const dagger = arma('dagger')
const firearm = arma('firearm', { dist: true })
const flail = arma('flail', { duas: true })
const heavy = arma('heavy')
const spear = arma('spear', { duas: true })
const sword = arma('sword')
const thrown = arma('thrown', { dist: true })

const D = 'dex' as const
const I = 'ins' as const
const M = 'mig' as const
const W = 'wlp' as const
const um = { duas: false }
const duas = { duas: true }

const protecao =
  (tipo: 'armor' | 'shield') =>
  (
    id: string,
    nome: string,
    custo: number,
    defesaFixa: number | null,
    defesa: number,
    defesaMagica: number,
    initiative: number,
    quality: QualityDoItem | null,
    marcial = defesaFixa != null,
  ): ExemploDeRaro => ({
    id,
    nome,
    tipo,
    custo,
    grupo: tipo === 'armor' ? 'Armaduras' : 'Escudos',
    quality,
    stats: {
      ...numerosVazios(),
      defenseFixed: defesaFixa,
      defense: defesa,
      magicDefense: defesaMagica,
      initiative,
      martial: marcial,
    },
  })
const armadura = protecao('armor')
const escudo = protecao('shield')

const acessorio = (
  id: string,
  nome: string,
  custo: number,
  quality: QualityDoItem,
): ExemploDeRaro => ({
  id,
  nome,
  tipo: 'accessory',
  custo,
  grupo: 'Acessórios',
  quality,
  stats: numerosVazios(),
})

const curaAoAcertar = propria('Ao atingir uma ou mais criaturas com ela, você recupera 5 PV.')

export const EXEMPLOS: ExemploDeRaro[] = [
  // Arcane (p. 270)
  arcane('blessed-mace', 'Maça Abençoada', 200, [W, W], 0, 2, 'light', null),
  arcane(
    'encyclopedia',
    'Enciclopédia',
    600,
    [I, I],
    0,
    6,
    'physical',
    q('antistatus', 'dazed'),
    duas,
  ),
  arcane(
    'ars-goetia',
    'Ars Goetia',
    800,
    [I, I],
    0,
    6,
    'light',
    propria('+2 nos testes de Magia e nos testes opostos contra demônios.'),
    duas,
  ),
  arcane('ferula', 'Férula', 1050, [I, W], 0, 2, 'physical', q('magic-up')),
  arcane(
    'tyrant-scepter',
    'Cetro da Tirania',
    1200,
    [W, W],
    0,
    6,
    'dark',
    propria('Quem é atingido por ela perde 10 PM.'),
    duas,
  ),
  arcane('cultes-des-goules', 'Cultes des Ghoules', 1400, [I, I], 0, 6, 'air', curaAoAcertar),
  arcane('caduceus', 'Caduceu', 1600, [W, W], 0, 6, 'physical', q('healing-up'), duas),
  arcane(
    'necronomicon',
    'Necronomicon',
    1800,
    [I, W],
    1,
    6,
    'dark',
    propria('Quem é atingido pelos seus feitiços ofensivos fica abalado.'),
    duas,
  ),
  arcane(
    'yellow-book',
    'Livro Amarelo',
    2100,
    [I, I],
    0,
    6,
    'physical',
    q('spellcasting-up'),
    duas,
  ),
  arcane(
    'rafflesia-staff',
    'Cajado-raflésia',
    2200,
    [W, W],
    0,
    6,
    'poison',
    propria('Quem é atingido pelos seus feitiços ofensivos fica envenenado.'),
    duas,
  ),
  // Bow (p. 271)
  bow('hand-crossbow', 'Besta de Mão', 150, [D, I], 0, 4, 'physical', null, um),
  bow('composite-bow', 'Arco Composto', 250, [D, M], 1, 8, 'physical', null),
  bow('siegebreaker', 'Quebra-cerco', 750, [D, I], 0, 12, 'physical', q('piercing')),
  bow('yoichi', 'Yoichi', 900, [D, D], 1, 8, 'air', q('antistatus', 'shaken')),
  bow('thunder-bow', 'Arco Trovejante', 1000, [D, D], 0, 8, 'bolt', q('resistance', 'bolt')),
  bow(
    'plunderer-bow',
    'Arco Saqueador',
    1250,
    [D, I],
    0,
    8,
    'fire',
    propria('Ao deixar uma criatura com 0 PV com ela, você recupera 2 PI na hora.'),
  ),
  bow('repeating-crossbow', 'Besta Repetidora', 1350, [D, I], 0, 12, 'physical', q('multi')),
  bow(
    'drakebow',
    'Arco Dracoardil',
    1500,
    [D, D],
    0,
    12,
    'earth',
    propria('Ao atingir um alvo que voa, você pode obrigá-lo a pousar na hora.'),
  ),
  bow(
    'cold-envy',
    'Inveja Fria',
    1500,
    [D, D],
    0,
    12,
    'ice',
    propria(
      'Ao atingir uma ou mais criaturas, se você tem ao menos um Laço de inferioridade, recupera 5 PM.',
    ),
  ),
  bow('gorgon-eye', 'Olho de Górgona', 2000, [D, D], 0, 12, 'poison', q('conditional', 'slow')),
  bow('artemis', 'Ártemis', 2100, [D, D], 1, 12, 'light', q('immunity', 'dark')),
  // Brawling (p. 272)
  brawling('nekode', 'Nekode', 250, [D, M], 1, 6, 'physical', null),
  brawling('infernal-fist', 'Punho Infernal', 350, [D, M], 0, 6, 'dark', q('magical')),
  brawling('frost-hand', 'Mão Gélida', 750, [D, M], 0, 6, 'ice', q('antistatus', 'enraged')),
  brawling('bear-paw', 'Pata de Urso', 850, [D, M], 0, 10, 'physical', q('antistatus', 'weak')),
  brawling(
    'combustion-fist',
    'Punho-combustível',
    950,
    [D, M],
    0,
    6,
    'fire',
    q('resistance', 'fire'),
  ),
  brawling('silver-claw', 'Garra de Prata', 1100, [D, D], 0, 6, 'light', q('amulet')),
  brawling(
    'old-bandages',
    'Bandagens Velhas',
    1250,
    [D, M],
    1,
    6,
    'physical',
    q('dual-resistance', 'dark,poison'),
  ),
  brawling('storm-fist', 'Punho da Tormenta', 1300, [M, M], 0, 6, 'bolt', q('multi')),
  brawling(
    'lobster-claw',
    'Garra de Lagosta',
    1950,
    [D, M],
    1,
    10,
    'physical',
    q('conditional', 'slow'),
  ),
  brawling(
    'digger-glove',
    'Luva Escavadeira',
    2000,
    [M, M],
    0,
    10,
    'earth',
    q('conditional', 'dazed'),
  ),
  brawling(
    'venom-claw',
    'Garra Peçonhenta',
    2250,
    [D, M],
    1,
    6,
    'physical',
    q('dual-conditional', 'poisoned'),
  ),
  brawling(
    'hand-of-god',
    'Mão de Deus',
    2550,
    [D, M],
    1,
    10,
    'light',
    propria('O dano dela ignora afinidades.'),
  ),
  // Dagger (p. 273)
  dagger('latrodectus', 'Latrodectus', 250, [D, I], 1, 4, 'poison', null),
  dagger('heart-knife', 'Faca do Coração', 550, [D, W], 0, 4, 'light', q('hunter', 'demon')),
  dagger('atom-cutter', 'Corta-átomo', 600, [D, D], 1, 4, 'physical', q('piercing'), {
    duas: true,
    dist: true,
  }),
  dagger('silent-edge', 'Fio Silencioso', 700, [D, D], 0, 4, 'air', q('antistatus', 'slow')),
  dagger(
    'spellbreaker',
    'Quebra-feitiço',
    850,
    [D, I],
    1,
    4,
    'dark',
    propria(
      'Ao atingir uma criatura num ataque de alvo único, você pode encerrar um feitiço de duração Cena que esteja nela.',
    ),
  ),
  dagger(
    'assassin-blade',
    'Lâmina do Assassino',
    1000,
    [D, I],
    1,
    4,
    'physical',
    propria('+5 de dano contra alvos em crise.'),
  ),
  dagger('gourmet-cutter', 'Cortador Gourmet', 1350, [D, I], 1, 8, 'physical', curaAoAcertar),
  dagger(
    'barbed-knife',
    'Faca Farpada',
    1650,
    [D, I],
    1,
    4,
    'physical',
    q('conditional', 'shaken'),
  ),
  dagger('cold-finger', 'Dedo Frio', 1950, [D, I], 1, 8, 'ice', q('conditional', 'weak')),
  dagger(
    'wasp',
    'Vespa',
    2200,
    [D, D],
    1,
    4,
    'physical',
    propria('Os ataques com ela têm multi (3).'),
  ),
  dagger(
    'frenzy-spike',
    'Cravo Frenético',
    2450,
    [I, I],
    1,
    8,
    'fire',
    q('dual-conditional', 'enraged'),
  ),
  // Firearm (p. 274)
  firearm('revolver', 'Revólver', 300, [D, D], 0, 8, 'physical', null),
  firearm('istinggar', 'Istinggar', 350, [D, I], 1, 12, 'physical', null, duas),
  firearm('magic-shot', 'Tiro Mágico', 400, [I, I], 0, 8, 'physical', q('magical')),
  firearm(
    'diamond-pistol',
    'Pistola-diamante',
    650,
    [D, I],
    1,
    8,
    'physical',
    q('hunter', 'construct'),
  ),
  firearm(
    'slayer',
    'Matadora',
    800,
    [D, I],
    0,
    8,
    'physical',
    propria('+5 de dano contra quem você tem um Laço de ódio.'),
  ),
  firearm('comet-gun', 'Arma-cometa', 950, [D, I], 1, 8, 'dark', q('antistatus', 'dazed')),
  firearm(
    'casemate-cannon',
    'Canhão Casamata',
    1050,
    [D, I],
    0,
    12,
    'physical',
    q('bulwark'),
    duas,
  ),
  firearm(
    'chemomusket',
    'Quimiomosquete',
    1300,
    [D, I],
    0,
    8,
    'poison',
    propria('As poções que você cria com seus PI causam 5 de dano a mais e recuperam 5 PV a mais.'),
  ),
  firearm('calamity', 'Calamidade', 1550, [D, I], 0, 16, 'fire', q('multi'), duas),
  firearm('freezing-shot', 'Tiro Congelante', 1850, [D, I], 0, 8, 'ice', q('conditional', 'slow')),
  firearm(
    'quatermain',
    'Quatermain',
    2600,
    [D, I],
    1,
    12,
    'air',
    propria('Dano a mais igual aos PI que faltam para o seu máximo.'),
    duas,
  ),
  // Flail (p. 275)
  flail(
    'old-whip',
    'Chicote Velho',
    650,
    [D, D],
    0,
    8,
    'physical',
    q('dual-hunter', 'beast,monster'),
  ),
  flail(
    'twilight-star',
    'Estrela Crepuscular',
    750,
    [D, D],
    0,
    4,
    'dark',
    q('antistatus', 'shaken'),
    um,
  ),
  flail(
    'witchbane',
    'Ruína das Bruxas',
    800,
    [D, D],
    1,
    8,
    'physical',
    propria('O dano vai para os PM do alvo, não para os PV; o que passar de 0 PM vai para os PV.'),
  ),
  flail('salamander', 'Salamandra', 1000, [D, M], 0, 8, 'physical', q('resistance', 'fire'), um),
  flail('nunchaku', 'Nunchaku', 1100, [D, M], 0, 8, 'physical', q('bulwark'), um),
  flail(
    'dominatrix',
    'Dominatrix',
    1200,
    [D, W],
    0,
    8,
    'fire',
    propria('+2 nos testes de Precisão e de Magia contra alvos enfurecidos.'),
    um,
  ),
  flail('whip-blade', 'Lâmina-chicote', 1400, [D, M], 1, 12, 'physical', q('multi')),
  flail('silk-thread', 'Fio de Seda', 1450, [D, D], 0, 12, 'physical', q('bladebreaker')),
  flail('kusarigama', 'Kusarigama', 1650, [D, D], 0, 8, 'physical', q('conditional', 'slow')),
  flail(
    'jormungand',
    'Jormungand',
    2400,
    [D, M],
    0,
    12,
    'dark',
    propria('Os ataques com ela têm multi (3).'),
  ),
  flail(
    'carp-barbel',
    'Barbilhão de Carpa',
    2800,
    [D, W],
    0,
    12,
    'physical',
    propria('Imune a dano de luz e trevas.'),
  ),
  // Heavy (p. 276)
  heavy('berdiche', 'Berdiche', 350, [M, M], 1, 14, 'physical', null, duas),
  heavy(
    'artisan-hammer',
    'Marreta do Artesão',
    450,
    [I, M],
    0,
    6,
    'physical',
    q('hunter', 'construct'),
  ),
  heavy('beowulf', 'Beowulf', 550, [M, M], 0, 10, 'physical', q('hunter', 'monster')),
  heavy(
    'beast-belly',
    'Barriga da Besta',
    650,
    [M, M],
    0,
    14,
    'poison',
    q('hunter', 'humanoid'),
    duas,
  ),
  heavy(
    'forest-axe',
    'Machado Florestal',
    750,
    [M, M],
    0,
    10,
    'physical',
    q('dual-hunter', 'beast,plant'),
  ),
  heavy('adamantel', 'Adamantelo', 1050, [M, M], 0, 14, 'physical', q('bulwark'), duas),
  heavy('aura-hammer', 'Martelo de Aura', 1350, [M, M], 0, 14, 'light', q('multi'), duas),
  heavy(
    'gravity-mace',
    'Maça Gravitacional',
    1850,
    [M, M],
    0,
    14,
    'earth',
    q('conditional', 'slow'),
    duas,
  ),
  heavy('mjolnir', 'Mjolnir', 1850, [M, M], 0, 10, 'bolt', q('conditional', 'dazed')),
  heavy('dragon-wing', 'Asa Dracônica', 2050, [M, M], 0, 18, 'fire', q('immunity', 'fire'), duas),
  heavy(
    'plunderer-soul',
    'Alma Saqueadora',
    2550,
    [M, M],
    0,
    18,
    'dark',
    q('dual-conditional', 'enraged'),
    duas,
  ),
  heavy('winter-colossus', 'Kolosso do Inverno', 2550, [M, M], 0, 18, 'ice', q('omnishield'), duas),
  // Spear (p. 277)
  spear('dragon-tongue', 'Língua Dracônica', 500, [D, M], 1, 12, 'fire', q('magical')),
  spear(
    'rocinante',
    'Rocinante',
    500,
    [D, M],
    0,
    8,
    'physical',
    propria('+1 de dano para cada condição que você sofre.'),
    um,
  ),
  spear('serpent-lance', 'Lança Serpentina', 800, [D, M], 0, 16, 'physical', q('piercing')),
  spear('halberd', 'Alabarda', 1000, [D, M], 0, 12, 'physical', q('bulwark')),
  spear('narwhal-horn', 'Chifre de Narval', 1200, [D, M], 0, 12, 'ice', q('resistance', 'ice'), um),
  spear(
    'glaive-of-courage',
    'Glaive da Coragem',
    1300,
    [M, W],
    0,
    12,
    'earth',
    propria('Com ao menos três Laços de lealdade ou afeto, +1 na Defesa e na Defesa Mágica.'),
  ),
  spear(
    'morrigan',
    'Morrigan',
    1400,
    [D, M],
    1,
    12,
    'dark',
    propria('Ao atingir uma ou mais criaturas, você recupera 10 PM.'),
  ),
  spear(
    'gae-bolg',
    'Gae Bolg',
    1800,
    [D, M],
    1,
    12,
    'physical',
    propria(
      'No sucesso crítico do teste de Precisão, você pode gastar a oportunidade em +10 de dano.',
    ),
  ),
  spear('longinus', 'Longinus', 2000, [D, M], 1, 16, 'physical', q('conditional', 'weak')),
  spear(
    'nine-tooth-fork',
    'Garfo Nove-dentes',
    2500,
    [D, M],
    0,
    16,
    'poison',
    propria('Absorve dano de veneno.'),
  ),
  spear(
    'gungnir',
    'Gungnir',
    3000,
    [D, M],
    0,
    16,
    'light',
    propria('Imune a dano de fogo e gelo.'),
  ),
  // Sword (p. 278)
  sword('zweihander', 'Zweihänder', 400, [D, M], 1, 14, 'physical', null, duas),
  sword('rain', 'Chuva', 450, [D, D], 1, 10, 'ice', q('magical'), duas),
  sword('flamberge', 'Flambérgia', 500, [D, M], 1, 10, 'fire', null),
  sword('elegant-edge', 'Fio Elegante', 700, [D, I], 1, 6, 'physical', q('antistatus', 'enraged')),
  sword('joyeuse', 'Joiosa', 900, [M, W], 1, 10, 'physical', q('antistatus', 'shaken')),
  sword(
    'deadly-blade',
    'Lâmina Mortal',
    1000,
    [D, M],
    1,
    6,
    'dark',
    propria('+5 de dano contra alvos em crise.'),
  ),
  sword(
    'shooting-sword',
    'Espada Atiradora',
    1000,
    [D, M],
    1,
    10,
    'physical',
    propria('Pode atacar criaturas que voam.'),
    duas,
  ),
  sword('main-gauche', 'Main Gauche', 1000, [D, M], 1, 6, 'physical', q('bulwark')),
  sword(
    'rikizo',
    'Rikizo',
    1200,
    [D, I],
    1,
    10,
    'physical',
    propria('+2 de dano para cada classe que você dominou.'),
    duas,
  ),
  sword(
    'flesh-eater',
    'Devora-carne',
    1300,
    [M, M],
    0,
    10,
    'poison',
    propria('+5 de dano contra alvos fracos.'),
  ),
  sword('kusanagi', 'Kusanagi', 1500, [D, M], 1, 14, 'air', q('multi'), duas),
  sword('excalibur', 'Excalibur', 2300, [M, W], 1, 10, 'light', q('perfect-health'), duas),
  // Thrown (p. 279)
  thrown('crescent-edge', 'Fio Crescente', 350, [D, I], 0, 4, 'light', q('magical')),
  thrown('meteor-star', 'Estrela Meteórica', 350, [D, I], 1, 4, 'fire', null),
  thrown('throwing-axe', 'Machado de Arremesso', 350, [D, M], 0, 8, 'physical', null),
  thrown(
    'boomerang',
    'Bumerangue',
    750,
    [D, M],
    1,
    4,
    'physical',
    q('dual-hunter', 'beast,monster'),
  ),
  thrown('wind-dancer', 'Dançarina do Vento', 850, [D, W], 0, 8, 'air', q('piercing')),
  thrown(
    'acupuncturist',
    'Acupunturista',
    950,
    [D, I],
    1,
    8,
    'physical',
    q('antistatus', 'poisoned'),
  ),
  thrown('blue-pinwheel', 'Cata-vento Azul', 950, [D, I], 0, 4, 'ice', q('resistance', 'ice')),
  thrown(
    'old-lady-needle',
    'Agulha da Velha',
    1050,
    [D, I],
    1,
    4,
    'earth',
    q('resistance', 'dark'),
  ),
  thrown('chakram', 'Chakram', 1250, [D, M], 1, 4, 'physical', q('multi')),
  thrown('vajra', 'Vajra', 2050, [D, W], 1, 8, 'bolt', q('conditional', 'shaken')),
  thrown('shadow-orb', 'Orbe Sombrio', 2250, [D, I], 0, 4, 'dark', q('omnishield')),
  thrown(
    'hive-dart',
    'Dardo de Colmeia',
    2300,
    [D, D],
    0,
    4,
    'poison',
    q('dual-conditional', 'poisoned'),
  ),
  // Armaduras (p. 281–282): Defense fixa (marcial) ou bônus no dado de DEX
  armadura('viscous-jacket', 'Jaqueta Viscosa', 600, null, 1, 1, -1, q('antistatus', 'poisoned')),
  armadura('fox-suit', 'Traje de raposa', 650, null, 1, 1, 0, q('antistatus', 'slow')),
  armadura('shadow-tunic', 'Túnica Sombria', 650, null, 1, 1, 0, q('initiative-up')),
  armadura(
    'desperado-coat',
    'Casaco Desperado',
    750,
    null,
    1,
    1,
    -1,
    propria('O poder Barragem custa metade dos PM.'),
  ),
  armadura(
    'butler-suit',
    'Traje de Mordomo',
    800,
    null,
    1,
    2,
    -2,
    propria('Quando uma poção ou magisfera sua recupera PV, o alvo recupera 5 PV a mais.'),
  ),
  armadura(
    'maid-suit',
    'Traje de Camareira',
    800,
    null,
    1,
    2,
    -2,
    propria('Quando uma poção ou magisfera sua recupera PM, o alvo recupera 5 PM a mais.'),
  ),
  armadura(
    'bandit-jacket',
    'Jaqueta de Bandido',
    900,
    null,
    1,
    1,
    -1,
    propria('+1 nos testes de Precisão com adagas.'),
  ),
  armadura('crystal-plate', 'Placa de Cristal', 900, 11, 0, 0, -3, q('resistance', 'dark')),
  armadura(
    'valkyrie-wings',
    'Asas da Valquíria',
    900,
    11,
    0,
    1,
    -3,
    propria('O feitiço Golpe de Sobrevoo (Elementalista) custa metade dos PM.'),
  ),
  armadura(
    'heroic-armor',
    'Armadura Heroica',
    1000,
    12,
    0,
    0,
    -4,
    propria(
      'Sucesso crítico em teste de Precisão ou de Magia que tem você entre os alvos não gera oportunidade.',
    ),
  ),
  armadura(
    'black-belt',
    'Faixa Preta',
    1000,
    null,
    0,
    0,
    0,
    propria('+5 de dano nos ataques com armas de luta.'),
  ),
  armadura(
    'meditation-garb',
    'Traje de Meditação',
    1000,
    null,
    1,
    2,
    -2,
    propria('Quando você recupera PM, recupera 5 a mais.'),
  ),
  armadura('archmage-robe', 'Traje de Arquimago', 1200, null, 1, 2, -2, q('magic-up')),
  armadura(
    'automaton-suit',
    'Traje Autômato',
    1250,
    11,
    0,
    1,
    -3,
    propria('Imune a dano de terra e veneno; Vulnerável a dano de raio.'),
  ),
  armadura('adamantrunk', 'Adamantronco', 1300, 12, 0, 0, -4, q('bladebreaker')),
  armadura('blazing-yoroi', 'Yoroi Ardente', 1300, 12, 0, 0, -4, q('accuracy-up')),
  armadura(
    'demonic-laughter',
    'Riso Demoníaco',
    1500,
    12,
    0,
    0,
    -4,
    propria(
      'Quando um ataque corpo a corpo atinge você, quem atacou sofre 5 de dano de fogo (depois do ataque).',
    ),
  ),
  armadura('bioplate', 'Bioplaca', 1700, 11, 0, 0, -3, q('immunity', 'poison')),
  armadura('white-robe', 'Túnica Branca', 1700, null, 1, 2, -2, q('healing-up')),
  armadura(
    'grandma-clothes',
    'Roupa de Vovó',
    2000,
    null,
    0,
    2,
    -1,
    propria('Seu dado atual de VON conta como um tamanho acima (até d12).'),
  ),
  armadura('black-robe', 'Túnica Preta', 2200, null, 1, 2, -2, q('spellcasting-up')),
  armadura(
    'red-robe',
    'Túnica Vermelha',
    2500,
    null,
    0,
    2,
    -1,
    propria('Conta como arma arcana equipada para os requisitos dos poderes.'),
  ),
  // Escudos (p. 283): Defense e Magic Defense somadas
  escudo('aegis-fulgur', 'Égide, Fulgur', 800, null, 2, 0, 0, q('resistance', 'bolt')),
  escudo('aegis-gelum', 'Égide, Gelum', 800, null, 2, 0, 0, q('resistance', 'ice')),
  escudo('aegis-gorgonis', 'Égide, Górgonis', 800, null, 2, 0, 0, q('resistance', 'poison')),
  escudo('aegis-ignis', 'Égide, Ignis', 800, null, 2, 0, 0, q('resistance', 'fire')),
  escudo('aegis-lux', 'Égide, Lux', 800, null, 2, 0, 0, q('resistance', 'light')),
  escudo('aegis-terra', 'Égide, Terra', 800, null, 2, 0, 0, q('resistance', 'earth')),
  escudo('aegis-umbra', 'Égide, Umbra', 800, null, 2, 0, 0, q('resistance', 'dark')),
  escudo('aegis-ventus', 'Égide, Ventus', 800, null, 2, 0, 0, q('resistance', 'air')),
  escudo(
    'demonic-shield',
    'Escudo Demoníaco',
    950,
    null,
    2,
    2,
    0,
    propria('Em crise, quem causa dano a você pode ficar abalado.'),
    true,
  ),
  escudo('spring-shield', 'Escudo da Primavera', 1150, null, 2, 2, 0, q('vitality-up'), true),
  escudo(
    'seraphic-shield',
    'Escudo Seráfico',
    2050,
    null,
    2,
    2,
    0,
    propria('Em crise, você é imune a todas as condições.'),
    true,
  ),
  escudo('adamantower', 'Adamantorre', 2500, null, 2, 2, 0, q('omnishield'), true),
  // Acessórios (p. 285–287)
  acessorio('explorer-belt', 'Cinto de Explorador', 500, q('initiative-up')),
  acessorio('elegant-gloves', 'Luvas Elegantes', 500, q('antistatus', 'dazed')),
  acessorio('worn-gloves', 'Luvas Gastas', 500, q('antistatus', 'weak')),
  acessorio('silky-gloves', 'Luvas Sedosas', 500, q('antistatus', 'slow')),
  acessorio('warm-gloves', 'Luvas Quentes', 500, q('antistatus', 'shaken')),
  acessorio(
    'novice-boots',
    'Botas de Novato',
    600,
    propria('Com menos de 10 EXP, uma falha crítica sua dá 1 EXP na hora.'),
  ),
  acessorio(
    'hannya-mask',
    "Máscara Han'nya",
    700,
    propria('Todo dano que você causa em criaturas abaladas ignora Resistências.'),
  ),
  acessorio('amber-pendant', 'Pingente Âmbar', 700, q('resistance', 'earth')),
  acessorio('amethyst-pendant', 'Pingente Ametista', 700, q('resistance', 'dark')),
  acessorio('diamond-pendant', 'Pingente Diamante', 700, q('resistance', 'light')),
  acessorio('emerald-pendant', 'Pingente Esmeralda', 700, q('resistance', 'poison')),
  acessorio('opal-pendant', 'Pingente Opala', 700, q('resistance', 'air')),
  acessorio('ruby-pendant', 'Pingente Rubi', 700, q('resistance', 'fire')),
  acessorio('sapphire-pendant', 'Pingente Safira', 700, q('resistance', 'ice')),
  acessorio('topaz-pendant', 'Pingente Topázio', 700, q('resistance', 'bolt')),
  acessorio('sorcery-ring', 'Anel de Feitiçaria', 800, q('amulet')),
  acessorio(
    'wanderer-boots',
    'Botas de Vagante',
    900,
    propria('Quando o grupo faz uma descoberta em viagem, você ganha 1 Ponto de Fabula.'),
  ),
  acessorio('crested-helm', 'Elmo de crista', 1000, q('accuracy-up')),
  acessorio(
    'crimson-gloves',
    'Luvas Carmesins',
    1000,
    propria('+2 no teste de Precisão dos ataques com multi.'),
  ),
  acessorio('yellow-pointy-hat', 'Chapéu Pontudo Amarelo', 1000, q('magic-up')),
  acessorio('lion-ring', 'Anel do Leão', 1500, propria('+2 nos testes opostos que usam VON.')),
  acessorio('owl-ring', 'Anel da Coruja', 1500, propria('+2 nos testes opostos que usam AST.')),
  acessorio(
    'pupil-ring',
    'Anel do Pupilo',
    1500,
    propria('Com ao menos dois Laços de admiração, +1 na Defesa e na Defesa Mágica.'),
  ),
  acessorio(
    'tale-ring',
    'Anel de Contos',
    1500,
    propria('No sucesso crítico, você pode gastar a oportunidade para ganhar 1 Ponto de Fabula.'),
  ),
  acessorio('multilayer-gloves', 'Luvas de Pele Multicamada', 2000, q('perfect-health')),
  acessorio(
    'onion-ring',
    'Anel de Cebolas',
    2000,
    propria('+2 no PV e no PM máximos para cada classe diferente que você tem.'),
  ),
  acessorio(
    'ice-ring',
    'Anel de Gelo',
    2500,
    propria('Absorve dano de gelo; Vulnerável a dano de fogo.'),
  ),
  acessorio(
    'magma-ring',
    'Anel de Magma',
    2500,
    propria('Absorve dano de fogo; Vulnerável a dano de gelo.'),
  ),
  acessorio(
    'egg-ring',
    'Anel do Ovo',
    3000,
    propria('Ao ficar com 0 PV, você pode ficar com 1 PV; só vale de novo depois de descansar.'),
  ),
]

// ---------------------------------------------------------------- exemplos dos Atlas

/** Arma de Atlas: o ícone do livro decide se é marcial; `x` = marcial. */
const atlasArma =
  (categoria: CategoriaDeArma, padrao: OpcoesDaArma = {}) =>
  (
    id: string,
    nome: string,
    custo: number,
    precisao: readonly [Atributo, Atributo],
    bonus: number,
    dano: number,
    tipoDeDano: TipoDeDano,
    x: boolean,
    efeito: string,
    o: OpcoesDaArma = {},
  ) =>
    arma(categoria, { ...padrao, soIcone: true })(
      id,
      nome,
      custo,
      precisao,
      bonus,
      dano,
      tipoDeDano,
      propria(efeito),
      { ...o, marcial: x },
    )
const A = {
  arcane: atlasArma('arcane'),
  bow: atlasArma('bow', { duas: true, dist: true }),
  brawling: atlasArma('brawling'),
  dagger: atlasArma('dagger'),
  firearm: atlasArma('firearm', { dist: true }),
  flail: atlasArma('flail', { duas: true }),
  heavy: atlasArma('heavy'),
  spear: atlasArma('spear', { duas: true }),
  sword: atlasArma('sword'),
  thrown: atlasArma('thrown', { dist: true }),
}
const comAtlas = (atlas: string, lista: ExemploDeRaro[]) =>
  lista.map((e) => ({ ...e, grupo: `${atlas} · ${e.grupo.replace(/^Armas: .*/, 'Armas')}` }))

/** Atlas High Fantasy, pp. 78–81 (efeitos resumidos por nós). */
const DO_HIGH: ExemploDeRaro[] = [
  A.brawling(
    'emissary-of-justice',
    'Emissária da Justiça',
    600,
    [D, M],
    1,
    6,
    'physical',
    false,
    'Provocar contra uma criatura com mais PV que você tem sucesso automático.',
  ),
  A.thrown(
    'major-arcana',
    'Arcanos Maiores',
    900,
    [D, I],
    0,
    4,
    'physical',
    false,
    'Fundido a um Arcano, a Precisão com dois dados iguais é sucesso crítico (menos falha crítica).',
  ),
  A.dagger(
    'midas',
    'Midas',
    900,
    [D, I],
    1,
    4,
    'dark',
    false,
    'Roubo de Alma bem-sucedido contra elite ou campeão: o tesouro vale +100 zênites.',
  ),
  A.flail(
    'chimera-tail',
    'Rabo de Quimera',
    900,
    [D, D],
    0,
    12,
    'physical',
    true,
    '+1 de dano por espécie diferente de onde vieram seus feitiços de Quimerista (esquecidos não contam).',
  ),
  A.spear(
    'achilles',
    'Aquiles',
    1000,
    [D, M],
    0,
    12,
    'physical',
    true,
    'Com PV atual igual ou acima do máximo, você é imune a todas as condições.',
    um,
  ),
  A.arcane(
    'bestiary',
    'Bestiário',
    1200,
    [I, I],
    0,
    6,
    'light',
    false,
    '+2 nos testes de Magia contra a Defesa Mágica e nos testes opostos contra criaturas de que você conhece dois ou mais Traços.',
    duas,
  ),
  A.arcane(
    'chiaroscuro',
    'Chiaroscuro',
    1200,
    [I, W],
    0,
    10,
    'physical',
    true,
    'Ao aplicar um Símbolo, escolha: cada criatura recupera 5 PV, ou cada uma perde 5 PV.',
    duas,
  ),
  A.sword(
    'floating-blade',
    'Fio Flutuante',
    1200,
    [D, I],
    1,
    10,
    'air',
    true,
    'O dano dos seus feitiços de custo total até 20 PM ignora Imunidades e Resistências.',
    duas,
  ),
  A.heavy(
    'heavy-metal',
    'Arma pesada Metal',
    1200,
    [M, M],
    0,
    14,
    'bolt',
    true,
    'Atacando com Vibratto, o dano vira do tipo da escala do último verso cantado.',
    duas,
  ),
  A.spear(
    'shadow-waltz',
    'Valsa Sombria',
    1200,
    [D, M],
    0,
    12,
    'physical',
    true,
    'Ao levar uma criatura a 0 PV com ela, você pode fazer uma Dança Instantânea que aprendeu (mínimo 10 PM).',
  ),
  A.bow(
    'tametomo',
    'Tametomo',
    1500,
    [D, D],
    0,
    12,
    'ice',
    true,
    '+5 de dano em criaturas lentas ou abaladas.',
  ),
  A.bow(
    'eternal-night',
    'Noite Eterna',
    1800,
    [D, D],
    0,
    8,
    'dark',
    true,
    'Em crise, quem põe você entre os alvos de um feitiço ofensivo paga PV em vez de PM.',
  ),
  A.firearm(
    'ultimatum',
    'Ultimato',
    1800,
    [D, I],
    1,
    12,
    'earth',
    true,
    'Quem põe você entre os alvos de um feitiço ofensivo gasta 5 PM a mais; senão, não pode mirar você.',
  ),
  A.heavy(
    'avenger',
    'Vingador',
    2000,
    [M, M],
    0,
    14,
    'fire',
    true,
    'Quem aplica uma condição em você sofre a mesma na hora (não vale se você é imune ou já a tinha).',
  ),
  armadura(
    'dance-dress',
    'Vestido de Dança',
    1000,
    null,
    0,
    2,
    -1,
    propria(
      'Ao fazer uma Dança de duração "até o início do seu próximo turno", você se recupera de uma condição.',
    ),
    false,
  ),
  armadura(
    'elemental-suit',
    'Traje Elemental',
    1800,
    null,
    1,
    1,
    -2,
    propria('Em crise, seus feitiços de dano de ar, fogo, raio, gelo ou terra causam +5 de dano.'),
    false,
  ),
  armadura(
    'orichalcum',
    'Oricalco',
    2500,
    12,
    0,
    0,
    -4,
    propria('+10 PV máximos. Não pode ser destruída.'),
    true,
  ),
  escudo(
    'backpack-shield',
    'Escudo-mochila',
    1000,
    null,
    2,
    0,
    0,
    propria('Quando um poder faz você recuperar PI, recupera 1 PI a mais.'),
    false,
  ),
  escudo(
    'percussive-shield',
    'Escudo Percussivo',
    1700,
    null,
    2,
    0,
    0,
    propria('Harmonia conta com NP 2 acima (máximo 5).'),
    false,
  ),
  escudo(
    'argus',
    'Argus',
    2000,
    null,
    2,
    2,
    0,
    propria(
      'Com Roque do Rei e Decreto do Bispo, escolha uma criatura que você vê para não sofrer os efeitos.',
    ),
    true,
  ),
  escudo(
    'bladed-shield',
    'Escudo Laminado',
    2000,
    null,
    2,
    2,
    0,
    propria('Ataque com espada, lança ou arma pesada que tenha multi causa +5 de dano.'),
    true,
  ),
  escudo(
    'parry-shield',
    'Escudo do Aparo',
    2500,
    null,
    2,
    2,
    0,
    propria('Contra-ataque também dispara quando a Precisão do inimigo der número ímpar.'),
    true,
  ),
  acessorio(
    'negation-ring',
    'Anel da Negação',
    600,
    propria('Dissipar passa a custar 10 × A PM, com alvo "até três criaturas".'),
  ),
  acessorio(
    'occultist-ring',
    'Anel do Ocultista',
    600,
    propria(
      'Feitiços de alvo "até três criaturas" passam a "até quatro" (pague o PM do quarto alvo).',
    ),
  ),
  acessorio(
    'ivory-ring',
    'Anel de Marfim',
    700,
    propria(
      'Quando o Companheiro Fiel perde PV, você pode perder a mesma quantidade no lugar dele.',
    ),
  ),
  acessorio(
    'magic-palette',
    'Paleta Mágica',
    700,
    propria('O dano dos seus Símbolos ignora Resistências.'),
  ),
  acessorio(
    'strategist-diadem',
    'Diadema do Estrategista',
    800,
    propria(
      'Um aliado que age logo depois do seu turno na mesma rodada recupera 5 PM no início do turno dele.',
    ),
  ),
  acessorio(
    'alchemy-pouch',
    'Bolsa de Alquimia',
    1000,
    propria('Ao fazer uma poção com Engenhocas (Alquimia), você rola 1d20 a mais.'),
  ),
  acessorio(
    'sorcery-pendant',
    'Pingente de Feitiçaria',
    1200,
    propria(
      'Golpe Baixo também soma em feitiços ofensivos de alvo único que sofra ao menos uma condição.',
    ),
  ),
  acessorio(
    'dance-ribbon',
    'Fita de Dança',
    2000,
    propria('Equipada, o seu dado de DES sobe um passo (máximo d12).'),
  ),
]

/** Atlas Natural Fantasy, pp. 84–87 (efeitos resumidos por nós). */
const DO_NATURAL: ExemploDeRaro[] = [
  A.thrown(
    'shell',
    'Concha',
    500,
    [D, I],
    0,
    8,
    'physical',
    false,
    'Feito com Amor conta com NP 1 acima (máximo 4).',
  ),
  A.arcane(
    'camera-obscura',
    'Câmera Obscura',
    600,
    [I, I],
    0,
    6,
    'dark',
    false,
    '13 ou mais ao Estudar inimigos, com Imitação Mágica: aprende um feitiço de um deles como feitiço de Quimerista.',
    duas,
  ),
  A.spear(
    'memorialis',
    'Memorialis',
    700,
    [D, M],
    1,
    12,
    'physical',
    true,
    'Ao usar Cascata, você recupera 5 PM.',
  ),
  A.brawling(
    'flame-fan',
    'Leque das Chamas',
    800,
    [D, M],
    1,
    6,
    'fire',
    false,
    'Invocações com dois ou mais alvos causam dano extra igual ao seu NP em Invocações Conectadas.',
  ),
  A.firearm(
    'blunderbuss',
    'Garrucha',
    800,
    [D, I],
    1,
    8,
    'physical',
    false,
    'O primeiro ataque com ela em cada cena causa +5 de dano. Não é marcial.',
  ),
  A.arcane(
    'bronze-scale',
    'Balança de Bronze',
    900,
    [I, I],
    0,
    6,
    'earth',
    false,
    'Depois de um teste de Magia, se um dado for múltiplo do outro, recupera PI igual à metade do NP em Ventos do Comércio.',
    duas,
  ),
  A.spear(
    'giant-fork',
    'Garfo Gigante',
    1000,
    [D, M],
    0,
    16,
    'physical',
    true,
    'Com Garfo e Faca, você soma a RA ao dano do ataque.',
  ),
  A.dagger(
    'viper-bone',
    'Osso de Víbora',
    1200,
    [D, I],
    1,
    8,
    'poison',
    false,
    '+5 de dano quando não é o seu turno.',
  ),
  A.heavy(
    'summer-squeezer',
    'Espremedor Estival',
    1300,
    [M, M],
    0,
    18,
    'ice',
    true,
    'Contra uma só criatura que seja planta: +10 de dano; se ela estiver em crise, você e os aliados que te veem recuperam PM igual à RA.',
    duas,
  ),
  A.sword(
    'norimitsu',
    'Norimitsu',
    1400,
    [D, I],
    1,
    14,
    'physical',
    true,
    '+6 de dano contra inimigos elite ou campeão.',
    duas,
  ),
  A.heavy(
    'barrel',
    'Barril',
    1500,
    [M, M],
    0,
    18,
    'physical',
    true,
    'Ao acertar, pode gastar 1 Ponto de Comércio: dano extra de 5 × seu NP em Estoque Pessoal.',
    duas,
  ),
  A.arcane(
    'pinwheel-staff',
    'Cajado Cata-vento',
    1600,
    [W, W],
    0,
    6,
    'air',
    false,
    'Feitiços e invocações que causam dano de ar causam +10 de dano.',
    duas,
  ),
  A.firearm(
    'voltaic-hunter',
    'Caçador Voltaico',
    1600,
    [D, I],
    1,
    16,
    'bolt',
    true,
    'Depois de causar dano, se um dos alvos for Vulnerável a raio, causa 10 de dano de raio a cada inimigo que você vê.',
    duas,
  ),
  A.bow(
    'hirundo',
    'Hirundo',
    1800,
    [D, D],
    0,
    12,
    'light',
    true,
    'Depois de Encorajar, ataque livre com ela (RA 0 no dano).',
  ),
  armadura(
    'wool-cuirass',
    'Couraça de Lã',
    800,
    11,
    0,
    0,
    -3,
    propria('Fora de crise, Resistente a gelo e imune a fraco.'),
    true,
  ),
  armadura(
    'technician-jacket',
    'Jaqueta de Técnico',
    1000,
    null,
    1,
    1,
    -1,
    propria(
      'O fragmento elemental pode atingir até três criaturas que você vê e causa +5 de dano.',
    ),
    false,
  ),
  armadura(
    'noble-attire',
    'Traje Nobre',
    1600,
    null,
    1,
    1,
    0,
    propria('Em crise, o aliado que faz você recuperar PV também recupera 5 PM.'),
    false,
  ),
  armadura(
    'apothecary-garb',
    'Trajes de Boticário',
    1800,
    null,
    1,
    2,
    -2,
    propria('Chuva de Poções não divide a restauração pela metade.'),
    false,
  ),
  armadura(
    'fairy-tunic',
    'Túnica Feérica',
    2000,
    null,
    1,
    2,
    -2,
    propria('Sob um ou mais feitiços de duração Cena, +2 na Defesa Mágica.'),
    false,
  ),
  escudo(
    'plate-manica',
    'Manica de Placas',
    800,
    null,
    2,
    0,
    0,
    propria('Sem armadura marcial nem outro escudo, você pode usar os efeitos de Esquiva.'),
    false,
  ),
  escudo(
    'lid-shield',
    'Escudo-tampa',
    1500,
    null,
    2,
    2,
    0,
    propria('Dano causado com iguaria: +5.'),
    true,
  ),
  escudo(
    'lily-bracer',
    'Braçadeira-lírio',
    2000,
    null,
    2,
    2,
    0,
    propria('Com Jardinagem de Combate, pode plantar uma magissemente com Enxerto.'),
    true,
  ),
  acessorio(
    'watering-can',
    'Regador',
    500,
    propria('Invocação de água: preenche 1 seção do Relógio de Germinação de um PJ que você vê.'),
  ),
  acessorio(
    'pepper-powder',
    'Pimenta em Pó',
    600,
    propria('O dano de iguaria ou poção pode virar fogo (também o de Data de Validade).'),
  ),
  acessorio(
    'dandelion-obi',
    'Obi de Dente-de-leão',
    700,
    propria('Invocação de ar: você se recupera de uma condição.'),
  ),
  acessorio(
    'mechanical-heart',
    'Coração Mecânico',
    800,
    propria('Resistente a raio e fogo. Ao entrar em crise, perde o efeito até o próximo descanso.'),
  ),
  acessorio(
    'poison-toad-cloak',
    'Manto de Sapo Venenoso',
    900,
    propria(
      'Em conflito, quem perde PV pelo seu dano de veneno não recupera PV até o início do seu próximo turno.',
    ),
  ),
  acessorio(
    'handmade-scarf',
    'Cachecol Artesanal',
    1000,
    propria('Ganhar Pontos de Comércio com Verdadeiro Tesouro também dá 1 Ponto de Fabula.'),
  ),
  acessorio(
    'fallen-leaf-amulet',
    'Amuleto da Folha Caída',
    1500,
    propria('Árvore da Vida em crise: um aliado em crise que você vê também recupera o PV.'),
  ),
  acessorio(
    'eccentric-recipes',
    'Livro de Receitas dos Excêntricos',
    1600,
    propria(
      'Uma vez por descanso, rola de novo o efeito de uma combinação de dois sabores já descoberta.',
    ),
  ),
]

/** Atlas Techno Fantasy, pp. 82–85 (efeitos resumidos por nós; os módulos raros estão no Veículo Pessoal). */
const DO_TECHNO: ExemploDeRaro[] = [
  A.flail(
    'connector',
    'Conector',
    600,
    [D, D],
    0,
    8,
    'physical',
    false,
    'Pode ignorar o custo em PM de Sobreposição Tecnomágica.',
  ),
  A.brawling(
    'therion-ripper',
    'Rasgador Therion',
    700,
    [D, M],
    1,
    10,
    'physical',
    true,
    'Dano extra igual ao seu NP em Acromorfose; categoria igual à dos ataques desarmados; recebe Acromorfose Maior como ataque desarmado.',
  ),
  A.bow(
    'carbon-bow',
    'Arco de Carbono',
    800,
    [D, D],
    1,
    8,
    'physical',
    false,
    'A Defesa de cada alvo conta como o dado de DES atual dele.',
  ),
  A.arcane(
    'interface-ring',
    'Anel de Interface',
    1000,
    [W, W],
    0,
    6,
    'physical',
    false,
    'Metade do PM nos rituais ligados à rede de almas (Fantasma Cognitivo ou Navegador).',
  ),
  A.spear(
    'ignition-lance',
    'Lança de Ignição',
    1000,
    [D, M],
    0,
    16,
    'fire',
    true,
    'Compressão Tecnológica: pode pagar 10 PM em vez do PI para invocar o veículo pessoal.',
  ),
  A.firearm(
    'grenade-launcher',
    'Lança-granadas',
    1000,
    [D, I],
    0,
    16,
    'physical',
    true,
    'Com uma infusão no ataque, dano extra igual ao seu NP em Engenhocas.',
    duas,
  ),
  A.heavy(
    'crusher',
    'Esmagador',
    1100,
    [M, M],
    0,
    14,
    'physical',
    true,
    'Com Trespassar e acerto, escolha duas opções; com uma só, o alvo perde PV igual à RA da Precisão.',
    duas,
  ),
  A.brawling(
    'steady-pulse',
    'Pulso Firme',
    1200,
    [D, M],
    1,
    10,
    'physical',
    true,
    'Com o dado de um atributo acima do básico, dano extra igual ao seu NP em Resistir.',
  ),
  A.thrown(
    'rngenerator',
    'RNGerador',
    1200,
    [D, I],
    0,
    8,
    'dark',
    false,
    'Ao lançar Apostar com Sete da Sorte, pode usá-lo para trocar um dos dados (conta como o uso da cena).',
  ),
  A.sword(
    'butterfly-dream',
    'Sonho da Borboleta',
    1300,
    [D, I],
    1,
    10,
    'air',
    true,
    'Ao atingir criaturas com três ou mais seções no seu Relógio Mental, apaga 1.',
  ),
  A.dagger(
    'azotophore',
    'Azotóforo',
    1400,
    [D, I],
    1,
    8,
    'ice',
    false,
    'Seus feitiços de dano de gelo causam +5 de dano.',
  ),
  A.heavy(
    'seismic-pillar',
    'Pilar Sísmico',
    1600,
    [M, I],
    0,
    18,
    'earth',
    true,
    'O dano em criaturas com dado de VIG menor que o seu ignora Imunidades e Resistências.',
    duas,
  ),
  A.firearm(
    'precision-rifle',
    'Rifle de Precisão',
    1800,
    [D, I],
    1,
    16,
    'physical',
    true,
    'Olhos de Águia conta com NP 3 acima (máximo 8).',
    duas,
  ),
  A.firearm(
    'thunder-volcano',
    'Vulcão de Trovão',
    3000,
    [D, I],
    1,
    16,
    'bolt',
    true,
    'Ação Poder: até três ataques, com as regras do ataque com duas armas (livro básico, p. 69).',
    duas,
  ),
  armadura(
    'redirector',
    'Desdirecionador',
    1000,
    null,
    1,
    1,
    -1,
    propria('Sem escudo equipado, Resistente a dano físico.'),
    false,
  ),
  armadura(
    'scientist-coat',
    'Jaleco de Cientista',
    1500,
    null,
    1,
    2,
    -2,
    propria('Fórmula Secreta conta com NP 2 acima (máximo 7).'),
    false,
  ),
  armadura(
    'biomantle',
    'Biomanto',
    1800,
    null,
    1,
    1,
    0,
    propria('Poderes que gastam PV (Ecdise, Vismagus) custam metade.'),
    false,
  ),
  armadura(
    'psyskeleton',
    'Psiesqueleto',
    2000,
    11,
    0,
    1,
    -3,
    propria('Depois da ação Guarda, com o Relógio Mental cheio, você pode apagá-lo inteiro.'),
    true,
  ),
  escudo(
    'icebreaker',
    'Quebra-gelo',
    700,
    null,
    2,
    2,
    0,
    propria('Todo dano físico e fogo que você causa ignora Resistências.'),
    true,
  ),
  escudo(
    'ballistic-shield',
    'Escudo Balístico',
    800,
    null,
    2,
    0,
    0,
    propria('+1 na Precisão com armas à distância.'),
    false,
  ),
  escudo(
    'windshield',
    'Para-brisa',
    1000,
    null,
    2,
    2,
    0,
    propria('Dirigindo o veículo pessoal, Resistente a ar e gelo.'),
    true,
  ),
  escudo(
    'hecat-shield',
    'Escudo Hecat',
    2000,
    null,
    2,
    2,
    0,
    propria('Resistente a dano de feitiços; quando um feitiço causa dano a você, recupera 5 PM.'),
    true,
  ),
  acessorio(
    'spare-clip',
    'Pente Reserva',
    600,
    propria(
      'Uma vez por cena, depois de uma Precisão com arma de fogo, rola de novo um dos dados.',
    ),
  ),
  acessorio(
    'stun-grenades',
    'Granadas de Atordoamento',
    800,
    propria('O fragmento elemental que causa dano também deixa o alvo atordoado.'),
  ),
  acessorio(
    'gas-mask',
    'Máscara de Gás',
    900,
    propria('Resistente a veneno e imune a envenenado.'),
  ),
  acessorio(
    'pilot-helmet',
    'Capacete de Piloto',
    1000,
    propria(
      'No início do seu turno, em crise e dirigindo o veículo pessoal, você se recupera de uma condição.',
    ),
  ),
  acessorio(
    'first-aid-kit',
    'Kit de Primeiros-socorros',
    1500,
    propria(
      'Poção ou feitiço que cura PV: se um dos alvos estiver em crise, cada um recupera 5 PV a mais.',
    ),
  ),
  acessorio(
    'ego-mask',
    'Máscara de Ego',
    1500,
    propria(
      'Depois de invocar um Arcano no seu turno, ataque livre (RA 0 no dano); não dispensa o Arcano neste turno.',
    ),
  ),
  acessorio(
    'portable-assembler',
    'Montador Portátil',
    1500,
    propria('Uma vez por cena, gastar PI custa metade.'),
  ),
  acessorio(
    'omnidex',
    'Omnidex',
    2000,
    propria(
      'Ao Estudar um NPC, o resultado 12 ou menos vale 13 (menos a falha crítica). Equipado, o servidor aplica sozinho.',
    ),
  ),
]

EXEMPLOS.push(
  ...comAtlas('Atlas High Fantasy', DO_HIGH),
  ...comAtlas('Atlas Natural Fantasy', DO_NATURAL),
  ...comAtlas('Atlas Techno Fantasy', DO_TECHNO),
)

export const exemploDoLivro = (id: string | null | undefined) =>
  (id && EXEMPLOS.find((e) => e.id === id)) || null

/** O item do inventário a partir de um exemplo do livro. */
export const itemDoExemplo = (e: ExemploDeRaro): ItemDoInventario =>
  novoItemRaro(
    e.tipo,
    e.nome,
    { stats: { ...e.stats, accuracy: [...e.stats.accuracy] }, custo: e.custo, conta: [] },
    { base: null, example: e.id, quality: e.quality ? { ...e.quality } : null },
  )
