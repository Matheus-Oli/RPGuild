import {
  ITENS_MARCIAIS,
  esquemaDaClassePropria,
  PODERES_DA_CLASSE,
} from '@/features/fichas/sistemas/fu/classes/proprias'
import type { ItemMarcial } from '@/features/fichas/sistemas/fu/classes'
import { numerosVazios, type NumerosDoItem } from '@/features/fichas/sistemas/fu/dados'
import {
  esquemaDaHeroica,
  esquemaDoEquipamento,
  esquemaDoFeiticoDoMestre,
  type TipoDeEquipamento,
} from '@/features/fichas/sistemas/fu/homebrew'
import { novoSlugDoHomebrew } from '@/lib/api/conteudo'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { foraDaFaixa, lerBonus, lerInteiro, semZero } from '../numeros'
import type { Erros, Formulario } from '../tipos'
import { CamposDaClasse } from './CamposDaClasse'
import { CamposDaArma, CamposDaHeroica, CamposDaProtecao, CamposDoFeitico } from './CamposSimples'

/** O que cada tipo de criação do Fabula Ultima lê, confere e grava. */

const NUMERO = 'Um número, como 2.'
const erroDoBonus = (texto: string) =>
  foraDaFaixa(lerBonus(texto), -99, 99) ? 'Um número, como +1.' : undefined
const erroDoCusto = (texto: string) =>
  foraDaFaixa(lerInteiro(texto), 0, 99999999) ? 'Um número, como 500.' : undefined

// ---- Arma ----

export interface FormDaArma {
  category: NonNullable<NumerosDoItem['category']>
  accuracy: NumerosDoItem['accuracy']
  accuracyBonus: string
  damage: string
  damageType: TipoDeDano
  twoHanded: boolean
  ranged: boolean
  martial: boolean
  cost: string
  notes: string
}

export const FORMULARIO_DA_ARMA: Formulario<FormDaArma> = {
  ler: (data) => {
    const {
      cost,
      notes,
      stats: s,
    } = esquemaDoEquipamento.parse(data ?? { stats: { category: 'sword', damage: 6 } })
    return {
      category: s.category ?? 'sword',
      accuracy: s.accuracy,
      accuracyBonus: semZero(s.accuracyBonus),
      damage: String(s.damage),
      damageType: s.damageType,
      twoHanded: s.twoHanded,
      ranged: s.ranged,
      martial: s.martial,
      cost: semZero(cost),
      notes,
    }
  },
  validar: (f) => ({
    accuracyBonus: erroDoBonus(f.accuracyBonus),
    damage: foraDaFaixa(lerInteiro(f.damage), 0, 999) ? NUMERO : undefined,
    cost: erroDoCusto(f.cost),
  }),
  montar: (f) => ({
    cost: lerInteiro(f.cost) ?? 0,
    notes: f.notes.trim(),
    stats: {
      ...numerosVazios(),
      category: f.category,
      accuracy: f.accuracy,
      accuracyBonus: lerBonus(f.accuracyBonus) ?? 0,
      damage: lerInteiro(f.damage) ?? 0,
      damageType: f.damageType,
      twoHanded: f.twoHanded,
      ranged: f.ranged,
      martial: f.martial,
    },
  }),
  Campos: CamposDaArma,
}

// ---- Armadura, escudo e acessório ----

export interface FormDaProtecao {
  tipo: Exclude<TipoDeEquipamento, 'weapon'>
  /** Só na armadura: a Defesa é um número, e não o dado de Destreza mais um bônus. */
  fixa: boolean
  defense: string
  magicDefense: string
  initiative: string
  martial: boolean
  cost: string
  notes: string
}

const formularioDaProtecao = (tipo: FormDaProtecao['tipo']): Formulario<FormDaProtecao> => ({
  ler: (data) => {
    const { cost, notes, stats: s } = esquemaDoEquipamento.parse(data ?? {})
    return {
      tipo,
      fixa: s.defenseFixed !== null,
      defense: s.defenseFixed !== null ? String(s.defenseFixed) : semZero(s.defense),
      magicDefense: semZero(s.magicDefense),
      initiative: semZero(s.initiative),
      martial: s.martial,
      cost: semZero(cost),
      notes,
    }
  },
  validar: (f) => ({
    defense:
      f.fixa && (lerInteiro(f.defense) === null || foraDaFaixa(lerInteiro(f.defense), 0, 99))
        ? 'Um número, como 11.'
        : erroDoBonus(f.defense),
    magicDefense: erroDoBonus(f.magicDefense),
    initiative: erroDoBonus(f.initiative),
    cost: erroDoCusto(f.cost),
  }),
  montar: (f) => {
    const defesa = lerBonus(f.defense) ?? 0
    return {
      cost: lerInteiro(f.cost) ?? 0,
      notes: f.notes.trim(),
      stats: {
        ...numerosVazios(),
        defenseFixed: f.fixa ? defesa : null,
        defense: f.fixa ? 0 : defesa,
        magicDefense: lerBonus(f.magicDefense) ?? 0,
        initiative: lerBonus(f.initiative) ?? 0,
        martial: f.martial,
      },
    }
  },
  Campos: CamposDaProtecao,
})

