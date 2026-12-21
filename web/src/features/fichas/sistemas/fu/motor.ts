import { efeitoDoArcano } from './arcanos'
import { efeitoDaPeculiaridade } from './atlas/peculiaridades'
import { efeitoPassivoDoJardim } from './natural/jardim'
import { imunidadesDaEspecie } from './npc/especies'
import { NOME_DA_ESPECIE } from './npc/modelo'
import { CLASSES, classeDoCatalogo, type ItemMarcial } from './classes'
import { STATUS, type Atributo, type DadosFu, type ItemDoInventario, type Status } from './dados'
import {
  ATAQUE_DESARMADO,
  equipamentoDoCatalogo,
  type NumerosDaArma,
  type NumerosDaProtecao,
} from './equipamento'
import { efeitoDaHeroica, efeitoDaSkill, type Quando } from './efeitos'
import { heroicaDoCatalogo } from './heroicas'
import {
  efeitosDasHoplosferas,
  heroicasDasMnemosferas,
  slDasMnemosferas,
  tipoDaHoplosferaNaArma,
} from './techno/tecnosferas'
import { terioformaDoCatalogo } from './techno/terioformas'
import {
  BONUS_DA_MIRA,
  defesaExtraDosModulos,
  ehItemVirtual,
  espacosDoVeiculo,
  estaPilotando,
  itemVirtualDoModulo,
  modulosAtivosDoTipo,
  temSuporteAtivo,
} from './techno/veiculo'
import { qualityDoCatalogo, tipoEscolhido, valoresEscolhidos, type Quality } from './qualidades'
import type { TipoDeDano } from '@/lib/api/rolagens'

/**
 * O que as classes somam nos números da ficha (passo 5): Free Benefits (livro básico, p. 35 e
 * 176–219), Skills com número (Fortress, Focused, Dodge...) e Heroic Skills (p. 232–241). Funções
 * puras; cada bônus vem com a origem, para a dica do número ("+5 · Guardian · +3 · Fortress").
 * Quais Skills entram aqui e quais ficam como lembrete: `efeitos.ts`.
 */

/** Um pedaço de bônus e de onde ele vem. */
export interface Parcela {
  valor: number
  origem: string
}

/** Os números que classes, Skills e equipamento mudam. */
export interface Bonus {
  hp?: number
  mp?: number
  ip?: number
  defense?: number
  magicDefense?: number
  initiative?: number
}

export type AlvoDoBonus = keyof Bonus

/** A partir deste nível Extra HP, Extra MP e os Powerful dão o dobro. */
export const NIVEL_DO_BONUS_DOBRADO = 40

const soma = (p: Parcela[]) => p.reduce((s, x) => s + x.valor, 0)

/** "+5 · Guardian · +3 · Fortress" (vazio sem parcelas). */
export const textoDasParcelas = (p: Parcela[]) =>
  p
    .filter((x) => x.valor)
    .map((x) => `${x.valor > 0 ? '+' : '−'}${Math.abs(x.valor)} · ${x.origem}`)
    .join(' · ')

/** O SL que o personagem tem numa Skill de classe do catálogo (somando as classes, se houver). */
export const slTotal = (d: DadosFu, skill: string) =>
  d.classes.reduce(
    (s, c) => s + (c.catalog ? (c.skills.find((x) => x.catalog === skill)?.level ?? 0) : 0),
    0,
  ) +
  // Mnemosferas ativas (Atlas Techno Fantasy): os poderes delas contam como poderes do personagem.
  (d.technospheres.mnemospheres.length ? slDasMnemosferas(d, idsEquipados(d), skill) : 0)

/** Os ids dos itens equipados que valem (onde as tecnosferas estão encaixadas). */
const idsEquipados = (d: DadosFu) => itensEquipados(d).map((i) => i.id)

/** Nome da Skill de classe pelo id (o primeiro do catálogo que bate). */
function nomeDaSkill(d: DadosFu, skill: string) {
  for (const c of d.classes) {
    const s = classeDoCatalogo(c.catalog)?.skills.find((x) => x.id === skill)
    if (s) return s.nome
  }
  // Poder vindo de uma mnemosfera: o nome está em qualquer classe do catálogo.
  return CLASSES.flatMap((c) => c.skills).find((x) => x.id === skill)?.nome ?? skill
}

/** Quantas vezes o personagem tem a Heroic Skill. */
export const temHeroica = (d: DadosFu, id: string) =>
  d.heroicSkills.filter((h) => h.catalog === id).length +
  // Mnemosfera dominada (nível 5) ativa: a Heroic Skill dela vale enquanto o item está equipado.
  (d.technospheres.mnemospheres.length
    ? heroicasDasMnemosferas(d, idsEquipados(d)).filter((h) => h === id).length
    : 0)

