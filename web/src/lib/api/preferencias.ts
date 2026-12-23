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
 * Corpo do `PUT /api/me/preferences`. `diceColor` é o id de um dado pronto ou o texto de um
 * personalizado (`escolhaDoTexto`, em `corDosDados.ts`); null em qualquer campo é o padrão.
 */
export interface EscolhasDaPessoa {
  diceColor: string | null
  trayColor: string | null
}

/** `preferences` do `GET /api/me`. */
export interface Preferencias extends EscolhasDaPessoa {
  /** O último dado personalizado, que a API guarda sozinha para dar para voltar a ele. */
  customDice: string | null
}

const SEM_PREFERENCIAS: Preferencias = { diceColor: null, trayColor: null, customDice: null }

/** Um dado personalizado começa pela cor em hexadecimal; um pronto, pelo id. */
const ehPersonalizado = (diceColor: string | null) => !!diceColor?.startsWith('#')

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
    mutationFn: (novas: EscolhasDaPessoa) =>
      api<Preferencias>('/api/me/preferences', { method: 'PUT', body: novas }),
    onMutate: async (novas) => {
      await queryClient.cancelQueries({ queryKey: chaveDoPerfil })
      const antes = queryClient.getQueryData<Perfil>(chaveDoPerfil)
      queryClient.setQueryData<Perfil>(chaveDoPerfil, (perfil) =>
        perfil
          ? {
              ...perfil,
              preferences: {
                ...novas,
                customDice: ehPersonalizado(novas.diceColor)
                  ? novas.diceColor
                  : perfil.preferences.customDice,
              },
            }
          : perfil,
      )
      return { antes }
    },
    onError: (_erro, _novas, contexto) => {
      if (contexto?.antes) queryClient.setQueryData(chaveDoPerfil, contexto.antes)
    },
  })
}
