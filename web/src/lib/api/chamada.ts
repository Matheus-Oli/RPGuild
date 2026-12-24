import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDoSininho, useReconexaoDoSininho } from '@/lib/tempo-real/sininho'
import { api } from './client'

/** Alguém na chamada de voz. `peerId` é o navegador: muda a cada entrada. */
export interface Participante {
  userId: string
  name: string
  nick: string
  avatarUrl: string | null
  peerId: string
  muted: boolean
  /** Desligou o fone: não ouve ninguém. */
  deafened: boolean
  joinedAt: string
}

/** A resposta do `JoinCall` do hub. */
export interface EntradaNaChamada {
  error: 'not_found' | 'full' | 'moved' | 'invalid' | null
  participants: Participante[]
  iceServers: RTCIceServer[]
}

interface Chamada {
  campaignId: string
  participants: Participante[]
}

/** O mesmo limite da API (`SalasDeVoz.MaximoDePessoas`). */
export const MAXIMO_NA_CHAMADA = 8

const CHAMADAS = ['chamada'] as const
const chaveDaChamada = (campanhaId: string) => [...CHAMADAS, campanhaId] as const

/** Quem está na chamada de voz da campanha, na ordem em que entrou. */
export function useQuemEstaNaChamada(campanhaId: string): Participante[] {
  const { data } = useQuery({
    queryKey: chaveDaChamada(campanhaId),
    queryFn: () => api<Chamada>(`/api/campaigns/${campanhaId}/call`),
  })
  return data?.participants ?? []
}

/** Mantém o cache em dia com o hub. Montado uma vez, no layout. */
export function useChamadasAoVivo() {
  const queryClient = useQueryClient()
  useEventoDoSininho('CallChanged', (chamada) =>
    queryClient.setQueryData<Chamada>(chaveDaChamada(chamada.campaignId), chamada),
  )
  useReconexaoDoSininho(() => void queryClient.invalidateQueries({ queryKey: CHAMADAS }))
}