const nomeDaHeroica = (id: string) => heroicaDoCatalogo(id)?.nome ?? id

// ---------------------------------------------------------------- equipamento (passo 6)

/**
 * Os itens virtuais do Veículo Pessoal (Atlas Techno Fantasy): os módulos de arma e de armadura ativos
 * de quem está pilotando, como itens só para as contas (nunca gravados na ficha).
 */
export function itensVirtuaisDoVeiculo(d: DadosFu): ItemDoInventario[] {
  if (!estaPilotando(d)) return []
  const np = slTotal(d, 'personal-vehicle')
  return [...modulosAtivosDoTipo(d, 'weapon'), ...modulosAtivosDoTipo(d, 'armor')].flatMap(
    ({ m }) => {
      const item = itemVirtualDoModulo(m, np)
      return item ? [item] : []
    },
  )
}

/** O item do inventário pelo id (ou o módulo do veículo, para os ids virtuais). */
export const itemPorId = (d: DadosFu, id: string | null | undefined) =>
  id
    ? ehItemVirtual(id)
      ? itensVirtuaisDoVeiculo(d).find((i) => i.id === id)
      : d.inventory.items.find((i) => i.id === id)
    : undefined

/**
 * O que ocupa o espaço de equipamento agora: o módulo do veículo, enquanto pilota com ele ativo
 * (as mãos e a armadura da ficha ficam guardadas), ou o item equipado da ficha.
 */
export const equipadoNoEspaco = (d: DadosFu, k: keyof DadosFu['equipment']): string | null => {
  if (k !== 'accessory') {
    const v = espacosDoVeiculo(d)[k]
    if (v !== undefined) return v || null
  }
  return d.equipment[k]
}

/** Os números da arma: os do catálogo, ou os escritos à mão no item livre. Null se não é arma. */
export function numerosDaArma(item: ItemDoInventario): NumerosDaArma | null {
  if (item.kind !== 'weapon') return null
  const c = equipamentoDoCatalogo(item.catalog)
  if (c?.tipo === 'weapon') return c
  const s = item.stats
  return {
    categoria: s.category ?? 'brawling',
    precisao: s.accuracy,
    bonusDePrecisao: s.accuracyBonus,
    dano: s.damage,
    tipoDeDano: s.damageType,
    duasMaos: s.twoHanded,
    distancia: s.ranged,
    marcial: s.martial,
  }
}

/** Os números de armadura, escudo ou acessório. Null nos outros tipos. */
export function numerosDaProtecao(item: ItemDoInventario): NumerosDaProtecao | null {
  if (item.kind !== 'armor' && item.kind !== 'shield' && item.kind !== 'accessory') return null
  const c = equipamentoDoCatalogo(item.catalog)
  if (c && c.tipo !== 'weapon') return c
  const s = item.stats
  return {
    defesaFixa: item.kind === 'armor' ? s.defenseFixed : null,
    defesa: s.defense,
    defesaMagica: s.magicDefense,
    initiative: s.initiative,
    marcial: item.kind !== 'accessory' && s.martial,
  }
}

/** Que Free Benefit libera o item marcial (null se o item não é marcial). */
export function tipoMarcial(item: ItemDoInventario): ItemMarcial | null {
  const arma = numerosDaArma(item)
  if (arma) return arma.marcial ? (arma.distancia ? 'ranged' : 'melee') : null
  const p = numerosDaProtecao(item)
  if (!p?.marcial) return null
  return item.kind === 'shield' ? 'shields' : 'armor'
}

/**
 * O personagem pode equipar o item: não marcial, ou marcial liberado por uma classe (p. 126). Sem a
 * classe, o item marcial pode ficar na mochila, mas não é equipado nem dá os números.
 */
export const podeEquipar = (d: DadosFu, item: ItemDoInventario) => {
  const tipo = tipoMarcial(item)
  return !tipo || podeEquiparMarcial(d, tipo)
}

/** O item equipado no espaço, se ele vale (existe e o personagem pode equipá-lo). */
const equipadoValido = (d: DadosFu, id: string | null) => {
  const item = itemPorId(d, id)
  // Módulo de armadura marcial pode ser ativado sem a classe (p. 161).
  return item && (ehItemVirtual(item.id) || podeEquipar(d, item)) ? item : undefined
}

export const armaduraEquipada = (d: DadosFu) => {
  const item = equipadoValido(d, equipadoNoEspaco(d, 'armor'))
  return item?.kind === 'armor' ? item : undefined
}

export const acessorioEquipado = (d: DadosFu) => {
  const item = equipadoValido(d, d.equipment.accessory)
  return item?.kind === 'accessory' ? item : undefined
}

