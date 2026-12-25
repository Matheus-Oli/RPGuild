import { lerCusto } from '@/features/fichas/sistemas/coc/combate'
import { nomeDaOpcao } from '@/features/fichas/sistemas/coc/criacao/estado'
import {
  esquemaDaArma,
  esquemaDeOutraPericia,
  esquemaDoFeitico,
  esquemaDoPertence,
} from '@/features/fichas/sistemas/coc/dados'
import {
  idDaSugestao,
  lerOcupacao,
  sugestaoDaCriacao,
  type DadosDaOcupacao,
} from '@/features/fichas/sistemas/coc/homebrew'
import type { OpcaoDePericia } from '@/features/fichas/sistemas/coc/ocupacoes'
import { formulaValida } from '@/features/rolagens/formula'
import { CamposDaOcupacao, type FormDaOcupacao } from './CamposDaOcupacao'
import {
  CamposDaArma,
  CamposDaMagia,
  CamposDaPericia,
  CamposDoItem,
  type FormDaArma,
  type FormDaMagia,
  type FormDaPericia,
  type FormDoItem,
} from './CamposSimples'
import { foraDaFaixa, lerInteiro, type Formulario } from './tipos'

/** O que cada tipo de criação lê, confere e grava; os campos na tela ficam nos `Campos…`. */

const paraTexto = (n: number | null) => (n === null ? '' : String(n))

export const FORMULARIO_DA_ARMA: Formulario<FormDaArma> = {
  ler: (data) => {
    const a = esquemaDaArma.parse(data ?? { damage: '1d6', db: 'full' })
    return {
      ...a,
      capacity: paraTexto(a.capacity),
      malfunction: paraTexto(a.malfunction),
    }
  },
  validar: (f) => {
    const danos = f.damage.split('/')
    return {
      damage:
        danos.every(formulaValida) && [1, 3].includes(danos.length)
          ? undefined
          : 'Use dados e números, como 1d8+1.',
      capacity: foraDaFaixa(lerInteiro(f.capacity), 1, 9999)
        ? 'Um número, a partir de 1.'
        : undefined,
      malfunction: foraDaFaixa(lerInteiro(f.malfunction), 1, 100)
        ? 'Um número de 1 a 100.'
        : undefined,
    }
  },
  montar: (f, pericias) => ({
    skill: f.skill,
    skillBase:
      pericias.map(sugestaoDaCriacao).find((s) => idDaSugestao(s) === f.skill)?.base ?? null,
    damage: f.damage.trim(),
    db: f.db,
    impale: f.impale,
    range: f.range.trim(),
    attacks: f.attacks.trim() || '1',
    capacity: lerInteiro(f.capacity),
    malfunction: lerInteiro(f.malfunction),
    notes: f.notes.trim(),
  }),
  Campos: CamposDaArma,
}

const erroDoCusto = (texto: string) =>
  lerCusto(texto) ? undefined : 'Um número ou dado, como 8 ou 1d6.'

export const FORMULARIO_DA_MAGIA: Formulario<FormDaMagia> = {
  ler: (data) => esquemaDoFeitico.parse(data ?? {}),
  validar: (f) => ({ mp: erroDoCusto(f.mp), san: erroDoCusto(f.san), pow: erroDoCusto(f.pow) }),
  montar: (f) => ({
    mp: f.mp.trim(),
    san: f.san.trim(),
    pow: f.pow.trim(),
    castingTime: f.castingTime.trim(),
    summary: f.summary.trim(),
    notes: f.notes.trim(),
  }),
  Campos: CamposDaMagia,
}

export const FORMULARIO_DA_PERICIA: Formulario<FormDaPericia> = {
  ler: (data) => {
    const p = esquemaDeOutraPericia.parse(data ?? {})
    return { group: p.group, base: String(p.base) }
  },
  validar: (f) => {
    const base = lerInteiro(f.base)
    return {
      base: base === null || foraDaFaixa(base, 0, 99) ? 'Um número de 0 a 99.' : undefined,
    }
  },
  montar: (f) => ({ group: f.group, base: lerInteiro(f.base) }),
  Campos: CamposDaPericia,
}

export const FORMULARIO_DO_ITEM: Formulario<FormDoItem> = {
  ler: (data) => ({ notes: esquemaDoPertence.parse(data ?? {}).notes }),
  validar: () => ({}),
  montar: (f) => ({ notes: f.notes.trim() }),
  Campos: CamposDoItem,
}

function erroDasVagas(vagas: OpcaoDePericia[][]) {
  if (!vagas.length) return 'Adicione pelo menos uma perícia.'
  // Duas vagas fixas iguais travariam a criação; "Língua (qualquer)" pode repetir.
  const fixas = vagas.flatMap((v) => (v.length === 1 && !v[0].endsWith(':') ? v : []))
  const repetida = fixas.find((o, i) => fixas.indexOf(o) !== i)
  return repetida && `${nomeDaOpcao(repetida)} aparece duas vezes.`
}

const NOVA: DadosDaOcupacao = {
  summary: '',
  credit: { min: 9, max: 30 },
  points: { oneOf: [] },
  slots: Array.from({ length: 8 }, () => ({ options: [] })),
  skills: [],
}

export const FORMULARIO_DA_OCUPACAO: Formulario<FormDaOcupacao> = {
  ler: (data) => {
    const d = data ? lerOcupacao(data) : NOVA
    return {
      summary: d.summary,
      creditoMin: String(d.credit.min),
      creditoMax: String(d.credit.max),
      soEdu: !d.points.oneOf.length,
      umaEntre: d.points.oneOf,
      vagas: d.slots.map((s) => s.options),
      copiadas: d.skills,
    }
  },
  validar: (f) => {
    const min = lerInteiro(f.creditoMin)
    const max = lerInteiro(f.creditoMax)
    const invalido = (n: number | null) => n === null || !(n >= 0 && n <= 99)
    return {
      creditoMin: invalido(min) ? 'Um número de 0 a 99.' : undefined,
      creditoMax: invalido(max)
        ? 'Um número de 0 a 99.'
        : min !== null && max! < min
          ? 'O máximo não pode ser menor que o mínimo.'
          : undefined,
      umaEntre:
        !f.soEdu && !f.umaEntre.length ? 'Marque pelo menos uma característica.' : undefined,
      vagas: erroDasVagas(f.vagas),
    }
  },
  montar: (f, pericias) => {
    const usadas = new Set(f.vagas.flat())
    const daCampanha = pericias.map(sugestaoDaCriacao).map((s) => ({
      group: s.grupo,
      name: s.nome,
      base: s.base,
    }))
    const id = (s: (typeof daCampanha)[number]) => `${s.group}:${s.name}` as const
    const atuais = new Set(daCampanha.map(id))
    return {
      summary: f.summary.trim(),
      credit: { min: lerInteiro(f.creditoMin), max: lerInteiro(f.creditoMax) },
      points: { oneOf: f.soEdu ? [] : f.umaEntre },
      slots: f.vagas.map((options) => ({ options })),
      skills: [...daCampanha, ...f.copiadas.filter((s) => !atuais.has(id(s)))].filter((s) =>
        usadas.has(id(s)),
      ),
    }
  },
  Campos: CamposDaOcupacao,
}
