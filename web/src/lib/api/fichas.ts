import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

/** Um item de `GET /api/campaigns/{id}/characters` (a lista nunca traz o conteúdo da ficha). */
export interface FichaDaLista {
  id: string
  name: string
  portraitUrl: string | null
  owner: { userId: string; name: string; nick: string }
  /** A ficha é do mestre (NPC). */
  isNpc: boolean
  updatedAt: string
}

export const chaveDasFichas = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'fichas'] as const

/** Mestre: todas as fichas da campanha; jogador: só as dele. */
export function useFichas(campanhaId: string) {
  return useQuery({
    queryKey: chaveDasFichas(campanhaId),
    queryFn: ({ signal }) =>
      api<FichaDaLista[]>(`/api/campaigns/${campanhaId}/characters`, { signal }),
    refetchOnWindowFocus: true,
  })
}