/** Os escudos equipados (em uma ou nas duas mãos). */
export const escudosEquipados = (d: DadosFu) =>
  [equipadoNoEspaco(d, 'mainHand'), equipadoNoEspaco(d, 'offHand')]
    .filter((id, i, ids) => ids.indexOf(id) === i)
    .map((id) => equipadoValido(d, id))
    .filter((i): i is ItemDoInventario => i?.kind === 'shield')

/** Tem escudo numa das mãos. */
export const escudoEquipado = (d: DadosFu) => escudosEquipados(d).length > 0

/** Tem armadura marcial equipada (desliga o Dodge). */
export const armaduraMarcialEquipada = (d: DadosFu) => {
  const a = armaduraEquipada(d)
  return !!a && !!numerosDaProtecao(a)?.marcial
}

export type Mao = 'mainHand' | 'offHand'

/** Uma arma com que dá para atacar agora: a de uma mão, ou o Unarmed Strike da mão vazia. */
export interface ArmaNaMao {
  mao: Mao
  /** Null no Unarmed Strike. */
  item: ItemDoInventario | null
  nome: string
  numeros: NumerosDaArma
  /** Uma linha nossa sobre o ataque (o ataque livre da Ofensiva Secundária). */
  nota?: string
}

const desarmado = (mao: Mao): ArmaNaMao => ({
  mao,
  item: null,
  nome: ATAQUE_DESARMADO.nome,
  numeros: ATAQUE_DESARMADO,
})

/**
 * As armas das mãos (p. 122 e 129): arma de duas mãos ocupa as duas; mão vazia conta como Unarmed
 * Strike; mão com escudo não ataca. Arma marcial sem a classe não vale (a mão fica vazia).
 */
export function armasNasMaos(d: DadosFu): ArmaNaMao[] {
  const principal = equipadoValido(d, equipadoNoEspaco(d, 'mainHand'))
  const armaPrincipal = principal && numerosDaArma(principal)
  if (principal && armaPrincipal?.duasMaos)
    return [{ mao: 'mainHand', item: principal, nome: principal.name, numeros: armaPrincipal }]
  const lista: ArmaNaMao[] = []
  for (const mao of ['mainHand', 'offHand'] as const) {
    const item = mao === 'mainHand' ? principal : equipadoValido(d, equipadoNoEspaco(d, 'offHand'))
    if (item?.kind === 'shield') continue
    const numeros = item && numerosDaArma(item)
    lista.push(item && numeros ? { mao, item, nome: item.name, numeros } : desarmado(mao))
  }
  return lista
}

/**
 * O ataque livre da Ofensiva Secundária (Veículo Pessoal): o módulo de arma inativo escolhido, enquanto o
 * módulo de suporte está ativo. Null se não vale.
 */
export function ataqueLivreDoVeiculo(d: DadosFu): ArmaNaMao | null {
  if (!estaPilotando(d)) return null
  const oso = modulosAtivosDoTipo(d, 'support').find(({ d: def }) => def.id === 'secondary-offense')
  const alvo = oso && d.vehicle.modules.find((m) => m.id === oso.m.option && !m.active)
  const item = alvo && itemVirtualDoModulo(alvo, slTotal(d, 'personal-vehicle'))
  const numeros = item && numerosDaArma(item)
  if (!item || !numeros) return null
  return {
    mao: 'offHand',
    item,
    nome: item.name,
    numeros,
    nota: 'Ataque livre (Ofensiva Secundária): uma ação.',
  }
}

/**
 * Ataque com duas armas (livro, p. 69): as duas armas das mãos, da mesma categoria, ou de qualquer
 * categoria com Ambidextrous (p. 237). Null se não dá.
 */
export function duasArmasParaAtacar(d: DadosFu): [ArmaNaMao, ArmaNaMao] | null {
  const armas = armasNasMaos(d).filter((a) => a.item)
  if (armas.length !== 2) return null
  const mesma = armas[0].numeros.categoria === armas[1].numeros.categoria
  return mesma || temHeroica(d, 'ambidextrous') > 0 ? [armas[0], armas[1]] : null
}

/** Os dois benefícios escolhidos da Talking Beast (`weapons`, `spell`, `unarmed`); vazio sem ela. */
export const beneficiosDaFera = (d: DadosFu): string[] =>
  d.quirk?.catalog === 'talking-beast' && d.quirk.option ? d.quirk.option.split(',') : []

/** Ambidextrous: duas armas equipadas, sem categoria em comum. */
export const duasArmasDeCategoriasDiferentes = (d: DadosFu) => {
  const armas = armasNasMaos(d).filter((a) => a.item)
  return armas.length === 2 && armas[0].numeros.categoria !== armas[1].numeros.categoria
}

