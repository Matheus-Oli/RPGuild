import {
  ATRIBUTOS,
  PERICIAS,
  TAMANHOS,
  type Atributo,
  type DadoDeVida,
  type Pericia,
  type Tamanho,
} from '@/features/fichas/sistemas/dnd2024/dados'
import {
  ARMADURAS_DA_CLASSE,
  ARMAS_DA_CLASSE,
  esquemaDaArma,
  esquemaDaClasse,
  esquemaDaEspecie,
  esquemaDaMagia,
  esquemaDaSubclasse,
  esquemaDoAntecedente,
  esquemaDoItem,
  esquemaDoTalento,
  proprioDaCriacao,
  type ATRIBUTOS_DA_ARMA,
  type CATEGORIAS_DE_TALENTO,
  type COMPONENTES,
  type ESCOLAS,
  type TIPOS_DE_CONJURACAO,
} from '@/features/fichas/sistemas/dnd2024/homebrew'
import { formulaValida } from '@/features/rolagens/formula'
import { novoSlugDoHomebrew } from '@/lib/api/conteudo'
import { foraDaFaixa, lerBonus, lerDecimal, lerInteiro, paraTexto, semZero } from '../numeros'
import type { Formulario } from '../tipos'
import { CamposDaArma, CamposDaMagia, CamposDoItem, CamposDoTalento } from './CamposSimples'
import { CamposDaClasse, CamposDaSubclasse } from './CamposDaClasse'
import { CamposDaEspecie, CamposDoAntecedente } from './CamposDaOrigem'

/**
 * O que cada tipo de criação do D&D 2024 lê, confere e grava. Magia, talento, espécie, antecedente,
 * classe e subclasse ganham um slug novo a cada gravação: a ficha que já usa a versão antiga continua com a cópia dela.
 */

/** Um dos valores de uma lista de constantes. */
type Um<T extends readonly unknown[]> = T[number]

const erroDosDados = (texto: string) =>
  !texto.trim() || formulaValida(texto) ? undefined : 'Use dados e números, como 1d8+1.'

const erroDoPeso = (texto: string) =>
  foraDaFaixa(lerDecimal(texto), 0, 99999) ? 'Um número, como 1,5.' : undefined

// ---- Arma ----

export interface FormDaArma {
  kind: 'melee' | 'ranged'
  ability: Um<typeof ATRIBUTOS_DA_ARMA>
  dice: string
  damageType: string
  bonus: string
  range: string
  weight: string
  notes: string
}

export const FORMULARIO_DA_ARMA: Formulario<FormDaArma> = {
  ler: (data) => {
    const a = esquemaDaArma.parse(data ?? { damageType: 'slashing', range: '1,5 m' })
    return { ...a, bonus: semZero(a.bonus), weight: semZero(a.weight) }
  },
  validar: (f) => ({
    dice: f.dice.trim() ? erroDosDados(f.dice) : 'Diga o dano, como 1d8.',
    bonus: foraDaFaixa(lerBonus(f.bonus), -20, 20) ? 'Um número, como +1.' : undefined,
    weight: erroDoPeso(f.weight),
  }),
  montar: (f) => ({
    kind: f.kind,
    ability: f.ability,
    dice: f.dice.trim(),
    damageType: f.damageType,
    bonus: lerBonus(f.bonus) ?? 0,
    range: f.range.trim(),
    weight: lerDecimal(f.weight) ?? 0,
    notes: f.notes.trim(),
  }),
  Campos: CamposDaArma,
}

// ---- Item ----

export interface FormDoItem {
  qty: string
  weight: string
  notes: string
  /** O item do catálogo, quando veio de lá. */
  refs: Record<string, unknown>
}

