import { z } from 'zod'
import type { Criacao, TipoDeCriacao } from '@/lib/api/homebrew'
import { novoId } from '../../componentes/edicao'
import { useHomebrewDaCampanha } from '../../homebrew'
import {
  CARACTERISTICAS,
  esquemaDaArma,
  esquemaDeOutraPericia,
  esquemaDoFeitico,
  esquemaDoPertence,
  GRUPOS_DE_PERICIA,
  PERICIAS,
  type Arma,
  type Caracteristica,
  type Feitico,
  type GrupoDePericia,
  type OutraPericia,
  type Pertence,
} from './dados'
import type { FormulaDePontos, Ocupacao, OpcaoDePericia } from './ocupacoes'
import type { SugestaoDePericia } from './textos'
import { useCoc } from './useCoc'

/**
 * As criações próprias da campanha (homebrew) lidas para o Call of Cthulhu. O `data` da arma, do
 * feitiço, da perícia e do item é o mesmo da lista da ficha: copiar é dar um id novo. A ocupação tem
 * formato próprio e vira a `Ocupacao` do assistente.
 */

const comoItem = (c: Criacao) => ({ ...c.data, id: novoId(), name: c.name })

export const armaDaCriacao = (c: Criacao): Arma => esquemaDaArma.parse(comoItem(c))
export const feiticoDaCriacao = (c: Criacao): Feitico => esquemaDoFeitico.parse(comoItem(c))
export const periciaDaCriacao = (c: Criacao): OutraPericia =>
  esquemaDeOutraPericia.parse(comoItem(c))
export const itemDaCriacao = (c: Criacao): Pertence => esquemaDoPertence.parse(comoItem(c))

/** A perícia como sugestão do livro (grupo, nome e base), para as contas da criação. */
export function sugestaoDaCriacao(c: Criacao): SugestaoDePericia {
  const { group, name, base } = periciaDaCriacao(c)
  return { grupo: group, nome: name, base }
}

/** As perícias entre as criações da campanha. */
export const sugestoesDaCampanha = (criacoes: Criacao[]) =>
  criacoes.filter((c) => c.type === 'skill').map(sugestaoDaCriacao)

/** O id da perícia nas vagas e nos pontos da criação (`grupo:Nome`). */
export const idDaSugestao = (s: SugestaoDePericia) => `${s.grupo}:${s.nome}` as const

const FORA_DAS_VAGAS = ['creditRating', 'cthulhuMythos']

function ehOpcao(texto: string): texto is OpcaoDePericia {
  const i = texto.indexOf(':')
  return i < 0
    ? PERICIAS.some((p) => p.key === texto) && !FORA_DAS_VAGAS.includes(texto)
    : (GRUPOS_DE_PERICIA as readonly string[]).includes(texto.slice(0, i))
}

const credito = z.number().int().min(0).max(99)

const esquemaDaOcupacao = z.object({
  summary: z.string().catch(''),
  credit: z.object({ min: credito, max: credito }).catch({ min: 0, max: 99 }),
  points: z
    .object({
      /** EDU × 4, ou EDU × 2 mais a maior destas × 2. */
      oneOf: z.array(z.enum(CARACTERISTICAS)),
    })
    .catch({ oneOf: [] }),
  /** As vagas de perícia; sem opções, é qualquer perícia. */
  slots: z.array(z.object({ options: z.array(z.string()) })).catch([]),
  /** Cópia das perícias da campanha citadas nas vagas: a base vale mesmo com a perícia escondida. */
  skills: z
    .array(
      z.object({
        group: z.enum(GRUPOS_DE_PERICIA),
        name: z.string(),
        base: z.number().int().min(0).max(99),
      }),
    )
    .catch([]),
})

export interface DadosDaOcupacao {
  summary: string
  credit: { min: number; max: number }
  points: { oneOf: Caracteristica[] }
  slots: { options: OpcaoDePericia[] }[]
  skills: { group: GrupoDePericia; name: string; base: number }[]
}

export function lerOcupacao(data: Record<string, unknown>): DadosDaOcupacao {
  const d = esquemaDaOcupacao.parse(data)
  return { ...d, slots: d.slots.map((v) => ({ options: v.options.filter(ehOpcao) })) }
}

export const formulaDaOcupacao = (oneOf: Caracteristica[]): FormulaDePontos =>
  oneOf.length ? { fixas: { edu: 2 }, umaEntre: oneOf } : { fixas: { edu: 4 } }

export function ocupacaoDaCriacao(c: Criacao): Ocupacao {
  const d = lerOcupacao(c.data)
  return {
    id: `campanha:${c.id}`,
    nome: c.name,
    frase: d.summary,
    lovecraftiana: false,
    epoca: 'any',
    credito: d.credit,
    pontos: formulaDaOcupacao(d.points.oneOf),
    vagas: d.slots.map((v) => ({ opcoes: v.options.length ? v.options : 'qualquer' })),
    pericias: d.skills.map((s) => ({ grupo: s.group, nome: s.name, base: s.base })),
  }
}

/** As criações para adicionar na ficha aberta. */
export function useHomebrewDaFicha(tipo: TipoDeCriacao): Criacao[] {
  const { ficha, podeEditar } = useCoc()
  const lista = useHomebrewDaCampanha(ficha.campaignId, tipo)
  return podeEditar ? lista : []
}