/**
 * A Magic Defense fixa do módulo de armadura marcial do veículo (Cobertura Pesada, Rúnica ou Padrão):
 * vale no lugar do dado de INS (p. 161). Null sem módulo marcial ativo.
 */
export function defesaMagicaFixaDoVeiculo(d: DadosFu): Parcela | null {
  const x = modulosAtivosDoTipo(d, 'armor')[0]
  return x && x.d.tipo === 'armor' && x.d.marcial && x.d.defesaMagicaFixa != null
    ? { valor: x.d.defesaMagicaFixa, origem: x.d.nome }
    : null
}

/** A armadura equipada com Defense fixa (armadura marcial): o valor e o nome. */
export function defesaFixaDaArmadura(d: DadosFu): Parcela | null {
  const a = armaduraEquipada(d)
  const fixa = a && numerosDaProtecao(a)?.defesaFixa
  return a && fixa != null ? { valor: fixa, origem: a.name } : null
}

// ---------------------------------------------------------------- Rare Items (passo 7)

/** Os itens equipados que valem (mãos, armadura, acessório), sem repetir. */
export function itensEquipados(d: DadosFu): ItemDoInventario[] {
  return [
    equipadoNoEspaco(d, 'mainHand'),
    equipadoNoEspaco(d, 'offHand'),
    equipadoNoEspaco(d, 'armor'),
    d.equipment.accessory,
  ]
    .filter((id, i, ids) => id && ids.indexOf(id) === i)
    .map((id) => equipadoValido(d, id))
    .filter((i): i is ItemDoInventario => !!i)
}

interface QualityEquipada {
  item: ItemDoInventario
  q: Quality
  option: string
}

/** As Qualities do catálogo nos itens equipados (a Quality própria é só texto). */
function qualitiesEquipadas(d: DadosFu): QualityEquipada[] {
  return itensEquipados(d).flatMap((item) => {
    const q = qualityDoCatalogo(item.rare?.quality?.catalog)
    return q ? [{ item, q, option: item.rare?.quality?.option ?? '' }] : []
  })
}

/** O número de um efeito da Quality (0 se ela não mexe nele). */
function numeroDoEfeito(q: Quality, chave: string): number {
  const v = q.efeito ? (q.efeito as Record<string, unknown>)[chave] : undefined
  return typeof v === 'number' ? v : 0
}

const origemDaQuality = ({ item, q }: QualityEquipada) => `${item.name || q.nome} (${q.nome})`

/** As parcelas de um efeito das Qualities equipadas. */
function parcelasDasQualities(
  d: DadosFu,
  valor: (x: QualityEquipada) => number | undefined,
): Parcela[] {
  return qualitiesEquipadas(d).flatMap((x) => {
    const v = valor(x)
    return v ? [{ valor: v, origem: origemDaQuality(x) }] : []
  })
}

/** A arma mira a Magic Defense (Quality Magical). */
export const armaMagica = (item: ItemDoInventario | null) =>
  !!item && qualityDoCatalogo(item.rare?.quality?.catalog)?.id === 'magical'

/** O tipo de dano das armas trocado por um acessório (Damage Change); null se nenhum. */
export function tipoDeDanoTrocado(d: DadosFu): TipoDeDano | null {
  for (const x of qualitiesEquipadas(d)) {
    const t = tipoEscolhido(x.q, x.option)
    if (t) return t
  }
  return null
}

/** O tipo de dano que as hoplosferas elementais impõem à arma (null se nenhuma). */
export const tipoDeDanoDaHoplosfera = (d: DadosFu, itemId: string | null | undefined) =>
  d.technospheres.hoplospheres.length ? tipoDaHoplosferaNaArma(d, idsEquipados(d), itemId) : null

/** As afinidades que as hoplosferas dos itens equipados dão (Resistant com uma esfera, Immune com duas). */
export const afinidadesDasHoplosferas = (d: DadosFu) =>
  d.technospheres.hoplospheres.length ? efeitosDasHoplosferas(d, idsEquipados(d)).afinidades : []

/**
 * O atributo tem o dado um tamanho maior por Tecnosfera (hoplosfera Agile, Brave, Strong ou
 * Revealing) ou por terioforma manifestada (Arpatid, Dynamotheria, Tachytheria).
 */
export function dadoMaiorPorTecnologia(d: DadosFu, atributo: Atributo): string | null {
  if (
    d.technospheres.hoplospheres.length &&
    efeitosDasHoplosferas(d, idsEquipados(d)).dadosMaiores.includes(atributo)
  )
    return 'Hoplosfera'
  for (const id of d.mutant.active) {
    const t = terioformaDoCatalogo(id)
    if (t?.dadoMaior === atributo) return t.nome
  }
  return null
}

