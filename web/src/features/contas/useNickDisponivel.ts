import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { nickEstaLivre } from '@/lib/api/contas'
import { nickValido } from './regras'

/** Espera desde a última tecla antes de consultar a API. */
const ESPERA_MS = 400

export type EstadoDoNick =
  'vazio' | 'invalido' | 'atual' | 'verificando' | 'livre' | 'em-uso' | 'sem-resposta'

function useValorAdiado<T>(valor: T, atraso: number): T {
  const [adiado, setAdiado] = useState(valor)
  useEffect(() => {
    const t = window.setTimeout(() => setAdiado(valor), atraso)
    return () => window.clearTimeout(t)
  }, [valor, atraso])
  return adiado
}

/**
 * Consulta ao vivo do nick (`GET /api/auth/nick-available`), 400 ms depois de parar de digitar e
 * só com o nick dentro da regra. `atual` é o nick de quem já tem conta (Perfil): igual a ele não
 * consulta, e trocar só a caixa dele vale.
 */
export function useNickDisponivel(nick: string, atual?: string): EstadoDoNick {
  const adiado = useValorAdiado(nick, ESPERA_MS)
  const valido = nickValido(nick)
  const mesmaPessoa = atual !== undefined && nick.toLowerCase() === atual.toLowerCase()

  const consulta = useQuery({
    queryKey: ['nick-livre', adiado.toLowerCase()],
    queryFn: ({ signal }) => nickEstaLivre(adiado, signal),
    enabled: valido && !mesmaPessoa && adiado === nick,
    staleTime: 30_000,
  })

  if (!nick) return 'vazio'
  if (mesmaPessoa) return nick === atual ? 'atual' : 'livre'
  if (!valido) return 'invalido'
  if (adiado !== nick || consulta.isFetching) return 'verificando'
  if (consulta.isError) return 'sem-resposta'
  if (consulta.data === undefined) return 'verificando'
  return consulta.data ? 'livre' : 'em-uso'
}
