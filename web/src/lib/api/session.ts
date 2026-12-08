import { create } from 'zustand'

export type StatusDaSessao = 'verificando' | 'logado' | 'anonimo'

interface SessaoState {
  /** Access token (JWT). Fica só em memória; o refresh vive no cookie HttpOnly da API. */
  accessToken: string | null
  expiresAt: string | null
  status: StatusDaSessao
  entrar: (accessToken: string, expiresAt: string) => void
  sair: () => void
}

export const useSessao = create<SessaoState>()((set) => ({
  accessToken: null,
  expiresAt: null,
  status: 'verificando',
  entrar: (accessToken, expiresAt) => set({ accessToken, expiresAt, status: 'logado' }),
  sair: () => set({ accessToken: null, expiresAt: null, status: 'anonimo' }),
}))
