import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

/** Um item que o mestre deixou disponível na campanha de D&D (`GET /api/campaigns/{id}/items`). */
export interface ItemDaCampanha {
  id: string
  name: string
  /** O item no formato do inventário da ficha (sem id): `{ ref?, baseRef?, name, qty, weight, notes }`. */
  data: Record<string, unknown>
  updatedAt: string
}

/** Corpo do `POST` e do `PUT` (só o mestre). */
export interface ItemDaCampanhaSalvo {
  name: string
  data: Record<string, unknown>
}

export const chaveDosItensDaCampanha = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'itens'] as const

/** Os itens da campanha, ao vivo (`CampaignItemsChanged` e a volta da conexão buscam de novo). */
export function useItensDaCampanha(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDosItensDaCampanha(campanhaId) })
  useEventoDaCampanha('CampaignItemsChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDosItensDaCampanha(campanhaId),
    queryFn: ({ signal }) =>
      api<ItemDaCampanha[]>(`/api/campaigns/${campanhaId}/items`, { signal }),
    enabled: ligado,
  })
}

export const criarItemDaCampanha = (campanhaId: string, i: ItemDaCampanhaSalvo) =>
  api<ItemDaCampanha>(`/api/campaigns/${campanhaId}/items`, { method: 'POST', body: i })

export const editarItemDaCampanha = (campanhaId: string, id: string, i: ItemDaCampanhaSalvo) =>
  api<ItemDaCampanha>(`/api/campaigns/${campanhaId}/items/${id}`, { method: 'PUT', body: i })

export const apagarItemDaCampanha = (campanhaId: string, id: string) =>
  api<void>(`/api/campaigns/${campanhaId}/items/${id}`, { method: 'DELETE' })
