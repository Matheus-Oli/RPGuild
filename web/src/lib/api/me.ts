import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Preferencias } from './preferencias'
import { useSessao } from './session'

/** `GET /api/me` */
export interface Perfil {
  id: string
  name: string
  nick: string
  email: string
  avatarPath: string | null
  avatarUrl: string | null
  preferences: Preferencias
  /** false na conta criada pelo Google que ainda não definiu senha. */
  hasPassword: boolean
  hasGoogle: boolean
}

export const chaveDoPerfil = ['me'] as const

/**
 * Quem está logado. `status` é `verificando` enquanto o refresh inicial (ou o `/api/me`) não volta.
 * Usado pelo menu e pelos empty states.
 */
export function useUsuario() {
  const statusDaSessao = useSessao((s) => s.status)
  const logado = statusDaSessao === 'logado'
  const perfil = useQuery({
    queryKey: chaveDoPerfil,
    queryFn: ({ signal }) => api<Perfil>('/api/me', { signal }),
    enabled: logado,
    staleTime: 5 * 60 * 1000,
  })

  const verificando = statusDaSessao === 'verificando' || (logado && perfil.isPending)
  return {
    status: verificando ? ('verificando' as const) : statusDaSessao,
    logado,
    usuario: logado ? (perfil.data ?? null) : null,
  }
}
