import type { TipoDeDano } from '@/lib/api/rolagens'
import { CLASSES, classeDoCatalogo } from '../classes'
import type { Atributo, DadosFu, EspacoDeTecnosfera, PerfilDeTecnosferas, Status } from '../dados'
import { hoplosferaDoCatalogo, type Hoplosfera } from './hoplosferas'

/**
 * As Tecnosferas do Atlas Techno Fantasy (p. 130–145): regras da mesa (modo), espaços dos itens,
 * mnemosferas (poderes de classe que mudam de dono com o equipamento) e hoplosferas (efeitos do item).
 * Funções puras. Não importam o motor (o motor é que as chama, com os ids dos itens equipados).
 */

// ---------------------------------------------------------------- o modo da mesa

/** Como a mesa usa as Tecnosferas (Regras da mesa). `off` = desligado. */
export const MODOS_DE_TECNOSFERAS = ['off', 'full', 'integrated', 'mnemo', 'hoplo'] as const
export type ModoDeTecnosferas = (typeof MODOS_DE_TECNOSFERAS)[number]

export const ROTULO_DO_MODO: Record<ModoDeTecnosferas, string> = {
  off: 'Desligado',
  full: 'Completo',
  integrated: 'Integradas',
  mnemo: 'Só mnemosferas',
  hoplo: 'Só hoplosferas',
}

export const DICA_DO_MODO: Record<ModoDeTecnosferas, string> = {
  off: 'A mesa não usa Tecnosferas.',
  full: 'Todas as regras (p. 133–137): três classes inatas, mnemosferas e hoplosferas encaixadas em armas e armaduras, equipamento restrito a armas personalizadas, armaduras e acessórios.',
  integrated:
    'Como o Completo, mas o personagem integra até 1 + (nível ÷ 15) mnemosferas ao corpo (ficam sempre ativas); não usa espaço δ e as hoplosferas só valem nos itens equipados (p. 138).',
  mnemo:
    'Só mnemosferas (p. 138): o personagem mantém até 1 + (nível ÷ 15) mnemosferas ativas, sem hoplosferas; o equipamento segue as regras normais.',
  hoplo:
    'Só hoplosferas (p. 138): equipamento com espaços e hoplosferas, sem mnemosferas e sem espaço δ; o avanço de classe segue as regras normais.',
}

/** As chaves em `optionalRules` (no máximo uma delas; nenhuma = desligado). */
export const CHAVE_DO_MODO: Record<Exclude<ModoDeTecnosferas, 'off'>, string> = {
  full: 'fu.technospheres.full',
  integrated: 'fu.technospheres.integrated',
  mnemo: 'fu.technospheres.mnemospheres',
  hoplo: 'fu.technospheres.hoplospheres',
}

/** A chave (com ":id" da classe) que libera uma classe a mais nas mnemosferas. */
export const PREFIXO_DA_CLASSE_EXTRA = 'fu.technospheres.extraClass:'

const TODAS_AS_CHAVES = [...Object.values(CHAVE_DO_MODO)]

/** O modo que as regras da mesa ligam. */
export function modoDaMesa(regras: readonly string[]): ModoDeTecnosferas {
  for (const [modo, chave] of Object.entries(CHAVE_DO_MODO))
    if (regras.includes(chave)) return modo as ModoDeTecnosferas
  return 'off'
}

/** As regras da mesa com o modo trocado (as outras regras ficam como estão). */
export function comModoDeTecnosferas(regras: readonly string[], modo: ModoDeTecnosferas): string[] {
  const semModo = regras.filter((r) => !TODAS_AS_CHAVES.includes(r))
  return modo === 'off' ? semModo : [...semModo, CHAVE_DO_MODO[modo]]
}

/** A classe extra liberada pelo mestre nas mnemosferas (id da classe) ou null. */
export function classeExtraDaMesa(regras: readonly string[]): string | null {
  const r = regras.find((x) => x.startsWith(PREFIXO_DA_CLASSE_EXTRA))
  return r ? r.slice(PREFIXO_DA_CLASSE_EXTRA.length) || null : null
}

/** As regras da mesa com a classe extra trocada (null = nenhuma). */
export function comClasseExtra(regras: readonly string[], classe: string | null): string[] {
  const semExtra = regras.filter((r) => !r.startsWith(PREFIXO_DA_CLASSE_EXTRA))
  return classe ? [...semExtra, `${PREFIXO_DA_CLASSE_EXTRA}${classe}`] : semExtra
}

