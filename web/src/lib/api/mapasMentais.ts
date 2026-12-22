import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { chaveDaCampanha } from './campanhas'
import { api } from './client'

/** O item central, que todo mapa mental tem e ninguém apaga. */
export const RAIZ = 'root'

export interface NoDoMapaMental {
  id: string
  /** Null só na raiz. */
  parentId: string | null
  /** A posição entre os irmãos (fracionada, menor primeiro). */
  order: number
  text: string
  /** 0 (esquerda) ou 1 (direita), só nos filhos da raiz. */
  side: 0 | 1 | null
  /** A chave da cor (ver `cores.ts`). Null: sem cor. */
  color: string | null
}

interface Ponto {
  x: number
  y: number
}

/** Uma seta entre dois itens quaisquer. */
export interface LigacaoDoMapaMental {
  id: string
  from: string
  to: string
  label: string
  bidirectional: boolean
  delta1: Ponto | null
  delta2: Ponto | null
}

/** O cartão da lista (`GET /api/campaigns/{id}/mind-maps`). */
export interface MapaMentalNaLista {
  id: string
  name: string
  /** Travado pelo mestre: os jogadores só leem. */
  locked: boolean
  nodeCount: number
  /** Os textos dos primeiros ramos. */
  branches: string[]
  updatedAt: string
}

export interface MapaMental {
  id: string
  campaignId: string
  name: string
  locked: boolean
  version: number
  nodes: NoDoMapaMental[]
  links: LigacaoDoMapaMental[]
}

/** O que uma mudança fez no mapa: vale a partir da versão anterior. */
export interface MudancaDoMapaMental {
  version: number
  nodes: NoDoMapaMental[]
  links: LigacaoDoMapaMental[]
  removed: string[]
}

export const NOME_MAXIMO = 80
export const TEXTO_MAXIMO = 500

const base = (campanhaId: string) => `/api/campaigns/${campanhaId}/mind-maps`

export const chaveDosMapasMentais = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'mapas-mentais'] as const

export const chaveDoMapaMental = (campanhaId: string, mapaId: string) =>
  [...chaveDosMapasMentais(campanhaId), mapaId] as const

/** Os mapas mentais da campanha, ao vivo. Use numa tela que abre a campanha no hub. */
export function useMapasMentais(campanhaId: string) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDosMapasMentais(campanhaId), exact: true })
  useEventoDaCampanha('MindMapChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDosMapasMentais(campanhaId),
    queryFn: ({ signal }) => api<MapaMentalNaLista[]>(base(campanhaId), { signal }),
  })
}

/** O mapa inteiro. Sem cache entre visitas: quem abre parte sempre do que está na API. */
export function useMapaMental(campanhaId: string, mapaId: string) {
  return useQuery({
    queryKey: chaveDoMapaMental(campanhaId, mapaId),
    queryFn: ({ signal }) => api<MapaMental>(`${base(campanhaId)}/${mapaId}`, { signal }),
    gcTime: 0,
  })
}

export const criarMapaMental = (campanhaId: string, name: string) =>
  api<MapaMental>(base(campanhaId), { method: 'POST', body: { name } })

/** O nome, qualquer um muda; a trava, só o mestre. */
export const editarMapaMental = (
  campanhaId: string,
  mapaId: string,
  mudanca: { name?: string; locked?: boolean },
) => api<MapaMentalNaLista>(`${base(campanhaId)}/${mapaId}`, { method: 'PATCH', body: mudanca })

export const mudarMapaMental = (
  campanhaId: string,
  mapaId: string,
  mudanca: Omit<MudancaDoMapaMental, 'version'>,
) =>
  api<MudancaDoMapaMental>(`${base(campanhaId)}/${mapaId}/changes`, {
    method: 'POST',
    body: mudanca,
  })

/** Só o mestre. */
export const apagarMapaMental = (campanhaId: string, mapaId: string) =>
  api<void>(`${base(campanhaId)}/${mapaId}`, { method: 'DELETE' })
