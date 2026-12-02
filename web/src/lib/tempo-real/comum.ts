import { renovarSessao } from '@/lib/api/client'
import { useSessao } from '@/lib/api/session'

/** Esperas entre as tentativas de reconectar; depois da última, tenta a cada 30 s sem desistir. */
const ESPERAS_MS = [0, 2000, 10000]
const ESPERA_MAXIMA_MS = 30000
/** Renova o token antes de abrir a conexão se faltar menos que isso para ele vencer. */
const MARGEM_DO_TOKEN_MS = 30000

export const esperaDaTentativa = (tentativa: number) => ESPERAS_MS[tentativa] ?? ESPERA_MAXIMA_MS

/**
 * O token para o negotiate (a query `access_token`). Se estiver vencendo, renova antes:
 * a reconexão automática pode acontecer muito depois do último refresh.
 */
export async function tokenAtual(): Promise<string> {
  const { accessToken, expiresAt } = useSessao.getState()
  const vence = expiresAt ? new Date(expiresAt).getTime() : 0
  if (accessToken && vence - Date.now() > MARGEM_DO_TOKEN_MS) return accessToken
  await renovarSessao()
  return useSessao.getState().accessToken ?? ''
}
