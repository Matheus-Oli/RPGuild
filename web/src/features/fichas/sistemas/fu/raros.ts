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
  precisao: '+1 no Accuracy (+100 z)',
  dano: '+4 de dano (+200 z)',
  atributos: 'Outros atributos no Accuracy (+50 z se for o mesmo duas vezes)',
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
    return 'Dagger, Thrown e Brawling não viram de duas mãos'
  if (a === 'precisao' && base.bonusDePrecisao >= 1) return 'a base já tem +1 ou mais no Accuracy'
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
    conta.push(`dano ${e.tipoDeDano} +${CUSTO_DO_TIPO} z`)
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
      conta.push('+1 no Accuracy +100 z')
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
        conta.push('um atributo só no Accuracy +50 z')
      } else conta.push('outros atributos no Accuracy')
      break
  }
  if (e.quality) {
    custo += e.quality.cost
    conta.push(`${e.quality.name || 'Quality'} +${e.quality.cost} z`)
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
      conta: e.quality ? [`${e.quality.name || 'Quality'} ${custo} z`] : [],
    }
  }
  const base = baseDeProtecao(e.base)
  if (!base || base.tipo !== tipo) return null
  const conta = [`${base.nome} ${base.custo} z`]
  if (e.quality) conta.push(`${e.quality.name || 'Quality'} +${e.quality.cost} z`)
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
  arcane: 'Arcane',
  bow: 'Bow',
  brawling: 'Brawling',
  dagger: 'Dagger',
  firearm: 'Firearm',
  flail: 'Flail',
  heavy: 'Heavy',
  spear: 'Spear',
  sword: 'Sword',
  thrown: 'Thrown',
}