/** Placophora manifestada: a Defense vale 13 + metade do SL de Theriomorphosis (null sem ela). */
export function defesaDaPlacophora(d: DadosFu): Parcela | null {
  if (!d.mutant.active.includes('placophora')) return null
  return { valor: 13 + Math.floor(slTotal(d, 'theriomorphosis') / 2), origem: 'Placófora' }
}

/** As Qualities do catálogo nos itens equipados, com a escolha (passo 9: afinidades e imunidades). */
export const qualitiesDosEquipados = (d: DadosFu) =>
  qualitiesEquipadas(d).map((x) => ({ ...x, origem: origemDaQuality(x) }))

// ---------------------------------------------------------------- imunidade a status (passo 9)

/**
 * De onde vem a imunidade a cada status: Antistatus e Perfect Health nos itens equipados, o Arcano
 * fundido e o que está escrito na ficha (p. 94: imune a um status que já tem, recupera na hora).
 */
export function origensDaImunidade(d: DadosFu): Record<Status, string[]> {
  const r = Object.fromEntries(STATUS.map((s) => [s, [] as string[]])) as Record<Status, string[]>
  for (const x of qualitiesEquipadas(d)) {
    if (x.q.id === 'perfect-health') for (const s of STATUS) r[s].push(origemDaQuality(x))
    if (x.q.id === 'antistatus')
      for (const s of valoresEscolhidos(x.q, x.option)) r[s as Status]?.push(origemDaQuality(x))
  }
  const arcano = efeitoDoArcano(d)
  for (const s of arcano.imuneA ?? []) r[s].push(arcano.nome ?? 'Arcano')
  const peculiaridade = d.quirk && efeitoDaPeculiaridade(d.quirk.catalog, d.quirk.option)
  for (const s of peculiaridade?.imunidades ?? [])
    if (r[s]) r[s].push(d.quirk?.name || 'Peculiaridade')
  const jardim = efeitoPassivoDoJardim(d)
  for (const s of jardim?.imune ?? []) r[s]?.push(jardim?.origem ?? 'Jardim')
  if (d.technospheres.hoplospheres.length)
    for (const x of efeitosDasHoplosferas(d, idsEquipados(d)).imunidades)
      r[x.status]?.push(`Hoplosfera ${x.origem}`)
  if (d.kind === 'npc')
    for (const s of imunidadesDaEspecie(d.npc.species))
      r[s].push(`espécie: ${NOME_DA_ESPECIE[d.npc.species]}`)
  for (const s of STATUS) if (d.statusImmunities[s]) r[s].push('escrita na ficha')
  return r
}

/** Imune a este status agora. */
export const imuneAoStatus = (d: DadosFu, s: Status) => origensDaImunidade(d)[s].length > 0

// ---------------------------------------------------------------- HP, MP, IP, defesas

