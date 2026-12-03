import { keepPreviousData, useQuery, type QueryClient } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Pessoa, type RespostaDaSessao } from './campanhas'
import { isApiError } from './problem'

export type StatusDaSessao = 'scheduled' | 'canceled'

/** Um convidado da sessão com a resposta e o motivo (a API nunca manda e-mail). */
export interface ConvidadoDaSessao extends Pessoa {
  status: RespostaDaSessao
  reason: string | null
  respondedAt: string | null
}

/** Outra sessão de quem pede que se sobrepõe a esta. */
export interface ConflitoDaSessao {
  id: string
  title: string
  campaignName: string
  start: string
  end: string
}

/** A sessão (o mesmo formato do detalhe e das listas), calculada para quem pede. */
export interface Sessao {
  id: string
  campaign: { id: string; name: string }
  title: string
  description: string | null
  summary: string | null
  start: string
  end: string
  durationMin: number
  status: StatusDaSessao
  isPast: boolean
  gm: Pessoa
  isGm: boolean
  myResponse: { status: RespostaDaSessao; reason: string | null } | null
  canRespond: boolean
  conflictsWith: ConflitoDaSessao[]
  invitees: ConvidadoDaSessao[]
  responseCounts: { going: number; maybe: number; notGoing: number; pending: number }
}

/** O corpo do `POST /api/campaigns/{id}/sessions`. */
export interface NovaSessao {
  title: string
  description: string | null
  summary?: string | null
  /** ISO 8601 com o offset do navegador ("2026-12-06T20:00:00-03:00"). */
  start: string
  durationMin: number
  invitees: string[]
}

/** O corpo do `PUT /api/sessions/{id}`: os convidados mudam em `mudarConvidados`. */
export type DadosDaSessao = Omit<NovaSessao, 'invitees'>

/** A resposta do convidado no `PATCH /api/sessions/{id}/invite`. */
export type MinhaResposta = Exclude<RespostaDaSessao, 'pending'>

export const chaveDasSessoes = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'sessoes'] as const

/** Tudo da Agenda: os meses e o detalhe das sessões abertas no painel. */
export const chaveDaAgenda = ['agenda'] as const
export const chaveDoMes = (de: string, ate: string) => [...chaveDaAgenda, 'mes', de, ate] as const
export const chaveDaSessao = (id: string) => [...chaveDaAgenda, 'sessao', id] as const

/** Depois de criar, editar, cancelar ou responder: a agenda e a campanha (sessões e detalhe). */
export function invalidarSessoes(queryClient: QueryClient, campanhaId: string) {
  void queryClient.invalidateQueries({ queryKey: chaveDaAgenda })
  void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanhaId) })
}

/**
 * `GET /api/sessions?from=&to=`: as sessões em que a pessoa é mestre ou convidada que se sobrepõem
 * ao intervalo (no máximo 62 dias). Enquanto o mês novo chega, fica o anterior na tela.
 */
export function useAgenda(de: Date, ate: Date) {
  const from = de.toISOString()
  const to = ate.toISOString()
  return useQuery({
    queryKey: chaveDoMes(from, to),
    queryFn: ({ signal }) =>
      api<Sessao[]>(
        `/api/sessions?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        { signal },
      ),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  })
}

/** `GET /api/sessions/{id}`: o detalhe, inclusive da cancelada (404 não tenta de novo). */
export function useSessao(id: string | null, inicial?: Sessao) {
  return useQuery({
    queryKey: chaveDaSessao(id ?? ''),
    queryFn: ({ signal }) => api<Sessao>(`/api/sessions/${id}`, { signal }),
    enabled: !!id,
    placeholderData: inicial,
    refetchOnWindowFocus: true,
  })
}

export const ehNaoEncontrada = (erro: unknown) => isApiError(erro) && erro.status === 404

/** `GET /api/campaigns/{id}/sessions?upcoming=true`: as agendadas que ainda não passaram. */
export function useSessoesDaCampanha(campanhaId: string) {
  return useQuery({
    queryKey: chaveDasSessoes(campanhaId),
    queryFn: ({ signal }) =>
      api<Sessao[]>(`/api/campaigns/${campanhaId}/sessions?upcoming=true`, { signal }),
    refetchOnWindowFocus: true,
  })
}

export function criarSessao(campanhaId: string, dados: NovaSessao): Promise<Sessao> {
  return api<Sessao>(`/api/campaigns/${campanhaId}/sessions`, { method: 'POST', body: dados })
}

export function editarSessao(id: string, dados: DadosDaSessao): Promise<Sessao> {
  return api<Sessao>(`/api/sessions/${id}`, { method: 'PUT', body: dados })
}

/** A lista completa de convidados (a nova; pode ser vazia). */
export function mudarConvidados(id: string, userIds: string[]): Promise<Sessao> {
  return api<Sessao>(`/api/sessions/${id}/invitees`, { method: 'PUT', body: { userIds } })
}

export function cancelarSessao(id: string): Promise<void> {
  return api<void>(`/api/sessions/${id}/cancel`, { method: 'POST' })
}

/** A resposta do convidado (motivo vazio vai como null). */
export function responderSessao(
  id: string,
  status: MinhaResposta,
  reason: string | null,
): Promise<Sessao> {
  return api<Sessao>(`/api/sessions/${id}/invite`, { method: 'PATCH', body: { status, reason } })
}
