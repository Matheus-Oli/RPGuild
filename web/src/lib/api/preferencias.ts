import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { chaveDoPerfil, useUsuario, type Perfil } from './me'

/** As bandejas que a API aceita (`trayColor`): as cores do hexágono e as da estrela (`star-`). */
export type CorDaBandeja =
  | 'blue'
  | 'white'
  | 'gold'
  | 'black'
  | 'pink'
  | 'purple'
  | 'green'
  | 'red'
  | 'star-yellow'
  | 'star-black'
  | 'star-white'
  | 'star-blue'
  | 'star-red'
  | 'star-green'

/**
 * `preferences` do `GET /api/me` e corpo do `PUT /api/me/preferences`. `diceColor` é o id de uma cor
 * pronta ou um hexadecimal `#rrggbb`; null em qualquer campo é o padrão.
 */
export interface Preferencias {
  diceColor: string | null
  trayColor: string | null
}

const SEM_PREFERENCIAS: Preferencias = { diceColor: null, trayColor: null }

/** As preferências de quem está logado (o padrão enquanto carrega ou sem sessão). */
export function usePreferencias(): Preferencias {
  const { usuario } = useUsuario()
  return usuario?.preferences ?? SEM_PREFERENCIAS
}

/**
 * `PUT /api/me/preferences`: a API troca as duas de uma vez, então sempre vão as duas (a que não
 * mudou sai como está no cache). Atualiza o cache na hora e volta ao que era se der erro.
 */
export function useSalvarPreferencias() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (novas: Preferencias) =>
      api<Preferencias>('/api/me/preferences', { method: 'PUT', body: novas }),
    onMutate: async (novas) => {
      await queryClient.cancelQueries({ queryKey: chaveDoPerfil })
      const antes = queryClient.getQueryData<Perfil>(chaveDoPerfil)
      queryClient.setQueryData<Perfil>(chaveDoPerfil, (perfil) =>
        perfil ? { ...perfil, preferences: novas } : perfil,
      )
      return { antes }
    },
    onError: (_erro, _novas, contexto) => {
      if (contexto?.antes) queryClient.setQueryData(chaveDoPerfil, contexto.antes)
    },
  })
}
