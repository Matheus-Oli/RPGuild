import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Preferencias } from './preferencias'
import { useSessao } from './session'

/** Como a pessoa costuma jogar: mestre, jogador ou os dois. */
export type ComoJoga = 'gm' | 'player' | 'both'

/** O que a pessoa conta sobre si; aparece para quem abre o perfil dela. */
export interface Apresentacao {
  bio: string | null
  playsAs: ComoJoga | null
  /** Os slugs de `/api/systems`. */
  favoriteSystems: string[]
}

/** `GET /api/me` */
export interface Perfil extends Apresentacao {
  id: string
  name: string
  nick: string
  email: string
  avatarPath: string | null
  avatarUrl: string | null
  memberSince: string
  preferences: Preferencias
  /** false na conta criada pelo Google que ainda não definiu senha. */
  hasPassword: boolean
  hasGoogle: boolean
  /** Só para mostrar a entrada da Administração; quem barra é a API. Falta na API antiga. */
  isAdmin?: boolean
}

/**
 * A apresentação, vazia quando a API ainda não a manda: o site e a API sobem em deploys separados,
 * e a prévia de uma branch usa a API que está no ar.
 */
export const comApresentacao = <T extends Apresentacao>(pessoa: T): T => ({
  ...pessoa,
  bio: pessoa.bio ?? null,
  playsAs: pessoa.playsAs ?? null,
  favoriteSystems: pessoa.favoriteSystems ?? [],
})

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
    queryFn: ({ signal }) => api<Perfil>('/api/me', { signal }).then(comApresentacao),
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
