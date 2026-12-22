import { respostaDeForaDoAr } from '@/lib/servidor'

/**
 * Erro da API no formato ProblemDetails (RFC 9457).
 * `title` e `detail` vêm em PT-BR; as extensões (`code`, `invitees`, `retryAfterSeconds`...) em inglês.
 */
export interface ProblemDetails {
  type?: string
  title?: string
  status: number
  detail?: string
  instance?: string
  /** Erros de validação (400), por campo em camelCase. */
  errors?: Record<string, string[]>
  /** Código do erro em snake_case (ex.: `already_rolled`). */
  code?: string
  [extensao: string]: unknown
}

/** `code` do erro montado aqui quando quem respondeu não foi a API (ela está fora do ar). */
const FORA_DO_AR = 'server_unavailable'

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title ?? `Erro ${problem.status} na API`)
    this.name = 'ApiError'
    this.status = problem.status
    this.problem = problem
  }
}

export function isApiError(erro: unknown): erro is ApiError {
  return erro instanceof ApiError
}

/** A API estava fora do ar ou reiniciando quando o pedido saiu. */
export function ehServidorForaDoAr(erro: unknown): boolean {
  return isApiError(erro) && erro.problem.code === FORA_DO_AR
}

/** Lê o corpo de uma resposta de erro; se não for ProblemDetails, monta um com o status. */
export async function lerProblema(resposta: Response): Promise<ProblemDetails> {
  // O corpo aqui é da Cloudflare ou do Caddy, em inglês: não serve para a tela.
  if (respostaDeForaDoAr(resposta)) {
    return {
      status: resposta.status,
      code: FORA_DO_AR,
      title: 'Servidor fora do ar',
      detail: 'O servidor está fora do ar ou reiniciando. Tente de novo daqui a pouco.',
    }
  }
  const tipo = resposta.headers.get('content-type') ?? ''
  if (tipo.includes('json')) {
    try {
      const corpo = (await resposta.json()) as Partial<ProblemDetails>
      return { ...corpo, status: corpo.status ?? resposta.status }
    } catch {
      // corpo inválido: cai no genérico abaixo
    }
  }
  return { status: resposta.status, title: resposta.statusText || undefined }
}