/** O perfil de benefícios da criação que o modo dá à ficha (p. 134 e 138). */
export const perfilDoModo = (modo: ModoDeTecnosferas): PerfilDeTecnosferas =>
  modo === 'full' || modo === 'integrated'
    ? 'full'
    : modo === 'mnemo'
      ? 'mnemo'
      : modo === 'hoplo'
        ? 'hoplo'
        : 'none'

export const temMnemosferas = (m: ModoDeTecnosferas) =>
  m === 'full' || m === 'integrated' || m === 'mnemo'
export const temHoplosferas = (m: ModoDeTecnosferas) =>
  m === 'full' || m === 'integrated' || m === 'hoplo'
/** O equipamento fica restrito a armas personalizadas, armaduras e acessórios (p. 133). */
export const restringeEquipamento = (m: ModoDeTecnosferas) => temHoplosferas(m)
/** As mnemosferas ativas ficam integradas ao personagem (sem item). */
export const mnemosferasIntegradas = (m: ModoDeTecnosferas) => m === 'integrated' || m === 'mnemo'
/** O personagem tem as três classes inatas e investe níveis em mnemosferas (p. 134). */
export const usaClassesInatas = (m: ModoDeTecnosferas) => temMnemosferas(m)

/** Quantas mnemosferas integradas: 1 + (nível ÷ 15), para baixo. */
export const limiteDeIntegradas = (nivel: number) => 1 + Math.floor(nivel / 15)

// ---------------------------------------------------------------- espaços dos itens

export interface Espaco {
  rotulo: string
  /** Quantos espaços de tecnosfera. */
  espacos: number
  /** Quantas mnemosferas cabem no máximo. */
  maxMnemo: number
  /** O custo a mais em zenit. */
  custo: number
  soArma?: boolean
}

export const ESPACOS: Record<EspacoDeTecnosfera, Espaco> = {
  alpha: { rotulo: 'Espaço α', espacos: 1, maxMnemo: 1, custo: 0 },
  beta: { rotulo: 'Espaço β', espacos: 2, maxMnemo: 1, custo: 600 },
  gamma: { rotulo: 'Espaço γ', espacos: 3, maxMnemo: 2, custo: 1500 },
  delta: { rotulo: 'Espaço δ', espacos: 4, maxMnemo: 2, custo: 1800, soArma: true },
}

// ---------------------------------------------------------------- mnemosferas

/** As classes que o livro recomenda para mnemosferas (p. 136); Arcanist fica de fora de propósito. */
export const CLASSES_RECOMENDADAS = [
  'sharpshooter',
  'commander',
  'dancer',
  'elementalist',
  'entropist',
  'loremaster',
  'esper',
  'spiritist',
  'fury',
  'guardian',
  'rogue',
  'weaponmaster',
  'orator',
  'chimerist',
  'chanter',
]

/** Skills que dariam Rituals ou Projects: mnemosferas não os dão (p. 136). */
const SEM_MNEMOSFERA = new Set([
  'ritual-arcanism',
  'ritual-chimerism',
  'ritual-elementalism',
  'ritual-entropism',
  'ritual-spiritism',
  'navigator',
  'sirens-song',
  'mirage',
  'visionary',
])

/** A Skill pode entrar numa mnemosfera. */
export const skillDaMnemosfera = (id: string) => !SEM_MNEMOSFERA.has(id)

/** A classe pode ter mnemosfera nesta mesa: a lista recomendada ou a que o mestre liberou. */
export const classeDeMnemosferaLiberada = (id: string, extra: string | null) =>
  CLASSES_RECOMENDADAS.includes(id) || id === extra

export type MnemosferaDaFicha = DadosFu['technospheres']['mnemospheres'][number]

/** O nível da mnemosfera: a soma dos níveis dos poderes (no máximo 5). */
export const nivelDaMnemosfera = (m: MnemosferaDaFicha) => m.skills.reduce((s, x) => s + x.level, 0)

/** Uma mnemosfera dominada (nível 5) ganha uma Heroic Skill. */
export const NIVEL_DA_MNEMOSFERA_DOMINADA = 5

/** O valor aproximado de venda: 500 + 300 por nível (p. 137). */
export const valorDaMnemosfera = (m: MnemosferaDaFicha) => 500 + 300 * nivelDaMnemosfera(m)

/** Os ids das tecnosferas encaixadas nos itens equipados. */
function encaixadas(d: DadosFu, idsEquipados: string[]): string[] {
  return idsEquipados.flatMap((id) => d.technospheres.slots[id]?.spheres ?? [])
}

/** As mnemosferas valendo agora: as dos itens equipados e as integradas ao personagem. */
export function mnemosferasAtivas(d: DadosFu, idsEquipados: string[]): MnemosferaDaFicha[] {
  const ids = new Set([...encaixadas(d, idsEquipados), ...d.technospheres.integrated])
  return d.technospheres.mnemospheres.filter((m) => ids.has(m.id))
}

