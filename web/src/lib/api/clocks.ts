import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

/** Fabula Ultima: Progresso conta os sucessos; Ameaça, as falhas (livro básico, p. 53). */
export type TipoDoClock = 'progress' | 'threat'

/** Um Clock da campanha de Fabula Ultima (`GET /api/campaigns/{id}/clocks`). */
export interface Clock {
  id: string
  name: string
  type: TipoDoClock
  /** O total de seções (4 a 12). */
  sections: number
  /** As preenchidas (0 até o total). */
  filled: number
  /** Desligado, só o mestre vê. */
  visibleToPlayers: boolean
  /** A posição na lista (0 = primeiro). */
  position: number
}

/** Corpo do `POST` e do `PUT` (só o mestre). */
export interface ClockSalvo {
  name: string
  type: TipoDoClock
  sections: number
  visibleToPlayers: boolean
}

export const SECOES_MINIMAS = 4
export const SECOES_MAXIMAS = 12

export const chaveDosClocks = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'clocks'] as const

/**
 * Os Clocks da campanha, ao vivo: o `ClockChanged` (e a volta da conexão) faz buscar de novo. O
 * mestre recebe todos; o jogador, só os visíveis. Use numa tela que abre a campanha no hub.
 */
export function useClocks(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDosClocks(campanhaId) })
  useEventoDaCampanha('ClockChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDosClocks(campanhaId),
    queryFn: ({ signal }) => api<Clock[]>(`/api/campaigns/${campanhaId}/clocks`, { signal }),
    enabled: ligado,
  })
}

export const criarClock = (campanhaId: string, clock: ClockSalvo) =>
  api<Clock>(`/api/campaigns/${campanhaId}/clocks`, { method: 'POST', body: clock })

export const editarClock = (campanhaId: string, clockId: string, clock: ClockSalvo) =>
  api<Clock>(`/api/campaigns/${campanhaId}/clocks/${clockId}`, { method: 'PUT', body: clock })

/** Preenche (positivo) ou apaga (negativo) seções; o servidor para em 0 e no total. */
export const avancarClock = (campanhaId: string, clockId: string, delta: number) =>
  api<Clock>(`/api/campaigns/${campanhaId}/clocks/${clockId}/advance`, {
    method: 'POST',
    body: { delta },
  })

export const ordenarClocks = (campanhaId: string, clockIds: string[]) =>
  api<Clock[]>(`/api/campaigns/${campanhaId}/clocks/order`, { method: 'PUT', body: { clockIds } })

export const apagarClock = (campanhaId: string, clockId: string) =>
  api<void>(`/api/campaigns/${campanhaId}/clocks/${clockId}`, { method: 'DELETE' })
