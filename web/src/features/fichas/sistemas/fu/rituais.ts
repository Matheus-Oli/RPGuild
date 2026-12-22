import type { Atributo, DadosFu } from './dados'
import { fazRituals, slTotal } from './motor'

/**
 * Rituals (livro básico, p. 118–121). O jogador escolhe a disciplina (entre as que pode fazer), a
 * potência e a área (decisão do Matheus, 17/12/2026); o custo é o MP da potência × o da área, pela
 * metade com um ingrediente raro, e o Magic Check precisa chegar à Difficulty da potência. Num
 * conflito, o Ritual pede antes um Clock (as seções vêm da potência; o Clock em si é o passo 10).
 */

export type Disciplina =
  'ritualism' | 'arcanism' | 'elementalism' | 'entropism' | 'spiritism' | 'chimerism'

export interface DisciplinaDoRitual {
  id: Disciplina
  nome: string
  /** Os pares de atributos do Magic Check (o Chimerism deixa escolher). */
  pares: [Atributo, Atributo][]
  /** De onde vem: o Free Benefit (Ritualism) ou a Skill. */
  skill?: string
  /** Para que serve, em palavras nossas. */
  usos: string
}

export const DISCIPLINAS: DisciplinaDoRitual[] = [
  {
    id: 'ritualism',
    nome: 'Ritualismo',
    pares: [['ins', 'wlp']],
    usos: 'Tirar a magia de um objeto, ativar um circuito de almas, sentir a presença de magia.',
  },
  {
    id: 'arcanism',
    nome: 'Arcanismo',
    pares: [['wlp', 'wlp']],
    skill: 'ritual-arcanism',
    usos: 'Um efeito ligado aos domínios de um Arcano vinculado.',
  },
  {
    id: 'chimerism',
    nome: 'Quimerismo',
    pares: [
      ['ins', 'wlp'],
      ['mig', 'wlp'],
    ],
    skill: 'ritual-chimerism',
    usos: 'Aguçar os sentidos, ver pelos olhos de um animal, acalmar um monstro.',
  },
  {
    id: 'elementalism',
    nome: 'Elementalismo',
    pares: [['ins', 'wlp']],
    skill: 'ritual-elementalism',
    usos: 'Andar sobre a água, moldar pedra, apagar fogo, fazer chover, criar ventania.',
  },
  {
    id: 'entropism',
    nome: 'Entropismo',
    pares: [['ins', 'wlp']],
    skill: 'ritual-entropism',
    usos: 'Envelhecer a matéria, mexer no fluxo do tempo, teletransporte.',
  },
  {
    id: 'spiritism',
    nome: 'Espiritualismo',
    pares: [['ins', 'wlp']],
    skill: 'ritual-spiritism',
    usos: 'Sentir a presença e os sentimentos das criaturas, encorajar alguém, fazer dormir.',
  },
]

export type Potencia = 'minor' | 'medium' | 'major' | 'extreme'
export type Area = 'individual' | 'small' | 'large' | 'huge'

/** Potência: MP, Difficulty e seções do Clock em conflito (p. 119 e 121). */
export const POTENCIAS: {
  id: Potencia
  nome: string
  mp: number
  dl: number
  clock: number
  exemplo: string
}[] = [
  {
    id: 'minor',
    nome: 'Menor',
    mp: 20,
    dl: 7,
    clock: 4,
    exemplo: 'um lampejo, bloquear uma passagem, quebrar um vidro',
  },
  {
    id: 'medium',
    nome: 'Média',
    mp: 30,
    dl: 10,
    clock: 6,
    exemplo: 'uma ilusão, tratar uma doença, achar alguém ou algo',
  },
  {
    id: 'major',
    nome: 'Maior',
    mp: 40,
    dl: 13,
    clock: 6,
    exemplo: 'sentir pensamentos, dissipar maldição, mudar o clima por um tempo',
  },
  {
    id: 'extreme',
    nome: 'Extrema',
    mp: 50,
    dl: 16,
    clock: 8,
    exemplo: 'enfraquecer uma divindade, evitar uma catástrofe',
  },
]

/** Área: o multiplicador do MP (p. 119). */
export const AREAS: { id: Area; nome: string; vezes: number; exemplo: string }[] = [
  {
    id: 'individual',
    nome: 'Individual',
    vezes: 1,
    exemplo: 'uma criatura do tamanho de uma pessoa, um objeto',
  },
  {
    id: 'small',
    nome: 'Pequena',
    vezes: 2,
    exemplo: 'algumas pessoas, uma criatura grande, um cômodo, uma casa',
  },
  {
    id: 'large',
    nome: 'Grande',
    vezes: 3,
    exemplo: 'uma multidão, um bosque, um galeão, uma criatura gigante',
  },
  { id: 'huge', nome: 'Enorme', vezes: 4, exemplo: 'uma fortaleza, um lago, uma aldeia' },
]

/** As disciplinas que o personagem pode usar em Rituals. */
export const disciplinasDaFicha = (d: DadosFu) =>
  DISCIPLINAS.filter((x) => (x.skill ? slTotal(d, x.skill) > 0 : fazRituals(d)))

/** O custo, a Difficulty e o Clock do Ritual. */
export function contaDoRitual(potencia: Potencia, area: Area, ingrediente: boolean) {
  const p = POTENCIAS.find((x) => x.id === potencia)!
  const a = AREAS.find((x) => x.id === area)!
  const cheio = p.mp * a.vezes
  return {
    mp: ingrediente ? Math.floor(cheio / 2) : cheio,
    cheio,
    dl: p.dl,
    clock: p.clock,
    potencia: p,
    area: a,
  }
}
