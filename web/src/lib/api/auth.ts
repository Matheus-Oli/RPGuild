import { api } from './client'
import { useSessao } from './session'

/** Encerra a sessão na API (revoga o refresh e apaga o cookie) e limpa o token da memória. */
export async function sairDaConta(): Promise<void> {
  try {
    await api<void>('/api/auth/logout', { method: 'POST', auth: false })
  } catch {
    // mesmo se a API falhar, a sessão local acaba
  } finally {
    useSessao.getState().sair()
  }
}
