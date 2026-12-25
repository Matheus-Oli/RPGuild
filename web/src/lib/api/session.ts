import { create } from 'zustand'

export type StatusDaSessao = 'verificando' | 'logado' | 'anonimo'

interface SessaoState {
  /** Access token (JWT). Fica só em memória; o refresh vive no cookie HttpOnly da API. */
  accessToken: string | null
  expiresAt: string | null
  status: StatusDaSessao
  /** A conta foi suspensa ou banida: a explicação que a API mandou, até a pessoa fechar. */
  bloqueio: string | null
  entrar: (accessToken: string, expiresAt: string) => void
  sair: () => void
  bloquear: (mensagem: string | null) => void
}

export const useSessao = create<SessaoState>()((set) => ({
  accessToken: null,
  expiresAt: null,
  status: 'verificando',
  bloqueio: null,
  entrar: (accessToken, expiresAt) =>
    set({ accessToken, expiresAt, status: 'logado', bloqueio: null }),
  sair: () => set({ accessToken: null, expiresAt: null, status: 'anonimo' }),
  bloquear: (bloqueio) => set({ bloqueio, accessToken: null, expiresAt: null, status: 'anonimo' }),
}))
