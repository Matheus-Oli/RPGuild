import { buscarNaApi, respostaDeForaDoAr } from '@/lib/servidor'
import { API_URL } from './config'
import { ApiError, lerProblema } from './problem'
import { useSessao } from './session'

export interface TokenResponse {
  accessToken: string
  expiresAt: string
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface OpcoesDaRequisicao {
  method?: Metodo
  /** Corpo em JSON. */
  body?: unknown
  /** `Content-Type` do corpo (padrão: `application/json`; o PATCH da ficha usa o merge patch). */
  contentType?: string
  /** Manda o `Authorization: Bearer` (padrão: sim). */
  auth?: boolean
  signal?: AbortSignal
}

/** `code` do 403 de uma conta suspensa ou banida. */
const CONTA_BLOQUEADA = 'account_blocked'

let refreshEmAndamento: Promise<boolean> | null = null

/**
 * Renova a sessão pelo cookie HttpOnly (`POST /api/auth/refresh`).
 * Só um refresh por vez: chamadas simultâneas esperam o mesmo. Isso importa porque a API
 * rotaciona o refresh token e trata um token reaproveitado como roubo (derruba a sessão).
 * Com a API fora do ar ou no limite de pedidos (429), lança o erro e a sessão fica como está: a pessoa não é deslogada por isso.
 */
export function renovarSessao(): Promise<boolean> {
  refreshEmAndamento ??= (async () => {
    try {
      const resposta = await buscarNaApi(
        `${API_URL}/api/auth/refresh`,
        { method: 'POST', credentials: 'include' },
        true,
      )
      // O 429 é só esperar: a sessão continua valendo.
      if (respostaDeForaDoAr(resposta) || resposta.status === 429) {
        throw new ApiError(await lerProblema(resposta))
      }
      if (!resposta.ok) {
        const problema = await lerProblema(resposta)
        if (problema.code === CONTA_BLOQUEADA) {
          useSessao.getState().bloquear(problema.detail ?? 'A sua conta está bloqueada.')
        } else {
          useSessao.getState().sair()
        }
        return false
      }
      const token = (await resposta.json()) as TokenResponse
      useSessao.getState().entrar(token.accessToken, token.expiresAt)
      return true
    } finally {
      refreshEmAndamento = null
    }
  })()
  return refreshEmAndamento
}

async function enviar(caminho: string, opcoes: OpcoesDaRequisicao): Promise<Response> {
  const { method = 'GET', body, contentType = 'application/json', auth = true, signal } = opcoes
  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', contentType)
  const token = useSessao.getState().accessToken
  if (auth && token) headers.set('Authorization', `Bearer ${token}`)

  return buscarNaApi(
    `${API_URL}${caminho}`,
    {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'include',
      signal,
    },
    method === 'GET',
  )
}

/**
 * Chama a API (`caminho` começa com `/api/...`) e devolve o JSON da resposta.
 * Em 401, renova a sessão uma vez e repete a requisição; se o refresh falhar, sai da sessão.
 * Erros viram `ApiError` com o ProblemDetails.
 */
export async function api<T>(caminho: string, opcoes: OpcoesDaRequisicao = {}): Promise<T> {
  const auth = opcoes.auth ?? true
  let resposta = await enviar(caminho, opcoes)

  if (resposta.status === 401 && auth && !caminho.startsWith('/api/auth/')) {
    const renovou = await renovarSessao()
    if (renovou) resposta = await enviar(caminho, opcoes)
  }

  if (!resposta.ok) throw new ApiError(await lerProblema(resposta))
  if (resposta.status === 204 || resposta.headers.get('content-length') === '0') {
    return undefined as T
  }
  const tipo = resposta.headers.get('content-type') ?? ''
  return (tipo.includes('json') ? await resposta.json() : await resposta.text()) as T
}