export const FORMULARIO_DO_ITEM: Formulario<FormDoItem> = {
  ler: (data) => {
    const { ref, baseRef, ...i } = esquemaDoItem.parse(data ?? {})
    return {
      qty: String(i.qty),
      weight: semZero(i.weight),
      notes: i.notes,
      refs: { ...(ref ? { ref } : {}), ...(baseRef ? { baseRef } : {}) },
    }
  },
  validar: (f) => ({
    qty: foraDaFaixa(lerInteiro(f.qty), 1, 99999) ? 'Um número, a partir de 1.' : undefined,
    weight: erroDoPeso(f.weight),
  }),
  montar: (f) => ({
    ...f.refs,
    qty: lerInteiro(f.qty) ?? 1,
    weight: lerDecimal(f.weight) ?? 0,
    notes: f.notes.trim(),
  }),
  Campos: CamposDoItem,
}

// ---- Magia ----

export interface FormDaMagia {
  level: string
  school: Um<typeof ESCOLAS>
  castingTime: string
  range: string
  components: Um<typeof COMPONENTES>[]
  duration: string
  concentration: boolean
  ritual: boolean
  acerto: 'nada' | 'ataque' | 'salvaguarda'
  save: Atributo
  damage: string
  damageType: string
  description: string
}

export const FORMULARIO_DA_MAGIA: Formulario<FormDaMagia> = {
  ler: (data) => {
    const m = esquemaDaMagia.parse(
      data ?? { castingTime: 'Ação', duration: 'Instantânea', components: ['V', 'S'] },
    )
    return {
      level: String(m.level),
      school: m.school,
      castingTime: m.castingTime,
      range: m.range,
      components: m.components,
      duration: m.duration,
      concentration: m.concentration,
      ritual: m.ritual,
      acerto: m.attack ? 'ataque' : m.save ? 'salvaguarda' : 'nada',
      save: m.save || 'dex',
      damage: m.damage,
      damageType: m.damageType,
      description: m.description,
    }
  },
  validar: (f) => ({ damage: erroDosDados(f.damage) }),
  montar: (f) => ({
    slug: novoSlugDoHomebrew(),
    level: Number(f.level),
    school: f.school,
    castingTime: f.castingTime.trim(),
    range: f.range.trim(),
    components: f.components,
    duration: f.duration.trim(),
    concentration: f.concentration,
    ritual: f.ritual,
    attack: f.acerto === 'ataque',
    save: f.acerto === 'salvaguarda' ? f.save : '',
    damage: f.damage.trim(),
    damageType: f.damage.trim() ? f.damageType : '',
    description: f.description.trim(),
  }),
  Campos: CamposDaMagia,
}

// ---- Talento ----

export interface FormDoTalento {
  category: Um<typeof CATEGORIAS_DE_TALENTO>
  level: string
  prerequisite: string
  repeatable: boolean
  increase: Atributo[]
  description: string
}

export const FORMULARIO_DO_TALENTO: Formulario<FormDoTalento> = {
  ler: (data) => {
    const t = esquemaDoTalento.parse(data ?? { level: 4 })
    return {
      category: t.category,
      level: semZero(t.level),
      prerequisite: t.prerequisite,
      repeatable: t.repeatable,
      increase: t.increase,
      description: t.description,
    }
  },
  validar: (f) => ({
    level: foraDaFaixa(lerInteiro(f.level), 1, 20) ? 'Um número de 1 a 20.' : undefined,
    description: f.description.trim() ? undefined : 'Diga o que o talento faz.',
  }),
  montar: (f) => ({
    slug: novoSlugDoHomebrew(),
    category: f.category,
    level: lerInteiro(f.level) ?? 0,
    prerequisite: f.prerequisite.trim(),
    repeatable: f.repeatable,
    increase: f.increase,
    description: f.description.trim(),
  }),
  Campos: CamposDoTalento,
}

// ---- Espécie ----

export interface FormDaEspecie {
  sizes: Tamanho[]
  speed: string
  darkvision: string
  resistances: string[]
  extraHp: boolean
  traits: { name: string; text: string }[]
  description: string
}

const naOrdem = <T extends string>(ordem: readonly T[], marcados: T[]) =>
  ordem.filter((x) => marcados.includes(x))

