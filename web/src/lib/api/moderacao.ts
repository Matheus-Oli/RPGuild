import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { TipoDeCriacao } from './homebrew'
import type { AutorDoItem } from './oficina'

/** Os motivos de uma denúncia; o administrador usa os mesmos para explicar a decisão. */
export type Motivo = 'copy' | 'offensive' | 'spam' | 'other'

export const TEXTO_MAXIMO_DA_DENUNCIA = 500
/** O comentário do administrador e a contestação do autor. */
export const COMENTARIO_MAXIMO = 1000

interface CriacaoBase {
  id: string
  system: string
  type: TipoDeCriacao
  name: string
  data: Record<string, unknown>
}

export interface Denuncia {
  reason: Motivo
  text: string | null
  reporter: AutorDoItem
  createdAt: string
}

/** Uma criação com denúncias abertas. */
export interface CriacaoDenunciada extends CriacaoBase {
  public: boolean
  author: AutorDoItem
  reports: Denuncia[]
}

export interface Contestacao {
  text: string
  createdAt: string
  /** null: esperando a resposta. */
  accepted: boolean | null
  answer: string | null
  answeredAt: string | null
}

/** O que a administração decidiu, com a criação como estava na hora. */
export interface Decisao extends CriacaoBase {
  action: 'ignore' | 'warn' | 'remove'
  /** null quando a denúncia foi ignorada, como o comentário. */
  reason: Motivo | null
  comment: string | null
  author: AutorDoItem | null
  createdAt: string
  appeal: Contestacao | null
}

export interface AcaoDoHistorico {
  id: string
  type:
    | 'report_ignored'
    | 'author_warned'
    | 'item_removed'
    | 'appeal_accepted'
    | 'appeal_denied'
    | 'account_suspended'
    | 'account_banned'
    | 'account_unblocked'
    | 'announcement_published'
    | 'announcement_scheduled'
    | 'announcement_edited'
    | 'announcement_removed'
  /** O nome da criação ou da conta, ou o título do aviso. */
  target: string
  targetNick: string | null
  /** O motivo da decisão; numa suspensão, o prazo ("7d"). */
  reason: string | null
  comment: string | null
  createdAt: string
}

export interface NovaDecisao {
  action: 'ignore' | 'warn' | 'remove'
  reason?: Motivo
  comment?: string
}

export interface PaginaDe<T> {
  items: T[]
  hasMore: boolean
}

export const ADMIN = '/api/admin'
export const chaveDaAdministracao = ['administracao'] as const
const chaveDaDecisao = (id: string) => ['moderacao', id] as const

export const denunciarItem = (codigo: string, reason: Motivo, text: string) =>
  api<void>(`/api/workshop/link/${encodeURIComponent(codigo)}/report`, {
    method: 'POST',
    body: { reason, text: text.trim() || null },
  })

/** A decisão sobre uma criação minha. */
export const useDecisao = (id: string) =>
  useQuery({
    queryKey: chaveDaDecisao(id),
    queryFn: ({ signal }) => api<Decisao>(`/api/moderation/${encodeURIComponent(id)}`, { signal }),
  })

export function useContestar(id: string) {
  const queryClient = useQueryClient()
  return async (text: string) => {
    const decisao = await api<Decisao>(`/api/moderation/${encodeURIComponent(id)}/appeal`, {
      method: 'POST',
      body: { text },
    })
    queryClient.setQueryData(chaveDaDecisao(id), decisao)
  }
}

export const useDenunciasAbertas = () =>
  useQuery({
    queryKey: [...chaveDaAdministracao, 'abertas'],
    queryFn: ({ signal }) => api<CriacaoDenunciada[]>(`${ADMIN}/reports`, { signal }),
  })

export const usePaginas = <T>(chave: string, caminho: string, ligado = true) =>
  useInfiniteQuery({
    queryKey: [...chaveDaAdministracao, chave],
    queryFn: ({ pageParam, signal }) =>
      api<PaginaDe<T>>(`${ADMIN}/${caminho}page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: (ultima, todas) => (ultima.hasMore ? todas.length + 1 : undefined),
    enabled: ligado,
  })

/** As contestações esperando a minha resposta. */
export const useContestacoes = () => usePaginas<Decisao>('contestacoes', 'decisions?appealed=true&')

export const useResolvidas = (ligado: boolean) =>
  usePaginas<Decisao>('resolvidas', 'decisions?', ligado)

export const useHistorico = () => usePaginas<AcaoDoHistorico>('historico', 'history?')

export function useRecarregarAdministracao() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: chaveDaAdministracao })
}

/** O e-mail que o autor vai receber, sem mandar nada. */
export const verEmail = (itemId: string, decisao: NovaDecisao) =>
  api<{ subject: string; text: string }>(`${ADMIN}/reports/${itemId}/preview`, {
    method: 'POST',
    body: decisao,
  })

export const decidir = (itemId: string, decisao: NovaDecisao) =>
  api<void>(`${ADMIN}/reports/${itemId}/decision`, { method: 'POST', body: decisao })

export const responderContestacao = (decisaoId: string, accepted: boolean, comment: string) =>
  api<void>(`${ADMIN}/decisions/${decisaoId}/appeal-answer`, {
    method: 'POST',
    body: { accepted, comment: comment.trim() || null },
  })

export const linkDaDecisao = (id: string) => `/moderacao/${id}`
