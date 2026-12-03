import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { isApiError } from './problem'

export const ERRO_DE_CONEXAO = 'Não foi possível falar com o servidor. Tente de novo.'

/**
 * Põe os erros por campo do ProblemDetails (`errors`, em camelCase) nos campos do formulário
 * com o mesmo nome. Devolve o texto para o aviso geral: o que não coube em nenhum campo, o
 * `detail` de um erro sem `errors` ou a falha de conexão; `null` se tudo foi para os campos.
 */
export function aplicarErrosDaApi<T extends FieldValues>(
  erro: unknown,
  setError: UseFormSetError<T>,
  campos: readonly Path<T>[],
): string | null {
  if (!isApiError(erro)) return ERRO_DE_CONEXAO

  const { errors, detail, title } = erro.problem
  if (!errors) return detail ?? title ?? ERRO_DE_CONEXAO

  const sobras: string[] = []
  for (const [chave, mensagens] of Object.entries(errors)) {
    const campo = campos.find((c) => c === chave)
    if (campo) setError(campo, { type: 'api', message: mensagens[0] })
    else sobras.push(...mensagens)
  }
  return sobras.length > 0 ? sobras.join(' ') : null
}

/**
 * O texto de um erro da API para mostrar numa tela: o primeiro erro de campo, o `detail` ou o
 * `title`; sem resposta da API, a falha de conexão.
 */
export function mensagemDoErro(erro: unknown): string {
  if (!isApiError(erro)) return ERRO_DE_CONEXAO
  const { detail, errors, title } = erro.problem
  const doCampo = errors ? Object.values(errors)[0]?.[0] : undefined
  return doCampo ?? detail ?? title ?? ERRO_DE_CONEXAO
}
