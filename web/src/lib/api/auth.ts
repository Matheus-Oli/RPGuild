import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { desligarAvisos } from '@/lib/avisosNoAparelho'
import { api, type TokenResponse } from './client'
import { useSessao } from './session'

/** Revoga o refresh e apaga o cookie. Se a API falhar, a sessão local acaba do mesmo jeito. */
export const encerrarNaApi = () =>
  api<void>('/api/auth/logout', { method: 'POST', auth: false }).catch(() => undefined)

/** Encerra a sessão na API (revoga o refresh e apaga o cookie) e limpa o token da memória. */
export async function sairDaConta(): Promise<void> {
  // Antes do logout: a API só apaga a assinatura de quem está logado.
  await desligarAvisos().catch(() => undefined)
  await encerrarNaApi()
  useSessao.getState().sair()
}

/** Guarda o access token do login (o refresh já veio no cookie). */
export function iniciarSessao(token: TokenResponse): void {
  useSessao.getState().entrar(token.accessToken, token.expiresAt)
}

/** "Sair" do menu, do rodapé e do Perfil: encerra a sessão, esquece os dados e vai para a Início. */
export function useSair() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useCallback(async () => {
    await sairDaConta()
    queryClient.removeQueries()
    navigate('/')
  }, [queryClient, navigate])
}
