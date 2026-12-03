import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Pessoa, type RespostaDaSessao } from './campanhas'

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

export const chaveDasSessoes = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'sessoes'] as const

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
