import {
  CLASSES,
  classeDoCatalogo,
  type ClasseFu,
  type FreeBenefits,
  type HeroicSkill,
  type ItemMarcial,
} from './classes'
import { comAClassePropria } from './classes/proprias'
import type { Remendo } from '../../remendo'
import { ATRIBUTOS, type Atributo, type DadosFu, type Dado } from './dados'
import { heroicaDoCatalogo, HEROICAS } from './heroicas'
import { atualDa, NIVEL_MAXIMO, podeSubirDeNivel, XP_POR_NIVEL } from './regras'
import {
  NIVEL_DA_MNEMOSFERA_DOMINADA,
  nivelDaMnemosfera,
  skillDaMnemosfera,
  type MnemosferaDaFicha,
} from './techno/tecnosferas'

/**
 * Classes do personagem: níveis, Skills com SL, Mastery e Heroic Skills (livro básico, p. 35–36 e
 * 226–228). Funções puras. O efeito dos Free Benefits e das Skills nos números fica em `motor.ts`.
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
    choice: null,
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
    b.hp ? `+${b.hp} PV` : '',
    b.mp ? `+${b.mp} PM` : '',
    b.hpOuMp ? `+${b.hpOuMp} PV ou PM (à escolha)` : '',
    b.ip ? `+${b.ip} PI` : '',
    marciais.length
      ? `${marciais.slice(0, -1).join(', ')}${marciais.length > 1 ? ' e ' : ''}${marciais.at(-1)} marciais`
      : '',
    b.rituals ? 'Rituais de ritualismo' : '',
    b.projects ? 'Projetos' : '',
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
    const minimo = h.minimo ?? 1
    if (h.classes.filter((c) => dominadas.has(c)).length < minimo) {
      const nomes = h.classes.map((c) => classeDoCatalogo(c)?.nome ?? c).join(' ou ')
      return minimo > 1 ? `requer dominar ${minimo} entre ${nomes}` : `requer dominar ${nomes}`
    }
  }
  if (h.nivel && d.level < h.nivel) return `requer o nível ${h.nivel}`
  for (const id of [...(h.skill ? [h.skill] : []), ...(h.skills ?? [])]) {
    if (temSkill(d, id)) continue
    const skill = CLASSES.flatMap((c) => c.skills).find((s) => s.id === id)
    return `requer o poder ${skill?.nome ?? id}`
  }
  return null
}

/** As Heroic Skills do catálogo com o motivo de bloqueio de cada uma (null = disponível). */
export const heroicasParaEscolher = (d: DadosFu) =>
  HEROICAS.map((h) => ({ heroica: h, bloqueio: bloqueioDaHeroica(d, h) }))

// ---------- subir de nível (p. 227–229) ----------

/** Ao chegar nestes níveis, um atributo base sobe um tamanho (até d12). */
export const NIVEIS_DO_ATRIBUTO = [20, 40] as const

/** O novo nível pede um atributo (20 ou 40) e ainda há atributo abaixo de d12. */
export const pedeAtributo = (d: DadosFu, novoNivel: number) =>
  (NIVEIS_DO_ATRIBUTO as readonly number[]).includes(novoNivel) &&
  ATRIBUTOS.some((a) => d.attributes[a] < 12)

/**
 * A classe do nível: uma que o personagem já tem (`existente`, o id do item), uma nova (`nova`, o id do
 * catálogo) ou, com classes inatas (Tecnosferas), uma mnemosfera da ficha (`mnemosfera`, o id dela).
 */
export type ClasseDaSubida = { existente: string } | { nova: string } | { mnemosfera: string }

export interface Subida {
  classe: ClasseDaSubida | null
  /** A Skill do nível (id do catálogo); em classe livre não precisa (vai escrita no card). */
  skill: string | null
  /** O atributo que sobe nos níveis 20 e 40. */
  atributo: Atributo | null
  identity: string
  theme: string
  /** A Heroic Skill da classe dominada neste nível (id do catálogo ou `livre`). */
  heroica: string | null
  /** O poder heroico criado pelo mestre, no lugar do livre em branco. */
  heroicaDoMestre?: { id: string; name: string; notes: string } | null
}

export const HEROICA_LIVRE = 'livre'

// ---------- mnemosferas (Atlas Techno Fantasy, p. 134 e 136) ----------

