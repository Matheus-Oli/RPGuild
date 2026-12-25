import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { chaveDasCampanhas, type OpcoesDeRegras, type Sistema } from './campanhas'
import type { TipoDeCriacao } from './homebrew'

/** Uma campanha cancelada porque o mestre foi banido. Fica guardada até o prazo. */
export interface CampanhaCancelada {
  id: string
  name: string
  system: Sistema
  gmName: string
  deadline: string
}

export interface FichaDaDespedida {
  id: string
  name: string
  portraitUrl: string | null
  data: Record<string, unknown>
  notes: Record<string, unknown>
}

export interface DocumentoDaDespedida {
  id: string
  title: string
  /** O conteúdo do TipTap. */
  content: Record<string, unknown>
  /** null: é meu. */
  ownerName: string | null
}

export interface CriacaoDaDespedida {
  id: string
  type: TipoDeCriacao
  name: string
  data: Record<string, unknown>
  /** Já tenho a cópia na minha oficina. */
  isSaved: boolean
}

export interface Despedida {
  campaign: CampanhaCancelada
  ruleOptions: OpcoesDeRegras
  characters: FichaDaDespedida[]
  documents: DocumentoDaDespedida[]
  homebrew: CriacaoDaDespedida[]
}

const URL = '/api/campaigns/canceled'
// Dentro das campanhas: o aviso de cancelamento recarrega as duas listas juntas.
const chaveDasCanceladas = [...chaveDasCampanhas, 'canceladas'] as const

export const useCampanhasCanceladas = () =>
  useQuery({
    queryKey: chaveDasCanceladas,
    queryFn: ({ signal }) => api<CampanhaCancelada[]>(URL, { signal }),
  })

export const useDespedida = (id: string) =>
  useQuery({
    queryKey: [...chaveDasCanceladas, id],
    queryFn: ({ signal }) => api<Despedida>(`${URL}/${encodeURIComponent(id)}`, { signal }),
  })

/** Guarda cópias privadas na minha oficina. Sem `ids`, todas. */
export function useLevarParaAOficina(campanhaId: string) {
  const queryClient = useQueryClient()
  return async (ids: string[] | null) => {
    await api<unknown>(`${URL}/${campanhaId}/save`, {
      method: 'POST',
      body: { homebrewIds: ids },
    })
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...chaveDasCanceladas, campanhaId] }),
      queryClient.invalidateQueries({ queryKey: ['oficina'] }),
    ])
  }
}

export const linkDaCancelada = (id: string) => `/campanhas/canceladas/${id}`
