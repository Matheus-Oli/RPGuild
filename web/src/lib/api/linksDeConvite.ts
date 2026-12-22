import { useQuery } from '@tanstack/react-query'
import type { CardDoConvite, Pessoa } from './campanhas'
import { api } from './client'

/** O link ativo de quem convida. */
export interface LinkAtivo {
  code: string
  createdAt: string
  expiresAt: string
}

/** `GET /api/invite-links/{code}`: o que quem abriu o link vê antes de confirmar. */
export interface ConviteDoLink {
  type: 'friend' | 'campaign'
  /** `own`: o link é da própria pessoa; `already_in`: já é amigo ou já joga na campanha. */
  status: 'open' | 'own' | 'already_in'
  /** Quem convida: o futuro amigo ou o mestre. */
  person: Pessoa
  campaign: CardDoConvite['campaign'] | null
  /** Sem o mestre. */
  playerCount: number | null
  expiresAt: string
}

/** O link da campanha (só o mestre) ou, sem campanha, o de amizade de quem está logado. */
const caminhoDoLink = (campanhaId?: string) =>
  campanhaId ? `/api/campaigns/${campanhaId}/invite-link` : '/api/friends/invite-link'

export const chaveDoLink = (campanhaId?: string) =>
  ['link-de-convite', campanhaId ?? 'amizade'] as const

export const chaveDoConviteDoLink = (codigo: string) => ['convite-do-link', codigo] as const

export function useLinkDeConvite(campanhaId?: string) {
  return useQuery({
    queryKey: chaveDoLink(campanhaId),
    queryFn: async ({ signal }) =>
      (await api<{ link: LinkAtivo | null }>(caminhoDoLink(campanhaId), { signal })).link,
  })
}

/** Gera um link novo; o anterior para de funcionar. */
export function gerarLink(campanhaId?: string): Promise<LinkAtivo> {
  return api<LinkAtivo>(caminhoDoLink(campanhaId), { method: 'POST' })
}

export function desativarLink(campanhaId?: string): Promise<void> {
  return api<void>(caminhoDoLink(campanhaId), { method: 'DELETE' })
}

export function useConviteDoLink(codigo: string, ativo: boolean) {
  return useQuery({
    queryKey: chaveDoConviteDoLink(codigo),
    queryFn: ({ signal }) =>
      api<ConviteDoLink>(`/api/invite-links/${encodeURIComponent(codigo)}`, { signal }),
    enabled: ativo,
  })
}

export function aceitarLink(codigo: string): Promise<void> {
  return api<void>(`/api/invite-links/${encodeURIComponent(codigo)}/accept`, { method: 'POST' })
}