export const FORMULARIO_DA_ESPECIE: Formulario<FormDaEspecie> = {
  ler: (data) => {
    const e = esquemaDaEspecie.parse(data ?? { traits: [{ name: '', text: '' }] })
    return {
      sizes: e.sizes,
      speed: paraTexto(e.speed),
      darkvision: semZero(e.darkvision),
      resistances: e.resistances,
      extraHp: e.extraHp,
      traits: e.traits,
      description: e.description,
    }
  },
  validar: (f) => {
    const metros = (texto: string) =>
      foraDaFaixa(lerDecimal(texto), 0, 99) ? 'Um número de 0 a 99.' : undefined
    return {
      sizes: f.sizes.length ? undefined : 'Marque pelo menos um tamanho.',
      speed: f.speed.trim() ? metros(f.speed) : 'Diga o deslocamento, em metros.',
      darkvision: metros(f.darkvision),
      traits: f.traits.some((t) => !t.name.trim() && t.text.trim())
        ? 'Dê um nome a cada traço.'
        : undefined,
    }
  },
  montar: (f) => ({
    slug: novoSlugDoHomebrew(),
    sizes: naOrdem(TAMANHOS, f.sizes),
    speed: lerDecimal(f.speed) ?? 9,
    darkvision: lerDecimal(f.darkvision) ?? 0,
    resistances: f.resistances,
    extraHp: f.extraHp,
    traits: f.traits
      .map((t) => ({ name: t.name.trim(), text: t.text.trim() }))
      .filter((t) => t.name),
    description: f.description.trim(),
  }),
  Campos: CamposDaEspecie,
}

// ---- Antecedente ----

export interface FormDoAntecedente {
  abilities: Atributo[]
  feat: string
  ownFeat: { name: string; data: Record<string, unknown> } | null
  skills: Pericia[]
  tool: string
  items: { slug: string; name: string; qty: number }[]
  gold: string
  description: string
}

export const FORMULARIO_DO_ANTECEDENTE: Formulario<FormDoAntecedente> = {
  ler: (data) => {
    const a = esquemaDoAntecedente.parse(data ?? {})
    return {
      abilities: a.abilities,
      feat: a.feat,
      ownFeat: a.ownFeat,
      skills: a.skills,
      tool: a.tool,
      items: a.items,
      gold: String(a.gold),
      description: a.description,
    }
  },
  validar: (f) => ({
    abilities: f.abilities.length === 3 ? undefined : 'Marque três atributos.',
    feat: f.feat ? undefined : 'Escolha o talento de origem.',
    skills: f.skills.length === 2 ? undefined : 'Marque duas perícias.',
    gold: foraDaFaixa(lerInteiro(f.gold), 0, 99999) ? 'Um número, como 50.' : undefined,
  }),
  montar: (f, criacoes) => {
    // O talento criado pelo mestre vai junto: o antecedente continua valendo se ele for apagado.
    const proprio = criacoes.map(proprioDaCriacao).find((r) => r?.slug === f.feat)
    return {
      slug: novoSlugDoHomebrew(),
      abilities: naOrdem(ATRIBUTOS, f.abilities),
      feat: f.feat,
      ownFeat: proprio ? { name: proprio.name, data: proprio.data } : f.ownFeat,
      skills: naOrdem(PERICIAS, f.skills),
      tool: f.tool,
      items: f.items,
      gold: lerInteiro(f.gold) ?? 0,
      description: f.description.trim(),
    }
  },
  Campos: CamposDoAntecedente,
}

// ---- Classe e subclasse ----

export interface FormDoPoder {
  name: string
  level: string
  text: string
}

const PODER_VAZIO = { name: '', text: '' }

const erroDosPoderes = (poderes: FormDoPoder[], minimo: number) => {
  const usados = poderes.filter((p) => p.name.trim() || p.text.trim())
  if (usados.some((p) => !p.name.trim())) return 'Dê um nome a cada poder.'
  return usados.some(
    (p) => lerInteiro(p.level) === null || foraDaFaixa(lerInteiro(p.level), minimo, 20),
  )
    ? `O nível de cada poder vai de ${minimo} a 20.`
    : undefined
}

const montarPoderes = (poderes: FormDoPoder[]) =>
  poderes
    .map((p) => ({
      name: p.name.trim(),
      level: lerInteiro(p.level) ?? 1,
      text: p.text.trim(),
    }))
    .filter((p) => p.name)
    .sort((a, b) => a.level - b.level)

