import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { comApresentacao, type Apresentacao } from './me'
import { chaveDaTaberna, useAmigos, usePedidos } from './taberna'

/** Como está a amizade com a outra pessoa. */
export type StatusDaAmizade = 'self' | 'none' | 'friends' | 'request_sent' | 'request_received'

export interface AmizadeComUsuario {
  status: StatusDaAmizade
  /** O pedido pendente (para aceitar ou cancelar), ou null. */
  requestId: string | null
  friendsSince: string | null
  /** O apelido que eu dei. Só eu vejo. */
  alias: string | null
}

/** `GET /api/users/{nick}`: perfil de outro usuário. Nunca tem e-mail. */
export interface PerfilDeUsuario extends Apresentacao {
  userId: string
  name: string
  nick: string
  avatarUrl: string | null
  memberSince: string
  /** O dado e a bandeja que a pessoa usa (null é o padrão), para ver e copiar. */
  diceColor: string | null
  trayColor: string | null
  campaignsInCommon: { id: string; name: string }[]
  friendship: AmizadeComUsuario
  /** Quantas criações públicas a pessoa tem na oficina. */
  workshopCount: number
}

/** Fica sob a chave da Taberna: pedido enviado, aceito ou cancelado atualiza o perfil junto. */
export const chaveDoUsuario = (nick: string) =>
  [...chaveDaTaberna, 'usuario', nick.toLowerCase()] as const

export function usePerfilDeUsuario(nick: string) {
  return useQuery({
    queryKey: chaveDoUsuario(nick),
    queryFn: ({ signal }) =>
      api<PerfilDeUsuario>(`/api/users/${encodeURIComponent(nick)}`, { signal }).then(
        comApresentacao,
      ),
  })
}

/** Link do perfil de outra pessoa. */
export const linkDoPerfil = (nick: string) => `/perfil/${encodeURIComponent(nick)}`

/**
 * A amizade com `userId` pelas listas da Taberna (amigos e pedidos pendentes), para os botões da
 * campanha sem buscar o perfil de cada um. `undefined` enquanto as listas carregam.
 */
export function useAmizadeCom(
  userId: string,
  meuId: string | undefined,
): Omit<AmizadeComUsuario, 'friendsSince' | 'alias'> | undefined {
  const amigos = useAmigos()
  const pedidos = usePedidos()
  if (userId === meuId) return { status: 'self', requestId: null }
  if (!amigos.data || !pedidos.data) return undefined
  if (amigos.data.some((a) => a.userId === userId)) return { status: 'friends', requestId: null }
  const enviado = pedidos.data.sent.find((p) => p.to.userId === userId)
  if (enviado) return { status: 'request_sent', requestId: enviado.id }
  const recebido = pedidos.data.received.find((p) => p.from.userId === userId)
  if (recebido) return { status: 'request_received', requestId: recebido.id }
  return { status: 'none', requestId: null }
}
