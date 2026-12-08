import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'

export const CONTA_BLOQUEADA =
  'Conta bloqueada por 15 minutos depois de muitas tentativas de senha. Tente de novo mais tarde.'

/**
 * Erros dos formulários do Perfil que pedem a senha atual: 423 (conta bloqueada) vai para o aviso
 * geral, "Senha incorreta" (400) vai para o campo da senha e o resto segue os `errors` da API.
 */
export function aplicarErroComSenha<T extends FieldValues>(
  erro: unknown,
  setError: UseFormSetError<T>,
  campoDaSenha: Path<T>,
  campos: readonly Path<T>[],
): string | null {
  if (isApiError(erro)) {
    if (erro.status === 423) return CONTA_BLOQUEADA
    if (erro.status === 400 && erro.problem.title === 'Senha incorreta') {
      setError(campoDaSenha, { type: 'api', message: 'A senha atual não confere.' })
      return null
    }
  }
  return aplicarErrosDaApi(erro, setError, campos)
}
