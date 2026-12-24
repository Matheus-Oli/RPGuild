import { useQuery } from '@tanstack/react-query'
import type { Sistema } from './campanhas'
import { api } from './client'

/** As rolagens de uma pessoa num sistema. Só entram as que a mesa viu. */
export interface EstatisticaDoSistema {
  system: Sistema
  total: number
  /** 20 natural no D&D; sucesso crítico nos outros. */
  criticals: number
  /** 1 natural no D&D; desastre no Call of Cthulhu; falha crítica no Fabula Ultima. */
  fumbles: number
}

/** `GET /api/users/{nick}/roll-stats`, o mesmo para mim e para os outros. */
export function useEstatisticasDeRolagem(nick: string) {
  return useQuery({
    queryKey: ['estatisticas-de-rolagem', nick.toLowerCase()],
    queryFn: ({ signal }) =>
      api<EstatisticaDoSistema[]>(`/api/users/${encodeURIComponent(nick)}/roll-stats`, { signal }),
  })
}
