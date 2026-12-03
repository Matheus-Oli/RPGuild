import { useInfiniteQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Pessoa } from './campanhas'

export type ModoDaRolagem = 'normal' | 'advantage' | 'disadvantage'

export interface DadoRolado {
  value: number
  dropped: boolean
  exploded: boolean
  rerolled: boolean
  previousValue?: number
}

/** Um termo da fórmula: um dado (`dice`) ou uma constante. */
export interface TermoDaRolagem {
  notation?: string
  sides?: number
  dice?: DadoRolado[]
  subtotal?: number
  constant?: number
}

export interface Rolagem {
  id: string
  campaignId: string
  author: Pessoa
  /** Null na rolagem livre; `id` null se a ficha foi excluída depois. */
  character: { id: string | null; name: string } | null
  source: 'character' | 'tray'
  description: string | null
  formula: string
  finalFormula: string
  mode: ModoDaRolagem
  visibility: 'public' | 'gm_hidden'
  check: { type: string; key: string } | null
  results: TermoDaRolagem[]
  total: number | null
  createdAt: string
}

export interface PaginaDeRolagens {
  items: Rolagem[]
  nextCursor: string | null
}

/** Os filtros do painel (`characterId`, `userId` só do mestre, `search`, `date` e `free`). */
export interface FiltrosDeRolagens {
  characterId?: string
  userId?: string
  search?: string
  /** `yyyy-MM-dd`, no fuso da API. */
  date?: string
  free?: boolean
}

export const chaveDasRolagens = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'rolagens'] as const

const POR_PAGINA = 30

/** `GET /api/campaigns/{id}/rolls` com cursor. Mestre: tudo; jogador: só as dele. */
export function useRolagens(campanhaId: string, filtros: FiltrosDeRolagens) {
  return useInfiniteQuery({
    queryKey: [...chaveDasRolagens(campanhaId), filtros],
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ limit: String(POR_PAGINA) })
      if (pageParam) query.set('cursor', pageParam)
      if (filtros.characterId) query.set('characterId', filtros.characterId)
      if (filtros.userId) query.set('userId', filtros.userId)
      if (filtros.search?.trim()) query.set('search', filtros.search.trim())
      if (filtros.date) query.set('date', filtros.date)
      if (filtros.free) query.set('free', 'true')
      return api<PaginaDeRolagens>(`/api/campaigns/${campanhaId}/rolls?${query}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    refetchOnWindowFocus: true,
  })
}

/** Rolagem livre pela bandeja (sem ficha): `POST /api/campaigns/{id}/rolls`. */
export function rolarLivre(campanhaId: string, formula: string, description: string | null) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { source: 'tray', formula, description },
  })
}