/** A mnemosfera vista como uma classe (para a lista de Skills e os requisitos da Heroic Skill). */
export function mnemosferaComoClasse(m: MnemosferaDaFicha, dominadaJa = false): ClasseDoPersonagem {
  return {
    id: m.id,
    catalog: m.classCatalog,
    name: m.name,
    level: dominadaJa ? NIVEL_DE_MASTERY : nivelDaMnemosfera(m),
    choice: null,
    skills: m.skills,
  }
}

/** Ainda dá para investir um nível nesta mnemosfera (classe do catálogo, abaixo do nível 5, com poder que aceita mais). */
export function podeInvestirNaMnemosfera(m: MnemosferaDaFicha): boolean {
  const classe = classeDoCatalogo(m.classCatalog)
  if (!classe || nivelDaMnemosfera(m) >= NIVEL_DA_MNEMOSFERA_DOMINADA) return false
  return skillsNaClasse(classe, mnemosferaComoClasse(m)).some(
    (s) => !s.cheia && skillDaMnemosfera(s.id),
  )
}

/** A mnemosfera como fica com o nível na Skill escolhida (ou null, se não vale). */
export function mnemosferaDepoisDaSubida(d: DadosFu, s: Subida): MnemosferaDaFicha | null {
  if (!s.classe || !('mnemosfera' in s.classe) || !s.skill) return null
  const id = s.classe.mnemosfera
  const m = d.technospheres.mnemospheres.find((x) => x.id === id)
  if (!m || !podeInvestirNaMnemosfera(m) || !skillDaMnemosfera(s.skill)) return null
  const c = porNivel({ ...mnemosferaComoClasse(m), level: 0 }, s.skill)
  return c ? { ...m, skills: c.skills } : null
}

/** A ficha só com a mnemosfera dominada, para conferir os requisitos da Heroic Skill nela (p. 136). */
export const fichaDaMnemosfera = (d: DadosFu, m: MnemosferaDaFicha): DadosFu => ({
  ...d,
  classes: [mnemosferaComoClasse(m, true)],
  heroicSkills: [],
})

/** A mnemosfera chegou ao nível 5 nesta subida. */
const mnemosferaDominadaNaSubida = (m: MnemosferaDaFicha | null) =>
  !!m && nivelDaMnemosfera(m) >= NIVEL_DA_MNEMOSFERA_DOMINADA

/** As classes como ficam depois do nível (ou null, se a escolha não vale). */
export function classesDepoisDaSubida(
  d: DadosFu,
  s: Subida,
  idDaNova: string,
): ClasseDoPersonagem[] | null {
  if (!s.classe) return null
  if ('mnemosfera' in s.classe) return mnemosferaDepoisDaSubida(d, s) ? d.classes : null
  if ('existente' in s.classe) {
    const id = s.classe.existente
    const c = d.classes.find((x) => x.id === id)
    if (!c || dominada(c)) return null
    let depois: ClasseDoPersonagem | null
    if (classeDoCatalogo(c.catalog)) depois = s.skill ? porNivel(c, s.skill) : null
    else depois = { ...c, level: c.level + 1 } // classe livre: a Skill se escreve no card
    return depois ? d.classes.map((x) => (x.id === id ? depois : x)) : null
  }
  const classe = classeDoCatalogo(s.classe.nova)
  if (!classe || !podeAbrirClasse(d) || d.classes.some((c) => c.catalog === classe.id)) return null
  if (!s.skill || !classe.skills.some((x) => x.id === s.skill)) return null
  return [...d.classes, novaClasse(idDaNova, classe, s.skill)]
}

/** A classe que chegou à Mastery neste nível (ou undefined). */
export function dominadaNaSubida(d: DadosFu, depois: ClasseDoPersonagem[]) {
  return depois.find((c) => dominada(c) && !d.classes.some((x) => x.id === c.id && dominada(x)))
}

/** O nível do personagem depois da subida (no 50 com classes inatas, fica no 50). */
const nivelDepois = (d: DadosFu) => Math.min(NIVEL_MAXIMO, d.level + 1)

/**
 * O que ainda falta escolher para subir (ou null, se está tudo certo). `inatas` = a mesa usa classes
 * inatas (Tecnosferas): o nível vai numa classe inata ou mnemosfera, nunca numa classe nova.
 */