/** As parcelas de cada número: Free Benefits, Skills e Heroic Skills. */
export function parcelasDaFicha(d: DadosFu): Record<AlvoDoBonus, Parcela[]> {
  const p: Record<AlvoDoBonus, Parcela[]> = {
    hp: [],
    mp: [],
    ip: [],
    defense: [],
    magicDefense: [],
    initiative: [],
  }
  // Free Benefits: uma vez por classe que o personagem tem (somam entre classes).
  for (const c of d.classes) {
    const classe = classeDoCatalogo(c.catalog)
    if (!classe) continue
    const { hp, mp, ip, hpOuMp } = classe.beneficios
    if (hp) p.hp.push({ valor: hp, origem: classe.nome })
    if (mp) p.mp.push({ valor: mp, origem: classe.nome })
    if (ip) p.ip.push({ valor: ip, origem: classe.nome })
    // Dancer: +5 em HP ou em MP, à escolha (o padrão é HP).
    if (hpOuMp) p[c.choice === 'mp' ? 'mp' : 'hp'].push({ valor: hpOuMp, origem: classe.nome })
  }
  const skill = (id: string, alvo: AlvoDoBonus, porSl: number) => {
    const sl = slTotal(d, id)
    if (sl) p[alvo].push({ valor: sl * porSl, origem: nomeDaSkill(d, id) })
  }
  skill('fortress', 'hp', 3)
  skill('focused', 'mp', 3)
  if (!escudoEquipado(d) && !armaduraMarcialEquipada(d)) skill('dodge', 'defense', 1)

  const dobro = d.level >= NIVEL_DO_BONUS_DOBRADO
  const heroica = (id: string, alvo: AlvoDoBonus, valor: number) => {
    if (temHeroica(d, id)) p[alvo].push({ valor, origem: nomeDaHeroica(id) })
  }
  heroica('extra-hp', 'hp', dobro ? 20 : 10)
  heroica('extra-mp', 'mp', dobro ? 20 : 10)
  heroica('extra-ip', 'ip', 4)
  if (duasArmasDeCategoriasDiferentes(d)) heroica('ambidextrous', 'defense', 2)

  // Equipamento: armadura (bônus no dado de DEX, quando a Defense não é fixa), escudos e acessório.
  const protecoes = [armaduraEquipada(d), ...escudosEquipados(d), acessorioEquipado(d)]
  for (const item of protecoes) {
    const n = item && numerosDaProtecao(item)
    if (!item || !n) continue
    if (n.defesaFixa == null && n.defesa) p.defense.push({ valor: n.defesa, origem: item.name })
    if (n.defesaMagica) p.magicDefense.push({ valor: n.defesaMagica, origem: item.name })
    if (n.initiative) p.initiative.push({ valor: n.initiative, origem: item.name })
  }
  // Armas personalizadas equipadas (Atlas): Defense Boost e Magic Defense Boost.
  for (const item of itensEquipados(d)) {
    if (item.kind !== 'weapon' || !item.custom) continue
    if (item.stats.defense) p.defense.push({ valor: item.stats.defense, origem: item.name })
    if (item.stats.magicDefense)
      p.magicDefense.push({ valor: item.stats.magicDefense, origem: item.name })
  }
  // Veículo Pessoal (Atlas Techno Fantasy): Aerowitzer dá +2 na Defense enquanto pilota.
  for (const x of defesaExtraDosModulos(d)) p.defense.push(x)
  // Qualities dos Rare Items equipados (Bulwark, Amulet, Omnishield, Initiative Up).
  for (const alvo of ['defense', 'magicDefense', 'initiative'] as const)
    p[alvo].push(...parcelasDasQualities(d, (x) => numeroDoEfeito(x.q, alvo)))
  // Peculiaridades do Atlas Natural Fantasy: Survivor (+5 PV e PM, ou +2 PI) e Talking Beast (+2 sem armadura).
  if (d.quirk?.catalog === 'survivor') {
    const nome = d.quirk.name || 'Sobrevivente'
    p.hp.push({ valor: 5, origem: nome })
    p.mp.push({ valor: 5, origem: nome })
    if (d.quirk.option === 'ip') p.ip.push({ valor: 2, origem: nome })
  }
  if (d.quirk?.catalog === 'talking-beast' && !armaduraEquipada(d)) {
    p.defense.push({ valor: 2, origem: d.quirk.name || 'Fera Falante' })
    p.magicDefense.push({ valor: 2, origem: d.quirk.name || 'Fera Falante' })
  }
  // Itens raros do livro com PV ou PM máximos no efeito próprio (a Quality encomendada substitui o efeito).
  for (const item of itensEquipados(d)) {
    if (!item.rare || item.rare.quality?.catalog) continue
    if (item.rare.example === 'onion-ring' && d.classes.length) {
      // Anel de Cebolas (p. 287): +2 PV e PM por classe diferente.
      const valor = 2 * new Set(d.classes.map((c) => c.catalog ?? c.id)).size
      p.hp.push({ valor, origem: item.name })
      p.mp.push({ valor, origem: item.name })
    }
    // Oricalco (Atlas High Fantasy, p. 80): +10 PV.
    if (item.rare.example === 'orichalcum') p.hp.push({ valor: 10, origem: item.name })
  }
  // Mudanças permanentes escritas na ficha (o NPC tem os ajustes dele).
  if (d.kind !== 'npc') {
    if (d.maxAdjust.hp) p.hp.push({ valor: d.maxAdjust.hp, origem: 'Ajuste permanente' })
    if (d.maxAdjust.mp) p.mp.push({ valor: d.maxAdjust.mp, origem: 'Ajuste permanente' })
  }
  // Tecnosferas (Atlas Techno Fantasy): +5 HP e MP do perfil (p. 134 e 138) e as hoplosferas dos itens.
  if (d.technospheres.profile === 'full' || d.technospheres.profile === 'mnemo') {
    p.hp.push({ valor: 5, origem: 'Tecnosferas' })
    p.mp.push({ valor: 5, origem: 'Tecnosferas' })
  }
  if (d.technospheres.hoplospheres.length) {
    const h = efeitosDasHoplosferas(d, idsEquipados(d))
    p.defense.push(...h.defense)
    p.magicDefense.push(...h.magicDefense)
    p.initiative.push(...h.initiative)
  }
  // Arcano invocado (passo 8): Roda +1 Defense, Portão +1 Magic Defense.
  const arcano = efeitoDoArcano(d)
  if (arcano.defense) p.defense.push({ valor: arcano.defense, origem: arcano.nome ?? 'Arcano' })
  if (arcano.magicDefense)
    p.magicDefense.push({ valor: arcano.magicDefense, origem: arcano.nome ?? 'Arcano' })
  return p
}

