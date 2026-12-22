import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

export type TipoDeEsfera = 'mnemosphere' | 'hoplosphere'

/** Uma tecnosfera do baú do grupo (`GET /api/campaigns/{id}/technospheres`). */
export interface EsferaDoBau {
  id: string
  kind: TipoDeEsfera
  name: string
  /** Mnemosfera: `{classCatalog, skills, heroic, notes}`. Hoplosfera: `{catalog, notes}`. */
  data: Record<string, unknown>
  updatedAt: string
}

/** Corpo do `POST` e do `PUT` (só o mestre; `kind` só vale na criação). */
export interface EsferaSalva {
  kind: TipoDeEsfera
  name: string
  data: Record<string, unknown>
}

export const chaveDoBau = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'tecnosferas'] as const

/** O baú de tecnosferas da campanha, ao vivo (`TechnospheresChanged` e a volta da conexão buscam de novo). */
export function useBauDeTecnosferas(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () => void queryClient.invalidateQueries({ queryKey: chaveDoBau(campanhaId) })
  useEventoDaCampanha('TechnospheresChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDoBau(campanhaId),
    queryFn: ({ signal }) =>
      api<EsferaDoBau[]>(`/api/campaigns/${campanhaId}/technospheres`, { signal }),
    enabled: ligado,
  })
}

export const criarEsfera = (campanhaId: string, e: EsferaSalva) =>
  api<EsferaDoBau>(`/api/campaigns/${campanhaId}/technospheres`, { method: 'POST', body: e })

export const apagarEsfera = (campanhaId: string, id: string) =>
  api<void>(`/api/campaigns/${campanhaId}/technospheres/${id}`, { method: 'DELETE' })

/** Do baú para a ficha (o mestre, qualquer ficha de jogador; o jogador, só a própria). */
export const pegarEsfera = (campanhaId: string, id: string, characterId: string) =>
  api<void>(`/api/campaigns/${campanhaId}/technospheres/${id}/take`, {
    method: 'POST',
    body: { characterId },
  })

/** Da ficha para o baú (`sphereId` = o id da esfera na ficha). */
export const guardarEsfera = (campanhaId: string, characterId: string, sphereId: string) =>
  api<void>(`/api/campaigns/${campanhaId}/technospheres/store`, {
    method: 'POST',
    body: { characterId, sphereId },
  })