export function faltaNaSubida(
  d: DadosFu,
  s: Subida,
  idDaNova: string,
  inatas = false,
): string | null {
  if (!podeSubirDeNivel(d, inatas))
    return d.level >= NIVEL_MAXIMO ? 'Nível máximo.' : `Precisa de ${XP_POR_NIVEL} EXP.`
  if (!s.classe) return inatas ? 'Escolha a classe inata ou a mnemosfera.' : 'Escolha a classe.'
  if ('nova' in s.classe && inatas)
    return 'Com classes inatas não se pega classe nova: invista numa inata ou numa mnemosfera.'
  if ('mnemosfera' in s.classe && !inatas) return 'Esta mesa não usa classes inatas.'
  if ('nova' in s.classe && !podeAbrirClasse(d))
    return `Já são ${MAXIMO_DE_CLASSES_ABERTAS} classes não dominadas: domine uma antes de pegar outra.`
  const depois = classesDepoisDaSubida(d, s, idDaNova)
  if (!depois) return 'Escolha o poder do nível.'
  if (
    d.level < NIVEL_MAXIMO &&
    pedeAtributo(d, d.level + 1) &&
    (!s.atributo || d.attributes[s.atributo] >= 12)
  )
    return 'Escolha o atributo que sobe.'
  const mnemosfera = mnemosferaDepoisDaSubida(d, s)
  if (mnemosferaDominadaNaSubida(mnemosfera)) {
    if (!s.heroica) return 'Escolha o poder heroico da mnemosfera.'
    const h = heroicaDoCatalogo(s.heroica)
    if (
      s.heroica !== HEROICA_LIVRE &&
      (!h || bloqueioDaHeroica(fichaDaMnemosfera(d, mnemosfera!), h))
    )
      return 'Esse poder heroico não está liberado para a mnemosfera.'
  }
  if (dominadaNaSubida(d, depois)) {
    if (!s.heroica) return 'Escolha o poder heroico.'
    const h = heroicaDoCatalogo(s.heroica)
    if (s.heroica !== HEROICA_LIVRE && (!h || bloqueioDaHeroica({ ...d, classes: depois }, h)))
      return 'Esse poder heroico não está liberado.'
  }
  return null
}

/**
 * Sobe um nível: −10 XP, +1 nível, o nível na classe (nova ou existente), o atributo nos níveis 20 e
 * 40, Identity e Theme (podem mudar) e a Heroic Skill da Mastery. HP e MP atuais ficam como estão
 * (o máximo sobe pelo nível, pelos Free Benefits da classe nova e pelas Skills). Null se falta algo.
 */
export function subirDeNivel(
  d: DadosFu,
  s: Subida,
  ids: { classe: string; heroica: string },
  inatas = false,
): Remendo<DadosFu> | null {
  if (faltaNaSubida(d, s, ids.classe, inatas)) return null
  const classes = classesDepoisDaSubida(d, s, ids.classe)!
  const novoNivel = nivelDepois(d)
  const remendo: Remendo<DadosFu> = {
    level: novoNivel,
    exp: d.exp - XP_POR_NIVEL,
    classes,
    ...(s.classe && 'nova' in s.classe
      ? { homebrewClasses: comAClassePropria(d.homebrewClasses, s.classe.nova) }
      : {}),
    traits: { identity: s.identity.trim(), theme: s.theme.trim() },
    // Só os máximos sobem (p. 227): o "cheio" (null) vira o número de agora.
    hp: { current: atualDa(d, 'hp') },
    mp: { current: atualDa(d, 'mp') },
  }
  if (novoNivel > d.level && pedeAtributo(d, novoNivel) && s.atributo)
    remendo.attributes = { [s.atributo]: Math.min(12, d.attributes[s.atributo] + 2) as Dado }
  const mnemosfera = mnemosferaDepoisDaSubida(d, s)
  if (mnemosfera) {
    const heroic =
      mnemosferaDominadaNaSubida(mnemosfera) && s.heroica && s.heroica !== HEROICA_LIVRE
        ? s.heroica
        : mnemosfera.heroic
    remendo.technospheres = {
      mnemospheres: d.technospheres.mnemospheres.map((m) =>
        m.id === mnemosfera.id ? { ...mnemosfera, heroic } : m,
      ),
    }
    return remendo
  }
  if (dominadaNaSubida(d, classes) && s.heroica) {
    const h = heroicaDoCatalogo(s.heroica)
    remendo.heroicSkills = [
      ...d.heroicSkills,
      {
        id: ids.heroica,
        catalog: h?.id ?? null,
        name: h?.nome ?? s.heroicaDoMestre?.name ?? '',
        notes: h ? '' : (s.heroicaDoMestre?.notes ?? ''),
      },
    ]
  }
  return remendo
}
