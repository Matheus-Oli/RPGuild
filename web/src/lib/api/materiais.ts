import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import type { ItemDoInventario } from '@/features/fichas/sistemas/fu/dados'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

/** Um material do estoque da campanha de Fabula Ultima (`GET /api/campaigns/{id}/materials`). */
export interface MaterialDoEstoque {
  id: string
  name: string
  unitValue: number
  quantity: number
  note: string
  updatedAt: string
}

/** Corpo do `POST` e do `PUT` (só o mestre). */
export interface MaterialSalvo {
  name: string
  unitValue: number
  quantity: number
  note: string
}

export type Artesao = 'npc' | 'artifact' | 'pc'
export type SituacaoDoPedido = 'pending' | 'approved' | 'rejected'

export interface MaterialUsado {
  id: string
  name: string
  unitValue: number
  quantity: number
}

/** Um pedido de fabricação de item raro (`GET /api/campaigns/{id}/crafting-requests`). */
export interface PedidoDeFabricacao {
  id: string
  characterId: string
  characterName: string
  ownerName: string
  itemName: string
  cost: number
  crafterKind: Artesao
  crafterNote: string
  fee: number
  materials: MaterialUsado[]
  items: ItemDoInventario[]
  note: string
  status: SituacaoDoPedido
  decisionNote: string
  createdAt: string
  decidedAt: string | null
}

/** Corpo do `POST /api/characters/{id}/crafting-requests` (só o dono da ficha). */
export interface PedidoNovo {
  crafterKind: Artesao
  crafterNote: string
  materials: { id: string; quantity: number }[]
  items: ItemDoInventario[]
  note: string
}

export const chaveDoEstoque = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'materiais'] as const
export const chaveDosPedidos = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'fabricacao'] as const

/** O estoque de materiais da campanha, ao vivo (`MaterialsChanged` e a volta da conexão buscam de novo). */
export function useEstoqueDeMateriais(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDoEstoque(campanhaId) })
  useEventoDaCampanha('MaterialsChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDoEstoque(campanhaId),
    queryFn: ({ signal }) =>
      api<MaterialDoEstoque[]>(`/api/campaigns/${campanhaId}/materials`, { signal }),
    enabled: ligado,
  })
}

/** Os pedidos de fabricação, ao vivo: o mestre recebe todos; o jogador, os dele. */
export function usePedidosDeFabricacao(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDosPedidos(campanhaId) })
  useEventoDaCampanha('CraftingRequestChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDosPedidos(campanhaId),
    queryFn: ({ signal }) =>
      api<PedidoDeFabricacao[]>(`/api/campaigns/${campanhaId}/crafting-requests`, { signal }),
    enabled: ligado,
  })
}

export const criarMaterial = (campanhaId: string, m: MaterialSalvo) =>
  api<MaterialDoEstoque>(`/api/campaigns/${campanhaId}/materials`, { method: 'POST', body: m })

export const editarMaterial = (campanhaId: string, id: string, m: MaterialSalvo) =>
  api<MaterialDoEstoque>(`/api/campaigns/${campanhaId}/materials/${id}`, {
    method: 'PUT',
    body: m,
  })

export const apagarMaterial = (campanhaId: string, id: string) =>
  api<void>(`/api/campaigns/${campanhaId}/materials/${id}`, { method: 'DELETE' })

/** O mestre passa unidades do estoque para a ficha de um jogador. */
export const darMaterial = (
  campanhaId: string,
  id: string,
  characterId: string,
  quantity: number,
) =>
  api<void>(`/api/campaigns/${campanhaId}/materials/${id}/give`, {
    method: 'POST',
    body: { characterId, quantity },
  })

/** O mestre recolhe unidades de um material da ficha de um jogador para o estoque. */
export const recolherMaterial = (
  campanhaId: string,
  characterId: string,
  materialId: string,
  quantity: number,
) =>
  api<void>(`/api/campaigns/${campanhaId}/materials/take`, {
    method: 'POST',
    body: { characterId, materialId, quantity },
  })

export const pedirFabricacao = (fichaId: string, pedido: PedidoNovo) =>
  api<PedidoDeFabricacao>(`/api/characters/${fichaId}/crafting-requests`, {
    method: 'POST',
    body: pedido,
  })

export const aprovarFabricacao = (campanhaId: string, pedidoId: string) =>
  api<void>(`/api/campaigns/${campanhaId}/crafting-requests/${pedidoId}/approve`, {
    method: 'POST',
  })

export const recusarFabricacao = (campanhaId: string, pedidoId: string, note: string) =>
  api<void>(`/api/campaigns/${campanhaId}/crafting-requests/${pedidoId}/reject`, {
    method: 'POST',
    body: { note },
  })

export const cancelarFabricacao = (campanhaId: string, pedidoId: string) =>
  api<void>(`/api/campaigns/${campanhaId}/crafting-requests/${pedidoId}`, { method: 'DELETE' })