/** O bônus somado de cada número (o que `regras.ts` usa). */
export function bonusDaFicha(d: DadosFu): Bonus {
  const p = parcelasDaFicha(d)
  return {
    hp: soma(p.hp),
    mp: soma(p.mp),
    ip: soma(p.ip),
    defense: soma(p.defense),
    magicDefense: soma(p.magicDefense),
    initiative: soma(p.initiative),
  }
}

// ---------------------------------------------------------------- Checks, ataques e feitiços

/** Quantos status o personagem sofre agora. */
const statusAtivos = (d: DadosFu) =>
  STATUS.filter((s) => d.statuses[s] && !imuneAoStatus(d, s)).length

/** O que soma em todo Check (Adversity, com algum status). */
export function parcelasDosChecks(d: DadosFu): Parcela[] {
  return temHeroica(d, 'adversity') && statusAtivos(d)
    ? [{ valor: 1, origem: nomeDaHeroica('adversity') }]
    : []
}

export const bonusDosChecks = (d: DadosFu) => soma(parcelasDosChecks(d))

/** Dano que vale para qualquer meio (ataques, feitiços, itens): Adrenaline e Adversity. */
function danoDeQualquerMeio(d: DadosFu, crisis: boolean): Parcela[] {
  const p: Parcela[] = []
  const adrenaline = slTotal(d, 'adrenaline')
  if (crisis && adrenaline) p.push({ valor: adrenaline * 2, origem: nomeDaSkill(d, 'adrenaline') })
  const status = statusAtivos(d)
  if (temHeroica(d, 'adversity') && status)
    p.push({ valor: status * 2, origem: nomeDaHeroica('adversity') })
  return p
}

export interface BonusDoAtaque {
  accuracy: Parcela[]
  dano: Parcela[]
}

/**
 * O que soma num ataque com arma (passo 6 mostra na ficha): Melee/Ranged Weapon Mastery no Accuracy
 * Check; Powerful Strike/Shot, Adrenaline (em Crisis) e Adversity no dano.
 */
export function bonusDoAtaque(
  d: DadosFu,
  {
    distancia,
    crisis,
    desarmado = false,
    item = null,
  }: { distancia: boolean; crisis: boolean; desarmado?: boolean; item?: string | null },
): BonusDoAtaque {
  const accuracy: Parcela[] = [...parcelasDosChecks(d)]
  // Hoplosferas da arma (Sharp: +1 no Accuracy Check).
  if (item && d.technospheres.hoplospheres.length)
    accuracy.push(...efeitosDasHoplosferas(d, [item]).accuracy)
  const mastery = distancia ? 'ranged-weapon-mastery' : 'melee-weapon-mastery'
  const sl = slTotal(d, mastery)
  if (sl) accuracy.push({ valor: sl, origem: nomeDaSkill(d, mastery) })
  accuracy.push(...parcelasDasQualities(d, (x) => numeroDoEfeito(x.q, 'accuracy')))
  // Veículo Pessoal: o módulo Mira Avançada dá +2 nos Accuracy Checks.
  if (temSuporteAtivo(d, 'advanced-aim'))
    accuracy.push({ valor: BONUS_DA_MIRA, origem: 'Mira Avançada' })
  const dano = danoDeQualquerMeio(d, crisis)
  // Acromorphosis (Mutant): ataques desarmados ganham SL no Accuracy Check e 6 + SL × 2 de dano.
  const acro = desarmado ? slTotal(d, 'acromorphosis') : 0
  if (acro) {
    accuracy.push({ valor: acro, origem: nomeDaSkill(d, 'acromorphosis') })
    dano.push({ valor: 6 + acro * 2, origem: nomeDaSkill(d, 'acromorphosis') })
  }
  // Talking Beast (Atlas Natural Fantasy, p. 124): +6 de dano desarmado (+10 no nível 30).
  if (desarmado && beneficiosDaFera(d).includes('unarmed'))
    dano.push({ valor: d.level >= 30 ? 10 : 6, origem: d.quirk?.name || 'Fera Falante' })
  const alcance = distancia ? 'ranged' : 'melee'
  dano.push(
    ...parcelasDasQualities(d, (x) =>
      valoresEscolhidos(x.q, x.option)[0] === alcance ? numeroDoEfeito(x.q, 'dano') : 0,
    ),
  )
  const arcano = efeitoDoArcano(d)
  if (arcano.danoDosAtaques)
    dano.push({ valor: arcano.danoDosAtaques, origem: arcano.nome ?? 'Arcano' })
  const powerful = distancia ? 'powerful-shot' : 'powerful-strike'
  if (temHeroica(d, powerful))
    dano.push({
      valor: d.level >= NIVEL_DO_BONUS_DOBRADO ? 10 : 5,
      origem: nomeDaHeroica(powerful),
    })
  return { accuracy, dano }
}