interface OpcoesDaArma {
  duas?: boolean
  dist?: boolean
  /** Marcial pelo ícone do livro, além do dano 10+ e das categorias marciais. */
  marcial?: boolean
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
        martial: !!op.marcial || dano >= DANO_MARCIAL || MARCIAIS.includes(categoria),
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

const curaAoAcertar = propria('Ao atingir uma ou mais criaturas com ela, você recupera 5 HP.')

export const EXEMPLOS: ExemploDeRaro[] = [
  // Arcane (p. 270)
  arcane('blessed-mace', 'Blessed Mace', 200, [W, W], 0, 2, 'light', null),
  arcane(
    'encyclopedia',
    'Encyclopedia',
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
    propria('+2 nos Magic Checks e nos Opposed Checks contra Demons.'),
    duas,
  ),
  arcane('ferula', 'Ferula', 1050, [I, W], 0, 2, 'physical', q('magic-up')),
  arcane(
    'tyrant-scepter',
    'Scepter of Tyranny',
    1200,
    [W, W],
    0,
    6,
    'dark',
    propria('Quem é atingido por ela perde 10 MP.'),
    duas,
  ),
  arcane('cultes-des-goules', 'Cultes des Goules', 1400, [I, I], 0, 6, 'air', curaAoAcertar),
  arcane('caduceus', 'Caduceus', 1600, [W, W], 0, 6, 'physical', q('healing-up'), duas),
  arcane(
    'necronomicon',
    'Necronomicon',
    1800,
    [I, W],
    1,
    6,
    'dark',
    propria('Quem é atingido pelos seus feitiços ofensivos fica Shaken.'),
    duas,
  ),
  arcane(
    'yellow-book',
    'The Yellow Book',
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
    'Rafflesia Staff',
    2200,
    [W, W],
    0,
    6,
    'poison',
    propria('Quem é atingido pelos seus feitiços ofensivos fica Poisoned.'),
    duas,
  ),
  // Bow (p. 271)
  bow('hand-crossbow', 'Hand Crossbow', 150, [D, I], 0, 4, 'physical', null, um),
  bow('composite-bow', 'Composite Bow', 250, [D, M], 1, 8, 'physical', null),
  bow('siegebreaker', 'Siegebreaker', 750, [D, I], 0, 12, 'physical', q('piercing')),
  bow('yoichi', 'Yoichi', 900, [D, D], 1, 8, 'air', q('antistatus', 'shaken')),
  bow('thunder-bow', 'Thunder Bow', 1000, [D, D], 0, 8, 'bolt', q('resistance', 'bolt')),
  bow(
    'plunderer-bow',
    'Plunderer Bow',
    1250,
    [D, I],
    0,
    8,
    'fire',
    propria('Ao deixar uma criatura com 0 HP com ela, você recupera 2 IP na hora.'),
  ),
  bow('repeating-crossbow', 'Repeating Crossbow', 1350, [D, I], 0, 12, 'physical', q('multi')),
  bow(
    'drakebow',
    'Drakebow',
    1500,
    [D, D],
    0,
    12,
    'earth',
    propria('Ao atingir um alvo que voa, você pode obrigá-lo a pousar na hora.'),
  ),
  bow(
    'cold-envy',
    'Cold Envy',
    1500,
    [D, D],
    0,
    12,
    'ice',
    propria(
      'Ao atingir uma ou mais criaturas, se você tem ao menos um Bond de Inferiority, recupera 5 MP.',
    ),
  ),
  bow('gorgon-eye', 'Gorgon Eye', 2000, [D, D], 0, 12, 'poison', q('conditional', 'slow')),
  bow('artemis', 'Artemis', 2100, [D, D], 1, 12, 'light', q('immunity', 'dark')),
  // Brawling (p. 272)
  brawling('nekode', 'Nekode', 250, [D, M], 1, 6, 'physical', null),
  brawling('infernal-fist', 'Infernal Fist', 350, [D, M], 0, 6, 'dark', q('magical')),
  brawling('frost-hand', 'Frost Hand', 750, [D, M], 0, 6, 'ice', q('antistatus', 'enraged')),
  brawling('bear-paw', 'Bear Paw', 850, [D, M], 0, 10, 'physical', q('antistatus', 'weak')),
  brawling(
    'combustion-fist',
    'Combustion Fist',
    950,
    [D, M],
    0,
    6,
    'fire',
    q('resistance', 'fire'),
  ),
  brawling('silver-claw', 'Silver Claw', 1100, [D, D], 0, 6, 'light', q('amulet')),
  brawling(
    'old-bandages',
    'Old Bandages',
    1250,
    [D, M],
    1,
    6,
    'physical',
    q('dual-resistance', 'dark,poison'),
  ),
  brawling('storm-fist', 'Storm Fist', 1300, [M, M], 0, 6, 'bolt', q('multi')),
  brawling(
    'lobster-claw',
    'Lobster Claw',
    1950,
    [D, M],
    1,
    10,
    'physical',
    q('conditional', 'slow'),
  ),
  brawling('digger-glove', 'Digger Glove', 2000, [M, M], 0, 10, 'earth', q('conditional', 'dazed')),
  brawling(
    'venom-claw',
    'Venom Claw',
    2250,
    [D, M],
    1,
    6,
    'physical',
    q('dual-conditional', 'poisoned'),
  ),
  brawling(
    'hand-of-god',
    'Hand of God',
    2550,
    [D, M],
    1,
    10,
    'light',
    propria('O dano dela ignora Affinities.'),
  ),
  // Dagger (p. 273)
  dagger('latrodectus', 'Latrodectus', 250, [D, I], 1, 4, 'poison', null),
  dagger('heart-knife', 'Heart Knife', 550, [D, W], 0, 4, 'light', q('hunter', 'demon')),
  dagger('atom-cutter', 'Atom Cutter', 600, [D, D], 1, 4, 'physical', q('piercing'), {
    duas: true,
    dist: true,
  }),
  dagger('silent-edge', 'Silent Edge', 700, [D, D], 0, 4, 'air', q('antistatus', 'slow')),
  dagger(
    'spellbreaker',
    'Spellbreaker',
    850,
    [D, I],
    1,
    4,
    'dark',
    propria(
      'Ao atingir uma criatura num ataque de alvo único, você pode encerrar um feitiço de duração Scene que esteja nela.',
    ),
  ),
  dagger(
    'assassin-blade',
    "Assassin's Blade",
    1000,
    [D, I],
    1,
    4,
    'physical',
    propria('+5 de dano contra alvos em Crisis.'),
  ),
  dagger('gourmet-cutter', 'Gourmet Cutter', 1350, [D, I], 1, 8, 'physical', curaAoAcertar),
  dagger(
    'barbed-knife',
    'Barbed Knife',
    1650,
    [D, I],
    1,
    4,
    'physical',
    q('conditional', 'shaken'),
  ),
  dagger('cold-finger', 'Cold Finger', 1950, [D, I], 1, 8, 'ice', q('conditional', 'weak')),
  dagger(
    'wasp',
    'Wasp',
    2200,
    [D, D],
    1,
    4,
    'physical',
    propria('Os ataques com ela têm multi (3).'),
  ),
  dagger(
    'frenzy-spike',
    'Frenzy Spike',
    2450,
    [I, I],
    1,
    8,
    'fire',
    q('dual-conditional', 'enraged'),
  ),
  // Firearm (p. 274)
  firearm('revolver', 'Revolver', 300, [D, D], 0, 8, 'physical', null),
  firearm('istinggar', 'Istinggar', 350, [D, I], 1, 12, 'physical', null, duas),
  firearm('magic-shot', 'Magic Shot', 400, [I, I], 0, 8, 'physical', q('magical')),
  firearm(
    'diamond-pistol',
    'Diamond Pistol',
    650,
    [D, I],
    1,
    8,
    'physical',
    q('hunter', 'construct'),
  ),
  firearm(
    'slayer',
    'Slayer',
    800,
    [D, I],
    0,
    8,
    'physical',
    propria('+5 de dano contra quem você tem um Bond de Hatred.'),
  ),
  firearm('comet-gun', 'Comet Gun', 950, [D, I], 1, 8, 'dark', q('antistatus', 'dazed')),
  firearm(
    'casemate-cannon',
    'Casemate Cannon',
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
    'Chemomusket',
    1300,
    [D, I],
    0,
    8,
    'poison',
    propria('As poções que você cria com seus IP causam 5 de dano a mais e recuperam 5 HP a mais.'),
  ),
  firearm('calamity', 'Calamity', 1550, [D, I], 0, 16, 'fire', q('multi'), duas),
  firearm('freezing-shot', 'Freezing Shot', 1850, [D, I], 0, 8, 'ice', q('conditional', 'slow')),
  firearm(
    'quatermain',
    'Quatermain',
    2600,
    [D, I],
    1,
    12,
    'air',
    propria('Dano a mais igual aos IP que faltam para o seu máximo.'),
    duas,
  ),
  // Flail (p. 275)
  flail('old-whip', 'Old Whip', 650, [D, D], 0, 8, 'physical', q('dual-hunter', 'beast,monster')),
  flail('twilight-star', 'Twilight Star', 750, [D, D], 0, 4, 'dark', q('antistatus', 'shaken'), um),
  flail(
    'witchbane',
    'Witchbane',
    800,
    [D, D],
    1,
    8,
    'physical',
    propria('O dano vai para os MP do alvo, não para os HP; o que passar de 0 MP vai para os HP.'),
  ),
  flail('salamander', 'Salamander', 1000, [D, M], 0, 8, 'physical', q('resistance', 'fire'), um),
  flail('nunchaku', 'Nunchaku', 1100, [D, M], 0, 8, 'physical', q('bulwark'), um),
  flail(
    'dominatrix',
    'Dominatrix',
    1200,
    [D, W],
    0,
    8,
    'fire',
    propria('+2 nos Accuracy e Magic Checks contra alvos Enraged.'),
    um,
  ),
  flail('whip-blade', 'Whip Blade', 1400, [D, M], 1, 12, 'physical', q('multi')),
  flail('silk-thread', 'Silk Thread', 1450, [D, D], 0, 12, 'physical', q('bladebreaker')),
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
    'Carp Barbel',
    2800,
    [D, W],
    0,
    12,
    'physical',
    propria('Immune a dano light e dark.'),
  ),
  // Heavy (p. 276)
  heavy('berdiche', 'Berdiche', 350, [M, M], 1, 14, 'physical', null, duas),
  heavy(
    'artisan-hammer',
    "Artisan's Hammer",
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
    "Beast's Belly",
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
    'Forest Axe',
    750,
    [M, M],
    0,
    10,
    'physical',
    q('dual-hunter', 'beast,plant'),
  ),
  heavy('adamantel', 'Adamantel', 1050, [M, M], 0, 14, 'physical', q('bulwark'), duas),
  heavy('aura-hammer', 'Aura Hammer', 1350, [M, M], 0, 14, 'light', q('multi'), duas),
  heavy(
    'gravity-mace',
    'Gravity Mace',
    1850,
    [M, M],
    0,
    14,
    'earth',
    q('conditional', 'slow'),
    duas,
  ),
  heavy('mjolnir', 'Mjolnir', 1850, [M, M], 0, 10, 'bolt', q('conditional', 'dazed')),
  heavy('dragon-wing', 'Dragon Wing', 2050, [M, M], 0, 18, 'fire', q('immunity', 'fire'), duas),
  heavy(
    'plunderer-soul',
    "Plunderer's Soul",
    2550,
    [M, M],
    0,
    18,
    'dark',
    q('dual-conditional', 'enraged'),
    duas,
  ),
  heavy('winter-colossus', 'Winter Colossus', 2550, [M, M], 0, 18, 'ice', q('omnishield'), duas),
  // Spear (p. 277)
  spear('dragon-tongue', 'Dragon Tongue', 500, [D, M], 1, 12, 'fire', q('magical')),
  spear(
    'rocinante',
    'Rocinante',
    500,
    [D, M],
    0,
    8,
    'physical',
    propria('+1 de dano para cada status que você sofre.'),
    um,
  ),
  spear('serpent-lance', 'Serpent Lance', 800, [D, M], 0, 16, 'physical', q('piercing')),
  spear('halberd', 'Halberd', 1000, [D, M], 0, 12, 'physical', q('bulwark')),
  spear('narwhal-horn', 'Narwhal Horn', 1200, [D, M], 0, 12, 'ice', q('resistance', 'ice'), um),
  spear(
    'glaive-of-courage',
    'Glaive of Courage',
    1300,
    [M, W],
    0,
    12,
    'earth',
    propria('Com ao menos três Bonds de Loyalty ou Affection, +1 na Defense e na Magic Defense.'),
  ),
  spear(
    'morrigan',
    'Morrigan',
    1400,
    [D, M],
    1,
    12,
    'dark',
    propria('Ao atingir uma ou mais criaturas, você recupera 10 MP.'),
  ),
  spear(
    'gae-bolg',
    'Gae Bolg',
    1800,
    [D, M],
    1,
    12,
    'physical',
    propria('No Critical do Accuracy Check, você pode gastar a Opportunity em +10 de dano.'),
  ),
  spear('longinus', 'Longinus', 2000, [D, M], 1, 16, 'physical', q('conditional', 'weak')),
  spear(
    'nine-tooth-fork',
    'Nine-Tooth Fork',
    2500,
    [D, M],
    0,
    16,
    'poison',
    propria('Absorb dano poison.'),
  ),
  spear('gungnir', 'Gungnir', 3000, [D, M], 0, 16, 'light', propria('Immune a dano fire e ice.')),
  // Sword (p. 278)
  sword('zweihander', 'Zweihänder', 400, [D, M], 1, 14, 'physical', null, duas),
  sword('rain', 'Rain', 450, [D, D], 1, 10, 'ice', q('magical'), duas),
  sword('flamberge', 'Flamberge', 500, [D, M], 1, 10, 'fire', null),
  sword('elegant-edge', 'Elegant Edge', 700, [D, I], 1, 6, 'physical', q('antistatus', 'enraged')),
  sword('joyeuse', 'Joyeuse', 900, [M, W], 1, 10, 'physical', q('antistatus', 'shaken')),
  sword(
    'deadly-blade',
    'Deadly Blade',
    1000,
    [D, M],
    1,
    6,
    'dark',
    propria('+5 de dano contra alvos em Crisis.'),
  ),
  sword(
    'shooting-sword',
    'Shooting Sword',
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
    'Flesh Eater',
    1300,
    [M, M],
    0,
    10,
    'poison',
    propria('+5 de dano contra alvos Weak.'),
  ),
  sword('kusanagi', 'Kusanagi', 1500, [D, M], 1, 14, 'air', q('multi'), duas),
  sword('excalibur', 'Excalibur', 2300, [M, W], 1, 10, 'light', q('perfect-health'), duas),
  // Thrown (p. 279)
  thrown('crescent-edge', 'Crescent Edge', 350, [D, I], 0, 4, 'light', q('magical')),
  thrown('meteor-star', 'Meteor Star', 350, [D, I], 1, 4, 'fire', null),
  thrown('throwing-axe', 'Throwing Axe', 350, [D, M], 0, 8, 'physical', null),
  thrown(
    'boomerang',
    'Boomerang',
    750,
    [D, M],
    1,
    4,
    'physical',
    q('dual-hunter', 'beast,monster'),
  ),
  thrown('wind-dancer', 'Wind Dancer', 850, [D, W], 0, 8, 'air', q('piercing')),
  thrown(
    'acupuncturist',
    'Acupuncturist',
    950,
    [D, I],
    1,
    8,
    'physical',
    q('antistatus', 'poisoned'),
  ),
  thrown('blue-pinwheel', 'Blue Pinwheel', 950, [D, I], 0, 4, 'ice', q('resistance', 'ice')),
  thrown(
    'old-lady-needle',
    "Old Lady's Needle",
    1050,
    [D, I],
    1,
    4,
    'earth',
    q('resistance', 'dark'),
  ),
  thrown('chakram', 'Chakram', 1250, [D, M], 1, 4, 'physical', q('multi')),
  thrown('vajra', 'Vajra', 2050, [D, W], 1, 8, 'bolt', q('conditional', 'shaken')),
  thrown('shadow-orb', 'Shadow Orb', 2250, [D, I], 0, 4, 'dark', q('omnishield')),
  thrown('hive-dart', 'Hive Dart', 2300, [D, D], 0, 4, 'poison', q('dual-conditional', 'poisoned')),
  // Armaduras (p. 281–282): Defense fixa (marcial) ou bônus no dado de DEX
  armadura('viscous-jacket', 'Viscous Jacket', 600, null, 1, 1, -1, q('antistatus', 'poisoned')),
  armadura('fox-suit', 'Fox Suit', 650, null, 1, 1, 0, q('antistatus', 'slow')),
  armadura('shadow-tunic', 'Shadow Tunic', 650, null, 1, 1, 0, q('initiative-up')),
  armadura(
    'desperado-coat',
    'Desperado Coat',
    750,
    null,
    1,
    1,
    -1,
    propria('A Skill Barrage custa metade dos MP.'),
  ),
  armadura(
    'butler-suit',
    'Butler Suit',
    800,
    null,
    1,
    2,
    -2,
    propria('Quando uma poção ou Magisphere sua recupera HP, o alvo recupera 5 HP a mais.'),
  ),
  armadura(
    'maid-suit',
    'Maid Suit',
    800,
    null,
    1,
    2,
    -2,
    propria('Quando uma poção ou Magisphere sua recupera MP, o alvo recupera 5 MP a mais.'),
  ),
  armadura(
    'bandit-jacket',
    'Bandit Jacket',
    900,
    null,
    1,
    1,
    -1,
    propria('+1 nos Accuracy Checks com Daggers.'),
  ),
  armadura('crystal-plate', 'Crystal Plate', 900, 11, 0, 0, -3, q('resistance', 'dark')),
  armadura(
    'valkyrie-wings',
    'Valkyrie Wings',
    900,
    11,
    0,
    1,
    -3,
    propria('O feitiço Soaring Strike (Elementalist) custa metade dos MP.'),
  ),
  armadura(
    'heroic-armor',
    'Heroic Armor',
    1000,
    12,
    0,
    0,
    -4,
    propria(
      'Critical em Accuracy ou Magic Check que tem você entre os alvos não gera Opportunity.',
    ),
  ),
  armadura(
    'black-belt',
    'Black Belt',
    1000,
    null,
    0,
    0,
    0,
    propria('+5 de dano nos ataques com armas Brawling.'),
  ),
  armadura(
    'meditation-garb',
    'Meditation Garb',
    1000,
    null,
    1,
    2,
    -2,
    propria('Quando você recupera MP, recupera 5 a mais.'),
  ),
  armadura('archmage-robe', 'Archmage Robe', 1200, null, 1, 2, -2, q('magic-up')),
  armadura(
    'automaton-suit',
    'Automaton Suit',
    1250,
    11,
    0,
    1,
    -3,
    propria('Immune a dano earth e poison; Vulnerable a dano bolt.'),
  ),
  armadura('adamantrunk', 'Adamantrunk', 1300, 12, 0, 0, -4, q('bladebreaker')),
  armadura('blazing-yoroi', 'Blazing Yoroi', 1300, 12, 0, 0, -4, q('accuracy-up')),
  armadura(
    'demonic-laughter',
    'Demonic Laughter',
    1500,
    12,
    0,
    0,
    -4,
    propria(
      'Quando um ataque corpo a corpo atinge você, quem atacou sofre 5 de dano fire (depois do ataque).',
    ),
  ),
  armadura('bioplate', 'Bioplate', 1700, 11, 0, 0, -3, q('immunity', 'poison')),
  armadura('white-robe', 'White Robe', 1700, null, 1, 2, -2, q('healing-up')),
  armadura(
    'grandma-clothes',
    "Grandma's Clothes",
    2000,
    null,
    0,
    2,
    -1,
    propria('Seu dado atual de WLP conta como um tamanho acima (até d12).'),
  ),
  armadura('black-robe', 'Black Robe', 2200, null, 1, 2, -2, q('spellcasting-up')),
  armadura(
    'red-robe',
    'Red Robe',
    2500,
    null,
    0,
    2,
    -1,
    propria('Conta como arma Arcane equipada para os requisitos das Skills.'),
  ),
  // Escudos (p. 283): Defense e Magic Defense somadas
  escudo('aegis-fulgur', 'Aegis, Fulgur', 800, null, 2, 0, 0, q('resistance', 'bolt')),
  escudo('aegis-gelum', 'Aegis, Gelum', 800, null, 2, 0, 0, q('resistance', 'ice')),
  escudo('aegis-gorgonis', 'Aegis, Gorgonis', 800, null, 2, 0, 0, q('resistance', 'poison')),
  escudo('aegis-ignis', 'Aegis, Ignis', 800, null, 2, 0, 0, q('resistance', 'fire')),
  escudo('aegis-lux', 'Aegis, Lux', 800, null, 2, 0, 0, q('resistance', 'light')),
  escudo('aegis-terra', 'Aegis, Terra', 800, null, 2, 0, 0, q('resistance', 'earth')),
  escudo('aegis-umbra', 'Aegis, Umbra', 800, null, 2, 0, 0, q('resistance', 'dark')),
  escudo('aegis-ventus', 'Aegis, Ventus', 800, null, 2, 0, 0, q('resistance', 'air')),
  escudo(
    'demonic-shield',
    'Demonic Shield',
    950,
    null,
    2,
    2,
    0,
    propria('Em Crisis, quem causa dano a você pode ficar Shaken.'),
    true,
  ),
  escudo('spring-shield', 'Spring Shield', 1150, null, 2, 2, 0, q('vitality-up'), true),
  escudo(
    'seraphic-shield',
    'Seraphic Shield',
    2050,
    null,
    2,
    2,
    0,
    propria('Em Crisis, você é imune a todos os status.'),
    true,
  ),
  escudo('adamantower', 'Adamantower', 2500, null, 2, 2, 0, q('omnishield'), true),
  // Acessórios (p. 285–287)
  acessorio('explorer-belt', "Explorer's Belt", 500, q('initiative-up')),
  acessorio('elegant-gloves', 'Elegant Gloves', 500, q('antistatus', 'dazed')),
  acessorio('worn-gloves', 'Worn Gloves', 500, q('antistatus', 'weak')),
  acessorio('silky-gloves', 'Silky Gloves', 500, q('antistatus', 'slow')),
  acessorio('warm-gloves', 'Warm Gloves', 500, q('antistatus', 'shaken')),
  acessorio(
    'novice-boots',
    "Novice's Boots",
    600,
    propria('Com menos de 10 XP, um Fumble seu dá 1 XP na hora.'),
  ),
  acessorio(
    'hannya-mask',
    "Han'nya Mask",
    700,
    propria('Todo dano que você causa em criaturas Shaken ignora Resistances.'),
  ),
  acessorio('amber-pendant', 'Amber Pendant', 700, q('resistance', 'earth')),
  acessorio('amethyst-pendant', 'Amethyst Pendant', 700, q('resistance', 'dark')),
  acessorio('diamond-pendant', 'Diamond Pendant', 700, q('resistance', 'light')),
  acessorio('emerald-pendant', 'Emerald Pendant', 700, q('resistance', 'poison')),
  acessorio('opal-pendant', 'Opal Pendant', 700, q('resistance', 'air')),
  acessorio('ruby-pendant', 'Ruby Pendant', 700, q('resistance', 'fire')),
  acessorio('sapphire-pendant', 'Sapphire Pendant', 700, q('resistance', 'ice')),
  acessorio('topaz-pendant', 'Topaz Pendant', 700, q('resistance', 'bolt')),
  acessorio('sorcery-ring', 'Sorcery Ring', 800, q('amulet')),
  acessorio(
    'wanderer-boots',
    "Wanderer's Boots",
    900,
    propria('Quando o grupo faz uma descoberta em viagem, você ganha 1 Fabula Point.'),
  ),
  acessorio('crested-helm', 'Crested Helm', 1000, q('accuracy-up')),
  acessorio(
    'crimson-gloves',
    'Crimson Gloves',
    1000,
    propria('+2 no Accuracy Check dos ataques com multi.'),
  ),
  acessorio('yellow-pointy-hat', 'Yellow Pointy Hat', 1000, q('magic-up')),
  acessorio('lion-ring', 'Lion Ring', 1500, propria('+2 nos Opposed Checks que usam WLP.')),
  acessorio('owl-ring', 'Owl Ring', 1500, propria('+2 nos Opposed Checks que usam INS.')),
  acessorio(
    'pupil-ring',
    "Pupil's Ring",
    1500,
    propria('Com ao menos dois Bonds de Admiration, +1 na Defense e na Magic Defense.'),
  ),
  acessorio(
    'tale-ring',
    'Tale Ring',
    1500,
    propria('No Critical, você pode gastar a Opportunity para ganhar 1 Fabula Point.'),
  ),
  acessorio('multilayer-gloves', 'Multilayer Skin Gloves', 2000, q('perfect-health')),
  acessorio(
    'onion-ring',
    'Onion Ring',
    2000,
    propria('+2 no HP e no MP máximos para cada classe diferente que você tem.'),
  ),
  acessorio('ice-ring', 'Ice Ring', 2500, propria('Absorb dano ice; Vulnerable a dano fire.')),
  acessorio('magma-ring', 'Magma Ring', 2500, propria('Absorb dano fire; Vulnerable a dano ice.')),
  acessorio(
    'egg-ring',
    'Egg Ring',
    3000,
    propria('Ao ficar com 0 HP, você pode ficar com 1 HP; só vale de novo depois de descansar.'),
  ),
]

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
