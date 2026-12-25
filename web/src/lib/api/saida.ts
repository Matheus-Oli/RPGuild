import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Pessoa } from './campanhas'

/** `GET /api/campaigns/{id}/leave-requests` (só o mestre): um pedido de saída pendente. */
export interface PedidoDeSaida {
  id: string
  player: Pessoa
  message: string | null
  createdAt: string
}

export interface FichaNaPrevia {
  id: string
  name: string
  portraitUrl: string | null
  /** Personagem pronto: ao apagar a conta, volta para o mestre. */
  isReady: boolean
  updatedAt: string
}

/** `GET /api/campaigns/{id}/members/{userId}/removal-preview`: o que decidir ao remover. */
export interface PreviaDaRemocao {
  player: Pessoa
  pendingLeaveRequest: { id: string; message: string | null; createdAt: string } | null
  characters: FichaNaPrevia[]
  documents: number
  upcomingSessions: number
}

export type DestinoDaFicha = 'npc' | 'delete'
export type DestinoDosDocumentos = 'transfer' | 'delete'

export interface Remocao {
  characters: { id: string; action: DestinoDaFicha }[]
  documents: DestinoDosDocumentos
}

export const chaveDosPedidosDeSaida = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'saidas'] as const

export function usePedidosDeSaida(campanhaId: string, ativo: boolean) {
  return useQuery({
    queryKey: chaveDosPedidosDeSaida(campanhaId),
    queryFn: ({ signal }) =>
      api<PedidoDeSaida[]>(`/api/campaigns/${campanhaId}/leave-requests`, { signal }),
    enabled: ativo,
    refetchOnWindowFocus: true,
  })
}

export function solicitarSaida(campanhaId: string, message: string | null) {
  return api<{ id: string; message: string | null; createdAt: string }>(
    `/api/campaigns/${campanhaId}/leave-requests`,
    { method: 'POST', body: { message } },
  )
}

export function cancelarPedidoDeSaida(campanhaId: string, pedidoId: string): Promise<void> {
  return api<void>(`/api/campaigns/${campanhaId}/leave-requests/${pedidoId}`, {
    method: 'DELETE',
  })
}

export function recusarPedidoDeSaida(
  campanhaId: string,
  pedidoId: string,
  reason: string | null,
): Promise<void> {
  return api<void>(`/api/campaigns/${campanhaId}/leave-requests/${pedidoId}/decline`, {
    method: 'POST',
    body: { reason },
  })
}

export function previaDaRemocao(campanhaId: string, userId: string): Promise<PreviaDaRemocao> {
  return api<PreviaDaRemocao>(`/api/campaigns/${campanhaId}/members/${userId}/removal-preview`)
}

export function removerJogador(
  campanhaId: string,
  userId: string,
  remocao: Remocao,
): Promise<void> {
  return api<void>(`/api/campaigns/${campanhaId}/members/${userId}/removal`, {
    method: 'POST',
    body: remocao,
  })
}