const lerPoderes = (poderes: { name: string; level: number; text: string }[]) =>
  poderes.map((p) => ({ ...p, level: String(p.level) }))

export interface FormDaClasse {
  key: string
  hitDie: DadoDeVida
  primary: Atributo[]
  saves: Atributo[]
  skillCount: string
  skills: Pericia[]
  armor: Um<typeof ARMADURAS_DA_CLASSE>[]
  weapons: Um<typeof ARMAS_DA_CLASSE>[]
  gold: string
  casting: Um<typeof TIPOS_DE_CONJURACAO>
  castingAbility: Atributo
  spellList: string
  features: FormDoPoder[]
  description: string
}

export const FORMULARIO_DA_CLASSE: Formulario<FormDaClasse> = {
  ler: (data) => {
    const c = esquemaDaClasse.parse(
      data ?? { weapons: ['simple'], features: [{ ...PODER_VAZIO, level: 1 }] },
    )
    return {
      key: c.key,
      hitDie: c.hitDie,
      primary: c.primary,
      saves: c.saves,
      skills: c.skills,
      armor: c.armor,
      weapons: c.weapons,
      casting: c.casting,
      castingAbility: c.castingAbility,
      spellList: c.spellList,
      description: c.description,
      skillCount: String(c.skillCount),
      gold: String(c.gold),
      features: lerPoderes(c.features),
    }
  },
  validar: (f) => {
    const quantas = lerInteiro(f.skillCount) ?? 0
    return {
      primary: f.primary.length ? undefined : 'Marque pelo menos um atributo.',
      saves: f.saves.length === 2 ? undefined : 'Marque duas salvaguardas.',
      skillCount:
        foraDaFaixa(quantas, 0, 6) || (f.skills.length > 0 && f.skills.length < quantas)
          ? 'Um número de 0 a 6, sem passar das perícias marcadas.'
          : undefined,
      gold: foraDaFaixa(lerInteiro(f.gold), 0, 99999) ? 'Um número, como 100.' : undefined,
      spellList: f.casting === 'none' || f.spellList ? undefined : 'Escolha a lista de magias.',
      features: erroDosPoderes(f.features, 1),
    }
  },
  montar: (f) => ({
    slug: novoSlugDoHomebrew(),
    // A mesma em todas as versões: é por ela que as subclasses acham a classe.
    key: f.key || crypto.randomUUID(),
    hitDie: f.hitDie,
    primary: naOrdem(ATRIBUTOS, f.primary),
    saves: naOrdem(ATRIBUTOS, f.saves),
    skillCount: lerInteiro(f.skillCount) ?? 0,
    skills: naOrdem(PERICIAS, f.skills),
    armor: naOrdem(ARMADURAS_DA_CLASSE, f.armor),
    weapons: naOrdem(ARMAS_DA_CLASSE, f.weapons),
    gold: lerInteiro(f.gold) ?? 0,
    casting: f.casting,
    castingAbility: f.castingAbility,
    spellList: f.casting === 'none' ? '' : f.spellList,
    features: montarPoderes(f.features),
    description: f.description.trim(),
  }),
  Campos: CamposDaClasse,
}

export interface FormDaSubclasse {
  class: string
  className: string
  features: FormDoPoder[]
  description: string
}

export const FORMULARIO_DA_SUBCLASSE: Formulario<FormDaSubclasse> = {
  ler: (data) => {
    const s = esquemaDaSubclasse.parse(data ?? { features: [{ ...PODER_VAZIO, level: 3 }] })
    return {
      class: s.class,
      className: s.className,
      description: s.description,
      features: lerPoderes(s.features),
    }
  },
  validar: (f) => ({
    class: f.class ? undefined : 'Escolha a classe.',
    features: erroDosPoderes(f.features, 3),
  }),
  montar: (f) => ({
    slug: novoSlugDoHomebrew(),
    class: f.class,
    className: f.className,
    features: montarPoderes(f.features),
    description: f.description.trim(),
  }),
  Campos: CamposDaSubclasse,
}
