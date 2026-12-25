import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { chaveDaCampanha } from './campanhas'
import { api } from './client'

export type TipoDeCriacao =
  | 'weapon'
  | 'spell'
  | 'skill'
  | 'item'
  | 'occupation'
  | 'feat'
  | 'species'
  | 'background'
  | 'armor'
  | 'shield'
  | 'accessory'
  | 'heroic'
  | 'class'
  | 'subclass'

/** Uma criação própria do mestre na campanha (`GET /api/campaigns/{id}/homebrew`). */
export interface Criacao {
  id: string
  type: TipoDeCriacao
  name: string
  /** Sem id nem nome; quem lê é o `homebrew.ts` de cada sistema. */
  data: Record<string, unknown>
  /** Os jogadores veem (para eles, a API só manda as liberadas). */
  visible: boolean
  updatedAt: string
}

export interface CriacaoSalva {
  name: string
  data: Record<string, unknown>
}

/** O que entra na ficha, e em que lista do `data` ("inventory.items"). O id de cada item é novo. */
export interface ParteDaCriacao {
  list: string
  data: Record<string, unknown>
}

/** O maior nome que a API aceita. */
export const NOME_MAXIMO_DA_CRIACAO = 80

const url = (campanhaId: string) => `/api/campaigns/${campanhaId}/homebrew`

const chaveDoHomebrew = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'homebrew'] as const

/** As criações da campanha, ao vivo (`HomebrewChanged` e a volta da conexão buscam de novo). */
export function useHomebrew(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDoHomebrew(campanhaId) })
  useEventoDaCampanha('HomebrewChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDoHomebrew(campanhaId),
    queryFn: ({ signal }) => api<Criacao[]>(url(campanhaId), { signal }),
    enabled: ligado,
  })
}

/** Busca a lista de novo na hora, sem esperar o aviso do servidor. */
export function useRecarregarHomebrew(campanhaId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: chaveDoHomebrew(campanhaId) })
}

export const criarCriacao = (campanhaId: string, tipo: TipoDeCriacao, c: CriacaoSalva) =>
  api<Criacao>(url(campanhaId), { method: 'POST', body: { type: tipo, ...c } })

export const editarCriacao = (campanhaId: string, id: string, c: CriacaoSalva) =>
  api<Criacao>(`${url(campanhaId)}/${id}`, { method: 'PUT', body: c })

export const liberarCriacao = (campanhaId: string, id: string, visible: boolean) =>
  api<Criacao>(`${url(campanhaId)}/${id}/visibility`, { method: 'PUT', body: { visible } })

/** No Call of Cthulhu não precisa das partes: a criação já tem o formato da lista da ficha. */
export const darCriacao = (
  campanhaId: string,
  id: string,
  characterId: string,
  entries?: ParteDaCriacao[],
) => api<void>(`${url(campanhaId)}/${id}/give`, { method: 'POST', body: { characterId, entries } })

export const apagarCriacao = (campanhaId: string, id: string) =>
  api<void>(`${url(campanhaId)}/${id}`, { method: 'DELETE' })