/**
 * O que soma num feitiço ofensivo (passo 8 mostra na ficha): Magic Artillery no Magic Check (com
 * arma Arcane); Powerful Spell, Adrenaline (em Crisis) e Adversity no dano.
 */
export function bonusDoFeitico(
  d: DadosFu,
  { armaArcane, crisis }: { armaArcane: boolean; crisis: boolean },
): BonusDoAtaque {
  const accuracy: Parcela[] = [...parcelasDosChecks(d)]
  const sl = slTotal(d, 'magic-artillery')
  if (armaArcane && sl) accuracy.push({ valor: sl * 2, origem: nomeDaSkill(d, 'magic-artillery') })
  accuracy.push(...parcelasDasQualities(d, (x) => numeroDoEfeito(x.q, 'magic')))
  // Veículo Pessoal: o módulo Mira Avançada dá +2 nos Magic Checks de feitiços ofensivos.
  if (temSuporteAtivo(d, 'advanced-aim'))
    accuracy.push({ valor: BONUS_DA_MIRA, origem: 'Mira Avançada' })
  const dano = danoDeQualquerMeio(d, crisis)
  dano.push(...parcelasDasQualities(d, (x) => numeroDoEfeito(x.q, 'danoDosFeiticos')))
  if (temHeroica(d, 'powerful-spell'))
    dano.push({
      valor: d.level >= NIVEL_DO_BONUS_DOBRADO ? 10 : 5,
      origem: nomeDaHeroica('powerful-spell'),
    })
  return { accuracy, dano }
}

// ---------------------------------------------------------------- o que as classes liberam

/** Os tipos de item marcial que as classes do personagem liberam (para o equipamento, passo 6). */
export function marciaisLiberados(d: DadosFu): Set<ItemMarcial> {
  const s = new Set<ItemMarcial>()
  for (const c of d.classes)
    for (const m of classeDoCatalogo(c.catalog)?.beneficios.martial ?? []) s.add(m)
  // Survivor, opção "martial": armas corpo a corpo e à distância, armaduras e escudos marciais.
  if (d.quirk?.catalog === 'survivor' && d.quirk.option === 'martial')
    for (const m of ['melee', 'ranged', 'armor', 'shields'] as const) s.add(m)
  // Tecnosferas (modos Completo e Só hoplosferas): armas marciais corpo a corpo e à distância (p. 134).
  if (d.technospheres.profile === 'full' || d.technospheres.profile === 'hoplo') {
    s.add('melee')
    s.add('ranged')
  }
  return s
}

/** Pode equipar este tipo de item marcial. */
export const podeEquiparMarcial = (d: DadosFu, tipo: ItemMarcial) => marciaisLiberados(d).has(tipo)

/** Faz Rituals de Ritualism (Free Benefit de alguma classe). */
export const fazRituals = (d: DadosFu) =>
  d.classes.some((c) => classeDoCatalogo(c.catalog)?.beneficios.rituals) ||
  // Mirage (Symbolist) e Siren's Song (Chanter) dão Rituals de Ritualism como Skill.
  slTotal(d, 'mirage') > 0 ||
  slTotal(d, 'sirens-song') > 0

/** Começa Projects (Tinkerer). */
export const fazProjects = (d: DadosFu) =>
  d.classes.some((c) => classeDoCatalogo(c.catalog)?.beneficios.projects)

// ---------------------------------------------------------------- lembretes

export interface Lembrete {
  nome: string
  nota: string
}

/** As Skills e Heroic Skills do personagem com efeito num estado (ex.: em Crisis), com a nota. */
export function lembretesDe(d: DadosFu, quando: Quando): Lembrete[] {
  const lista: Lembrete[] = []
  for (const c of d.classes) {
    const classe = classeDoCatalogo(c.catalog)
    if (!classe) continue
    for (const s of c.skills) {
      const e = efeitoDaSkill(s.catalog)
      const nome = classe.skills.find((x) => x.id === s.catalog)?.nome
      if (nome && e.quando === quando && e.nota) lista.push({ nome, nota: e.nota })
    }
  }
  for (const h of d.heroicSkills) {
    const e = efeitoDaHeroica(h.catalog)
    if (h.catalog && e.quando === quando && e.nota)
      lista.push({ nome: nomeDaHeroica(h.catalog), nota: e.nota })
  }
  return lista
}