/** O SL que as mnemosferas ativas somam numa Skill. */
export const slDasMnemosferas = (d: DadosFu, idsEquipados: string[], skill: string) =>
  d.technospheres.mnemospheres.length === 0
    ? 0
    : mnemosferasAtivas(d, idsEquipados).reduce(
        (s, m) => s + (m.skills.find((x) => x.catalog === skill)?.level ?? 0),
        0,
      )

/** As Heroic Skills das mnemosferas ativas. */
export const heroicasDasMnemosferas = (d: DadosFu, idsEquipados: string[]): string[] =>
  d.technospheres.mnemospheres.length === 0
    ? []
    : mnemosferasAtivas(d, idsEquipados).flatMap((m) => (m.heroic ? [m.heroic] : []))

/** O nome da classe da mnemosfera, para a tela. */
export const nomeDaClasseDaMnemosfera = (m: MnemosferaDaFicha) =>
  classeDoCatalogo(m.classCatalog)?.nome ?? 'Classe livre'

// ---------------------------------------------------------------- hoplosferas

export interface HoplosferaNoItem {
  /** O id do item (arma ou armadura) onde está encaixada. */
  item: string
  esfera: Hoplosfera
  /** Quantas iguais há no mesmo item (coagulação). */
  copias: number
}

/** As hoplosferas nos itens equipados, com a contagem de iguais por item. */
export function hoplosferasAtivas(d: DadosFu, idsEquipados: string[]): HoplosferaNoItem[] {
  if (d.technospheres.hoplospheres.length === 0) return []
  const catalogo = new Map(d.technospheres.hoplospheres.map((h) => [h.id, h.catalog]))
  const lista: HoplosferaNoItem[] = []
  for (const item of idsEquipados) {
    const cont = new Map<string, number>()
    for (const sid of d.technospheres.slots[item]?.spheres ?? []) {
      const c = catalogo.get(sid)
      if (c) cont.set(c, (cont.get(c) ?? 0) + 1)
    }
    for (const [c, copias] of cont) {
      const esfera = hoplosferaDoCatalogo(c)
      if (esfera) lista.push({ item, esfera, copias })
    }
  }
  return lista
}

export interface Parcela {
  valor: number
  origem: string
}

export interface EfeitosDasHoplosferas {
  dadosMaiores: Atributo[]
  defense: Parcela[]
  magicDefense: Parcela[]
  initiative: Parcela[]
  accuracy: Parcela[]
  imunidades: { status: Status; origem: string }[]
  afinidades: { tipo: TipoDeDano; afinidade: 'resistant' | 'immune'; origem: string }[]
}

/** O que as hoplosferas dos itens equipados somam nos números. */
export function efeitosDasHoplosferas(d: DadosFu, idsEquipados: string[]): EfeitosDasHoplosferas {
  const r: EfeitosDasHoplosferas = {
    dadosMaiores: [],
    defense: [],
    magicDefense: [],
    initiative: [],
    accuracy: [],
    imunidades: [],
    afinidades: [],
  }
  for (const { esfera, copias } of hoplosferasAtivas(d, idsEquipados)) {
    const e = esfera.efeito
    if (!e) continue
    const origem = `${esfera.nome}${copias > 1 ? ` ×${copias}` : ''}`
    if (e.dadoMaior) r.dadosMaiores.push(e.dadoMaior)
    if (e.imuneA) r.imunidades.push({ status: e.imuneA, origem })
    if (e.tipo)
      r.afinidades.push({ tipo: e.tipo, afinidade: copias >= 2 ? 'immune' : 'resistant', origem })
    if (e.sempre?.accuracy) r.accuracy.push({ valor: e.sempre.accuracy * copias, origem })
    // Coagulação: o bônus vale por esfera quando há duas ou mais iguais no item.
    if (copias >= 2 && e.coag2) {
      if (e.coag2.defense) r.defense.push({ valor: e.coag2.defense * copias, origem })
      if (e.coag2.magicDefense)
        r.magicDefense.push({ valor: e.coag2.magicDefense * copias, origem })
      if (e.coag2.initiative) r.initiative.push({ valor: e.coag2.initiative * copias, origem })
    }
  }
  return r
}

/** O tipo de dano que as hoplosferas elementais impõem à arma (null se não há). */
export function tipoDaHoplosferaNaArma(
  d: DadosFu,
  idsEquipados: string[],
  itemId: string | null | undefined,
): TipoDeDano | null {
  if (!itemId || !idsEquipados.includes(itemId)) return null
  const h = hoplosferasAtivas(d, [itemId]).find((x) => x.esfera.efeito?.tipo)
  return h?.esfera.efeito?.tipo ?? null
}

