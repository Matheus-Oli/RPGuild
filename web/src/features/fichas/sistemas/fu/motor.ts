import { classeDoCatalogo, type ItemMarcial } from './classes'
import type { DadosFu } from './dados'
import { efeitoDaHeroica, efeitoDaSkill, type Quando } from './efeitos'
import { heroicaDoCatalogo } from './heroicas'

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
  )

/** Nome da Skill de classe pelo id (o primeiro do catálogo que bate). */
function nomeDaSkill(d: DadosFu, skill: string) {
  for (const c of d.classes) {
    const s = classeDoCatalogo(c.catalog)?.skills.find((x) => x.id === skill)
    if (s) return s.nome
  }
  return skill
}

/** Quantas vezes o personagem tem a Heroic Skill. */
export const temHeroica = (d: DadosFu, id: string) =>
  d.heroicSkills.filter((h) => h.catalog === id).length

const nomeDaHeroica = (id: string) => heroicaDoCatalogo(id)?.nome ?? id

// ---------------------------------------------------------------- equipamento (passo 6)

const itemEquipado = (d: DadosFu, id: string | null) =>
  id ? d.inventory.items.find((i) => i.id === id) : undefined

/** Tem escudo numa das mãos. */
export const escudoEquipado = (d: DadosFu) =>
  [d.equipment.mainHand, d.equipment.offHand].some((id) => itemEquipado(d, id)?.kind === 'shield')

/**
 * Tem armadura marcial equipada. Até o passo 6 (catálogo de armaduras) não há como saber se a
 * armadura é marcial: conta como não marcial.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- o passo 6 lê a armadura equipada
export const armaduraMarcialEquipada = (_d: DadosFu) => false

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
    const { hp, mp, ip } = classe.beneficios
    if (hp) p.hp.push({ valor: hp, origem: classe.nome })
    if (mp) p.mp.push({ valor: mp, origem: classe.nome })
    if (ip) p.ip.push({ valor: ip, origem: classe.nome })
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
const statusAtivos = (d: DadosFu) => Object.values(d.statuses).filter(Boolean).length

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
  { distancia, crisis }: { distancia: boolean; crisis: boolean },
): BonusDoAtaque {
  const accuracy: Parcela[] = [...parcelasDosChecks(d)]
  const mastery = distancia ? 'ranged-weapon-mastery' : 'melee-weapon-mastery'
  const sl = slTotal(d, mastery)
  if (sl) accuracy.push({ valor: sl, origem: nomeDaSkill(d, mastery) })
  const dano = danoDeQualquerMeio(d, crisis)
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
  const dano = danoDeQualquerMeio(d, crisis)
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
  return s
}

/** Pode equipar este tipo de item marcial. */
export const podeEquiparMarcial = (d: DadosFu, tipo: ItemMarcial) => marciaisLiberados(d).has(tipo)

/** Faz Rituals de Ritualism (Free Benefit de alguma classe). */
export const fazRituals = (d: DadosFu) =>
  d.classes.some((c) => classeDoCatalogo(c.catalog)?.beneficios.rituals)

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
