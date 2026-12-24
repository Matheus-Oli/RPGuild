import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { useSessao } from './session'

/**
 * Os tours da lista fixa da API (`RPGuild.Domain.Tours.Tour`), com a caixa exata.
 * `floating_windows` não tem passos: é a dica das janelas flutuantes (`DicaDaJanela`).
 */
export type NomeDoTour =
  | 'character'
  | 'character_coc'
  | 'character_fu'
  | 'campaign_gm'
  | 'campaign_player'
  | 'schedule'
  | 'messages'
  | 'profile'
  | 'floating_windows'

/** `GET /api/me/tours`: só os tours que a pessoa já viu, com a versão vista. */
export interface TourVisto {
  tour: NomeDoTour
  version: number
  seenAt: string
}

export const chaveDosTours = ['me', 'tours'] as const

/**
 * Os tours que a pessoa já viu. Busca uma vez por sessão (o cache não envelhece): quem atualiza
 * é o `useMarcarTourVisto`.
 */
export function useToursVistos() {
  const logado = useSessao((s) => s.status) === 'logado'
  return useQuery({
    queryKey: chaveDosTours,
    queryFn: ({ signal }) => api<TourVisto[]>('/api/me/tours', { signal }),
    enabled: logado,
    staleTime: Infinity,
    refetchOnMount: false,
  })
}

/** `PUT /api/me/tours/{tour}`: grava a versão vista e já põe no cache. */
export function useMarcarTourVisto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tour, version }: { tour: NomeDoTour; version: number }) =>
      api<void>(`/api/me/tours/${tour}`, { method: 'PUT', body: { version } }),
    onSuccess: (_, { tour, version }) => {
      queryClient.setQueryData<TourVisto[]>(chaveDosTours, (vistos = []) => [
        ...vistos.filter((v) => v.tour !== tour),
        { tour, version, seenAt: new Date().toISOString() },
      ])
    },
  })
}
