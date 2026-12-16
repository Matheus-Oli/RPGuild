import {
  CLASSES,
  classeDoCatalogo,
  type ClasseFu,
  type FreeBenefits,
  type HeroicSkill,
  type ItemMarcial,
} from './classes'
import type { DadosFu } from './dados'
import { HEROICAS } from './heroicas'

/**
 * Classes do personagem: níveis, Skills com SL, Mastery e Heroic Skills (livro básico, p. 35–36 e
 * 226–228). Funções puras. O efeito dos Free Benefits e das Skills nos números (HP, MP, IP, Defense,
 * Initiative) e o subir de nível com XP ficam para o passo 5.
 */

export type ClasseDoPersonagem = DadosFu['classes'][number]
export type HeroicaDoPersonagem = DadosFu['heroicSkills'][number]

/** O nível em que a classe é dominada (Mastery). */
export const NIVEL_DE_MASTERY = 10
/** No máximo três classes não dominadas ao mesmo tempo. */
export const MAXIMO_DE_CLASSES_ABERTAS = 3

export const dominada = (c: ClasseDoPersonagem) => c.level >= NIVEL_DE_MASTERY

/** Quantas classes não dominadas o personagem tem. */
export const classesAbertas = (d: DadosFu) => d.classes.filter((c) => !dominada(c)).length

/** Dá para pegar uma classe nova (ainda há vaga entre as três não dominadas). */
export const podeAbrirClasse = (d: DadosFu) => classesAbertas(d) < MAXIMO_DE_CLASSES_ABERTAS

/** A soma dos níveis nas classes (deve bater com o nível do personagem). */
export const niveisNasClasses = (d: DadosFu) => d.classes.reduce((s, c) => s + c.level, 0)

/** O SL de uma Skill na classe do personagem (0 = não tem). */
export const slDaSkill = (c: ClasseDoPersonagem, skill: string) =>
  c.skills.find((s) => s.catalog === skill)?.level ?? 0

/** Uma Skill da classe do catálogo, com o SL atual e se ainda aceita mais um. */
export interface SkillNaClasse {
  id: string
  nome: string
  maximo: number
  resumo: string
  sl: number
  cheia: boolean
}

export function skillsNaClasse(classe: ClasseFu, c: ClasseDoPersonagem | null): SkillNaClasse[] {
  return classe.skills.map((s) => {
    const sl = c ? slDaSkill(c, s.id) : 0
    return { ...s, sl, cheia: sl >= s.maximo }
  })
}

/** Ainda dá para pôr um nível nesta classe (não dominada e com alguma Skill que aceita mais). */
export function podePorNivel(c: ClasseDoPersonagem): boolean {
  if (dominada(c)) return false
  const classe = classeDoCatalogo(c.catalog)
  return classe ? skillsNaClasse(classe, c).some((s) => !s.cheia) : true
}

/**
 * Põe um nível numa classe do catálogo escolhendo a Skill desse nível (nova ou +1 SL). Devolve a
 * classe como fica, ou null se não pode (dominada, Skill cheia ou que não é da classe).
 */
export function porNivel(c: ClasseDoPersonagem, skill: string): ClasseDoPersonagem | null {
  const classe = classeDoCatalogo(c.catalog)
  const s = classe?.skills.find((x) => x.id === skill)
  if (!s || dominada(c) || slDaSkill(c, skill) >= s.maximo) return null
  const tem = c.skills.some((x) => x.catalog === skill)
  return {
    ...c,
    level: c.level + 1,
    skills: tem
      ? c.skills.map((x) => (x.catalog === skill ? { ...x, level: x.level + 1 } : x))
      : [...c.skills, { catalog: skill, level: 1 }],
  }
}

/** Tira um nível de uma Skill (e da classe). Null se a classe ficaria sem nível. */
export function tirarNivel(c: ClasseDoPersonagem, skill: string): ClasseDoPersonagem | null {
  if (c.level <= 1 || !slDaSkill(c, skill)) return null
  return {
    ...c,
    level: c.level - 1,
    skills: c.skills
      .map((x) => (x.catalog === skill ? { ...x, level: x.level - 1 } : x))
      .filter((x) => x.level > 0),
  }
}

/** A classe nova do catálogo, já com o primeiro nível na Skill escolhida. */
export function novaClasse(id: string, classe: ClasseFu, skill: string): ClasseDoPersonagem {
  return {
    id,
    catalog: classe.id,
    name: classe.nome,
    level: 1,
    skills: [{ catalog: skill, level: 1 }],
  }
}

const NOME_DO_MARCIAL: Record<ItemMarcial, string> = {
  melee: 'armas corpo a corpo',
  ranged: 'armas à distância',
  armor: 'armaduras',
  shields: 'escudos',
}

/** Os Free Benefits em texto curto: "+5 HP · armas corpo a corpo e escudos marciais". */
export function textoDosBeneficios(b: FreeBenefits): string {
  const marciais = b.martial?.map((m) => NOME_DO_MARCIAL[m]) ?? []
  return [
    b.hp ? `+${b.hp} HP` : '',
    b.mp ? `+${b.mp} MP` : '',
    b.ip ? `+${b.ip} IP` : '',
    marciais.length
      ? `${marciais.slice(0, -1).join(', ')}${marciais.length > 1 ? ' e ' : ''}${marciais.at(-1)} marciais`
      : '',
    b.rituals ? 'Rituals de Ritualism' : '',
    b.projects ? 'Projects' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

// ---------- Heroic Skills ----------

/** Quantas Heroic Skills o personagem tem direito: uma por classe dominada. */
export const heroicasDevidas = (d: DadosFu) => d.classes.filter(dominada).length

/** Ids das classes do catálogo dominadas. */
const dominadasDoCatalogo = (d: DadosFu) =>
  new Set(d.classes.filter(dominada).flatMap((c) => (c.catalog ? [c.catalog] : [])))

/** Tem a Skill (com SL 1 ou mais) em alguma classe. */
const temSkill = (d: DadosFu, skill: string) => d.classes.some((c) => slDaSkill(c, skill) > 0)

/** Por que a Heroic Skill não pode ser escolhida agora (ou null, se pode). */
export function bloqueioDaHeroica(d: DadosFu, h: HeroicSkill): string | null {
  const vezes = d.heroicSkills.filter((x) => x.catalog === h.id).length
  if (vezes >= (h.vezes ?? 1)) return 'já escolhida'
  if (h.classes.length) {
    const dominadas = dominadasDoCatalogo(d)
    if (!h.classes.some((c) => dominadas.has(c)))
      return `requer dominar ${h.classes.map((c) => classeDoCatalogo(c)?.nome ?? c).join(' ou ')}`
  }
  if (h.skill && !temSkill(d, h.skill)) {
    const skill = CLASSES.flatMap((c) => c.skills).find((s) => s.id === h.skill)
    return `requer a Skill ${skill?.nome ?? h.skill}`
  }
  return null
}

/** As Heroic Skills do catálogo com o motivo de bloqueio de cada uma (null = disponível). */
export const heroicasParaEscolher = (d: DadosFu) =>
  HEROICAS.map((h) => ({ heroica: h, bloqueio: bloqueioDaHeroica(d, h) }))
