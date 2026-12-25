import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { ADMIN, chaveDaAdministracao, usePaginas, type PaginaDe } from './moderacao'

interface Total {
  total: number
  newThisWeek: number
}

export interface DiaDeCrescimento {
  /** "2026-12-25", no fuso de Brasília. */
  date: string
  accounts: number
  campaigns: number
}

/** Em bytes; null quando não deu para medir. */
export interface Uso {
  used: number | null
  limit: number | null
}

export interface VisaoGeral {
  accounts: Total
  campaigns: Total
  characters: Total
  /** Pessoas que entraram nos últimos 7 e 30 dias. */
  active7: number
  active30: number
  /** Um por dia, desde a primeira conta. */
  growth: DiaDeCrescimento[]
  systems: { system: string; name: string; campaigns: number; workshopItems: number }[]
  usage: { database: Uso; images: Uso; music: Uso; disk: Uso; memory: Uso }
  backup: { at: string; ok: boolean; step: string | null } | null
  errors: { at: string; message: string; source: string; count: number }[]
  serverSince: string
}

export interface Bloqueio {
  since: string
  /** null: banida, sem prazo. */
  until: string | null
  reason: string
}

export interface Conta {
  id: string
  name: string
  nick: string
  email: string
  avatarUrl: string | null
  createdAt: string
  lastSeenAt: string | null
  isAdmin: boolean
  /** Campanhas em que é mestre, e quantos jogadores elas têm. */
  gmCampaigns: number
  affectedPlayers: number
  block: Bloqueio | null
}

export interface AvisoDaAdministracao {
  id: string
  title: string
  text: string
  publishAt: string
  /** null: agendado. */
  publishedAt: string | null
  removedAt: string | null
  /** Quantos leram, de quantas contas. */
  reads: number
  audience: number
}

export interface AvisoEscrito {
  title: string
  text: string
  /** null: publica agora. */
  publishAt: string | null
}

export const MOTIVO_MAXIMO_DO_BLOQUEIO = 500
export const DIAS_MAXIMOS_DE_SUSPENSAO = 365
export const TITULO_MAXIMO_DO_AVISO = 80
export const TEXTO_MAXIMO_DO_AVISO = 1000

export const useVisaoGeral = () =>
  useQuery({
    queryKey: [...chaveDaAdministracao, 'visao-geral'],
    queryFn: ({ signal }) => api<VisaoGeral>(`${ADMIN}/overview`, { signal }),
  })

export const useContas = (busca: string, soBloqueadas: boolean) =>
  useInfiniteQuery({
    queryKey: [...chaveDaAdministracao, 'contas', busca, soBloqueadas],
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ page: String(pageParam) })
      if (busca) query.set('search', busca)
      if (soBloqueadas) query.set('blocked', 'true')
      return api<PaginaDe<Conta>>(`${ADMIN}/accounts?${query}`, { signal })
    },
    initialPageParam: 1,
    getNextPageParam: (ultima, todas) => (ultima.hasMore ? todas.length + 1 : undefined),
  })

/** `days` null bane, sem prazo. */
export const bloquearConta = (id: string, days: number | null, reason: string) =>
  api<void>(`${ADMIN}/accounts/${id}/block`, {
    method: 'POST',
    body: { days, reason: reason.trim() },
  })

export const desbloquearConta = (id: string) =>
  api<void>(`${ADMIN}/accounts/${id}/block`, { method: 'DELETE' })

export const useAvisosDaAdministracao = () =>
  usePaginas<AvisoDaAdministracao>('avisos', 'announcements?')

/** Sem `id`, um aviso novo. */
export const salvarAviso = (aviso: AvisoEscrito, id?: string) =>
  api<void>(`${ADMIN}/announcements${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: { ...aviso, title: aviso.title.trim(), text: aviso.text.trim() },
  })

export const retirarAviso = (id: string) =>
  api<void>(`${ADMIN}/announcements/${id}`, { method: 'DELETE' })

/** Um aviso como qualquer pessoa vê. */
export interface AvisoGeral {
  id: string
  title: string
  text: string
  publishedAt: string
}

const AVISOS = '/api/announcements'
const chaveDosAvisos = ['avisos-gerais'] as const
const chaveDosPendentes = [...chaveDosAvisos, 'pendentes'] as const

/** Os que a pessoa ainda não fechou. */
export const useAvisosPendentes = (ligado: boolean) =>
  useQuery({
    queryKey: chaveDosPendentes,
    queryFn: ({ signal }) => api<AvisoGeral[]>(`${AVISOS}/pending`, { signal }),
    enabled: ligado,
  })

export const useAvisoGeral = (id: string) =>
  useQuery({
    queryKey: [...chaveDosAvisos, id],
    queryFn: ({ signal }) => api<AvisoGeral>(`${AVISOS}/${encodeURIComponent(id)}`, { signal }),
  })

export function useRecarregarAvisosGerais() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: chaveDosAvisos })
}

/** "Entendi": some na hora. Se a API falhar, ele volta na próxima visita. */
export function useLerAviso() {
  const queryClient = useQueryClient()
  return (id: string) => {
    queryClient.setQueryData<AvisoGeral[]>(chaveDosPendentes, (antes) =>
      antes?.filter((a) => a.id !== id),
    )
    api<void>(`${AVISOS}/${id}/read`, { method: 'POST' }).catch(() => undefined)
  }
}
