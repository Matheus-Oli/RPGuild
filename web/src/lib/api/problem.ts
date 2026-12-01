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

/** Lê o corpo de uma resposta de erro; se não for ProblemDetails, monta um com o status. */
export async function lerProblema(resposta: Response): Promise<ProblemDetails> {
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
