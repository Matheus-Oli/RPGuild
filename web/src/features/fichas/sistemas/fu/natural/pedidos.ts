import { isApiError } from '@/lib/api/problem'
import type { PedidoDeFabricacao } from '@/lib/api/materiais'
import { ARTESAOS } from './materiais'

export const mensagemDoErro = (e: unknown, padrao: string) => (isApiError(e) ? e.message : padrao)

/** O artesão de um pedido de fabricação, como o mestre e o dono veem. */
export const nomeDoArtesao = (p: PedidoDeFabricacao) =>
  `${ARTESAOS.find((a) => a.id === p.crafterKind)?.nome ?? p.crafterKind}${p.crafterNote ? ` (${p.crafterNote})` : ''}`

const itemDoStatus: Record<PedidoDeFabricacao['status'], string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Recusado',
}
export const rotuloDoStatus = (p: PedidoDeFabricacao) =>
  p.status === 'rejected' && p.decisionNote === 'Cancelado pelo jogador.'
    ? 'Cancelado'
    : itemDoStatus[p.status]