// ---------------------------------------------------------------- avisos

/** O que está errado nas Tecnosferas desta ficha (para mostrar; nada é apagado). */
export function avisosDasTecnosferas(
  d: DadosFu,
  itens: { id: string; nome: string; arma: boolean; armadura: boolean }[],
  idsEquipados: string[],
  modo: ModoDeTecnosferas,
): string[] {
  const avisos: string[] = []
  const t = d.technospheres
  for (const it of itens) {
    const slot = t.slots[it.id]
    if (!slot || slot.spheres.length === 0) continue
    const esp = ESPACOS[slot.space]
    const mnemo = slot.spheres.filter((s) => t.mnemospheres.some((m) => m.id === s))
    const hoplo = slot.spheres.filter((s) => t.hoplospheres.some((h) => h.id === s))
    const ocupados =
      mnemo.length + hoplo.reduce((s, id) => s + (hoplosferaPorId(d, id)?.espacos ?? 1), 0)
    if (ocupados > esp.espacos)
      avisos.push(`${it.nome}: ${ocupados} espaços usados, mas o ${esp.rotulo} tem ${esp.espacos}.`)
    if (mnemo.length > esp.maxMnemo)
      avisos.push(`${it.nome}: o ${esp.rotulo} aceita no máximo ${esp.maxMnemo} mnemosfera(s).`)
    if (esp.soArma && !it.arma) avisos.push(`${it.nome}: o espaço δ é só para armas.`)
    const tipos = new Set(
      hoplo.map((id) => hoplosferaPorId(d, id)?.efeito?.tipo).filter((x): x is TipoDeDano => !!x),
    )
    if (it.arma && tipos.size > 1)
      avisos.push(`${it.nome}: a arma não pode ter hoplosferas de tipos de dano diferentes.`)
    if (it.armadura && hoplo.some((id) => hoplosferaPorId(d, id)?.soArma))
      avisos.push(`${it.nome}: há hoplosfera que só vale em armas.`)
    if (mnemo.length > 1) {
      const vistos = new Set<string>()
      for (const id of mnemo) {
        const m = t.mnemospheres.find((x) => x.id === id)
        for (const s of m?.skills ?? []) {
          if (vistos.has(s.catalog))
            avisos.push(`${it.nome}: duas mnemosferas dividem o poder ${nomeDoPoder(s.catalog)}.`)
          vistos.add(s.catalog)
        }
      }
    }
  }
  // Poder repetido com uma classe inata ou entre mnemosferas de itens diferentes.
  const inatos = new Set(d.classes.flatMap((c) => c.skills.map((s) => s.catalog)))
  const ativas = mnemosferasAtivas(d, idsEquipados)
  const contado = new Map<string, number>()
  for (const m of ativas)
    for (const s of m.skills) {
      contado.set(s.catalog, (contado.get(s.catalog) ?? 0) + 1)
      if (inatos.has(s.catalog))
        avisos.push(
          `A mnemosfera ${m.name || 'sem nome'} repete o poder ${nomeDoPoder(s.catalog)} de uma classe inata.`,
        )
    }
  for (const [skill, n] of contado)
    if (n > 1 && !avisos.some((a) => a.includes('dividem')))
      avisos.push(`Duas mnemosferas ativas têm o poder ${nomeDoPoder(skill)}.`)
  if (modo === 'integrated' || modo === 'mnemo') {
    const limite = limiteDeIntegradas(d.level)
    if (t.integrated.length > limite)
      avisos.push(`${t.integrated.length} mnemosferas integradas, mas o limite é ${limite}.`)
  }
  return avisos
}

function hoplosferaPorId(d: DadosFu, id: string) {
  const h = d.technospheres.hoplospheres.find((x) => x.id === id)
  return h ? hoplosferaDoCatalogo(h.catalog) : undefined
}

function nomeDoPoder(id: string): string {
  return CLASSES.flatMap((c) => c.skills).find((s) => s.id === id)?.nome ?? id
}

/**
 * Quantas mnemosferas o personagem novo recebe (Atlas Techno Fantasy, p. 134 e 140): uma de 1° nível, mais uma de
 * nível 0 a cada 10 níveis além do 5.
 */
export const mnemosferasIniciais = (nivel: number) => 1 + Math.floor(Math.max(0, nivel - 5) / 10)

/** A soma dos níveis de todas as mnemosferas da ficha. */
export const niveisNasMnemosferas = (d: DadosFu) =>
  d.technospheres.mnemospheres.reduce((s, m) => s + nivelDaMnemosfera(m), 0)