export const FORMULARIO_DA_ARMADURA = formularioDaProtecao('armor')
export const FORMULARIO_DO_ESCUDO = formularioDaProtecao('shield')
export const FORMULARIO_DO_ACESSORIO = formularioDaProtecao('accessory')

// ---- Feitiço ----

export interface FormDoFeitico {
  mp: string
  target: string
  duration: string
  offensive: boolean
  /** Vazio: não causa dano. */
  damageType: TipoDeDano | ''
  damage: string
  notes: string
}

export const FORMULARIO_DO_FEITICO: Formulario<FormDoFeitico> = {
  ler: (data) => {
    const s = esquemaDoFeiticoDoMestre.parse(
      data ?? { mp: 10, target: 'Uma criatura', duration: 'Instantânea' },
    )
    return {
      mp: String(s.mp),
      target: s.target,
      duration: s.duration,
      offensive: s.offensive,
      damageType: s.damageType ?? '',
      damage: String(s.damage ?? 15),
      notes: s.notes,
    }
  },
  validar: (f) => ({
    mp:
      lerInteiro(f.mp) === null || foraDaFaixa(lerInteiro(f.mp), 0, 999)
        ? 'Um número, como 10.'
        : undefined,
    damage:
      f.offensive && f.damageType && foraDaFaixa(lerInteiro(f.damage), 0, 999) ? NUMERO : undefined,
    notes: f.notes.trim() ? undefined : 'Diga o que o feitiço faz.',
  }),
  montar: (f) => {
    const tipo = f.offensive && f.damageType ? f.damageType : null
    return {
      mp: lerInteiro(f.mp) ?? 0,
      target: f.target.trim(),
      duration: f.duration,
      offensive: f.offensive,
      damage: tipo && (lerInteiro(f.damage) ?? 0),
      damageType: tipo,
      notes: f.notes.trim(),
    }
  },
  Campos: CamposDoFeitico,
}

// ---- Poder heroico ----

export interface FormDaHeroica {
  notes: string
}

export const FORMULARIO_DA_HEROICA: Formulario<FormDaHeroica> = {
  ler: (data) => esquemaDaHeroica.parse(data ?? {}),
  validar: (f) => ({ notes: f.notes.trim() ? undefined : 'Diga o que o poder faz.' }),
  montar: (f) => ({ notes: f.notes.trim() }),
  Campos: CamposDaHeroica,
}

// ---- Classe ----

export interface FormDaClasse {
  summary: string
  hp: string
  mp: string
  ip: string
  martial: ItemMarcial[]
  rituals: boolean
  projects: boolean
  /** Sempre cinco. */
  skills: { name: string; max: string; text: string }[]
}

export const FORMULARIO_DA_CLASSE: Formulario<FormDaClasse> = {
  ler: (data) => {
    const c = esquemaDaClassePropria.parse(data ?? { hp: 5 })
    return {
      summary: c.summary,
      hp: semZero(c.hp),
      mp: semZero(c.mp),
      ip: semZero(c.ip),
      martial: c.martial,
      rituals: c.rituals,
      projects: c.projects,
      skills: Array.from({ length: PODERES_DA_CLASSE }, (_, i) => {
        const s = c.skills[i]
        return s ? { ...s, max: String(s.max) } : { name: '', max: '1', text: '' }
      }),
    }
  },
  validar: (f) => {
    const erros: Erros = {}
    for (const campo of ['hp', 'mp', 'ip'] as const)
      if (foraDaFaixa(lerInteiro(f[campo]), 0, 99)) erros[campo] = 'Um número, como 5.'
    f.skills.forEach((s, i) => {
      if (!s.name.trim() || !s.text.trim())
        erros[`skill${i}`] = 'Dê um nome e diga o que o poder faz.'
      else if (lerInteiro(s.max) === null || foraDaFaixa(lerInteiro(s.max), 1, 10))
        erros[`skill${i}`] = 'O NP máximo é um número de 1 a 10.'
    })
    // O personagem precisa conseguir pôr dez níveis na classe para dominá-la.
    const total = f.skills.reduce((t, s) => t + (lerInteiro(s.max) || 0), 0)
    if (!Object.keys(erros).length && total < 10)
      erros.skills = `Os NPs somam ${total}: precisam somar pelo menos 10 para dar para dominar a classe.`
    return erros
  },
  montar: (f) => ({
    slug: novoSlugDoHomebrew(),
    summary: f.summary.trim(),
    hp: lerInteiro(f.hp) ?? 0,
    mp: lerInteiro(f.mp) ?? 0,
    ip: lerInteiro(f.ip) ?? 0,
    martial: ITENS_MARCIAIS.filter((m) => f.martial.includes(m)),
    rituals: f.rituals,
    projects: f.projects,
    skills: f.skills.map((s) => ({
      name: s.name.trim(),
      max: lerInteiro(s.max) ?? 1,
      text: s.text.trim(),
    })),
  }),
  Campos: CamposDaClasse,
}
