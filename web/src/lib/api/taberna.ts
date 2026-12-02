import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useEventoDoSininho, type Notificacao } from '@/lib/tempo-real/sininho'
import { api } from './client'

/** Outra pessoa nas respostas da Taberna (`from`, `to`). Nunca tem e-mail. */
export interface Pessoa {
  userId: string
  name: string
  nick: string
  avatarUrl: string | null
}

/** `GET /api/friends` */
export interface Amigo extends Pessoa {
  campaignsInCommon: number
  friendsSince: string
}

export interface PedidoRecebido {
  id: string
  from: Pessoa
  createdAt: string
}

export interface PedidoEnviado {
  id: string
  to: Pessoa
  createdAt: string
}

/** `GET /api/friends/requests`: só os pendentes, os mais novos primeiro. */
export interface Pedidos {
  received: PedidoRecebido[]
  sent: PedidoEnviado[]
}

export const chaveDaTaberna = ['taberna'] as const
export const chaveDosAmigos = [...chaveDaTaberna, 'amigos'] as const
export const chaveDosPedidos = [...chaveDaTaberna, 'pedidos'] as const

export function useAmigos() {
  return useQuery({
    queryKey: chaveDosAmigos,
    queryFn: ({ signal }) => api<Amigo[]>('/api/friends', { signal }),
    // Remover amigo e cancelar pedido não geram aviso: ao voltar para a janela, busca de novo.
    refetchOnWindowFocus: true,
  })
}

export function usePedidos() {
  return useQuery({
    queryKey: chaveDosPedidos,
    queryFn: ({ signal }) => api<Pedidos>('/api/friends/requests', { signal }),
    refetchOnWindowFocus: true,
  })
}

export function enviarPedido(emailOrNick: string): Promise<PedidoEnviado> {
  return api<PedidoEnviado>('/api/friends/requests', { method: 'POST', body: { emailOrNick } })
}

export function aceitarPedido(id: string): Promise<void> {
  return api<void>(`/api/friends/requests/${id}/accept`, { method: 'POST' })
}

export function recusarPedido(id: string): Promise<void> {
  return api<void>(`/api/friends/requests/${id}/decline`, { method: 'POST' })
}

export function cancelarPedido(id: string): Promise<void> {
  return api<void>(`/api/friends/requests/${id}`, { method: 'DELETE' })
}

export function removerAmigo(userId: string): Promise<void> {
  return api<void>(`/api/friends/${userId}`, { method: 'DELETE' })
}

const AVISOS_DA_TABERNA = new Set([
  'friend_request_received',
  'friend_request_accepted',
  'friend_request_declined',
])

/**
 * Pedido recebido, aceito ou recusado chega pelo sininho: recarrega as listas da Taberna (as da
 * tela aberta buscam na hora; as do cache ficam velhas e buscam ao abrir). Montado nos providers.
 */
export function useTabernaAoVivo() {
  const queryClient = useQueryClient()
  const aoAvisar = useCallback(
    (notificacao: Notificacao) => {
      if (AVISOS_DA_TABERNA.has(notificacao.type)) {
        void queryClient.invalidateQueries({ queryKey: chaveDaTaberna })
      }
    },
    [queryClient],
  )
  useEventoDoSininho('NotificationCreated', aoAvisar)
}
