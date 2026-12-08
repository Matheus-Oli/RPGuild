import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Pessoa } from './campanhas'

export type ModoDaRolagem = 'normal' | 'advantage' | 'disadvantage'

export interface DadoRolado {
  value: number
  dropped: boolean
  exploded: boolean
  rerolled: boolean
  previousValue?: number
}

/** Um termo da fórmula: um dado (`dice`) ou uma constante. */
export interface TermoDaRolagem {
  notation?: string
  sides?: number
  dice?: DadoRolado[]
  subtotal?: number
  constant?: number
  /** Só na rolagem oculta vista por um jogador: quantos dados (sem os valores). */
  count?: number
}

export interface Rolagem {
  id: string
  campaignId: string
  author: Pessoa
  /** Null na rolagem livre; `id` null se a ficha foi excluída depois. */
  character: { id: string | null; name: string } | null
  source: 'character' | 'tray'
  description: string | null
  formula: string
  finalFormula: string
  mode: ModoDaRolagem
  visibility: 'public' | 'gm_hidden'
  check: { type: string; key: string } | null
  results: TermoDaRolagem[]
  total: number | null
  createdAt: string
  /**
   * A cor atual do dado de quem rolou (id de cor pronta ou `#rrggbb`), só no POST e no `RollCreated`;
   * null (ou sem o campo, no histórico) é o padrão.
   */
  diceColor?: string | null
}

export interface PaginaDeRolagens {
  items: Rolagem[]
  nextCursor: string | null
}

/** Os filtros do painel (`characterId`, `userId` só do mestre, `search`, `date` e `free`). */
export interface FiltrosDeRolagens {
  characterId?: string
  userId?: string
  search?: string
  /** `yyyy-MM-dd`, no fuso da API. */
  date?: string
  free?: boolean
}

export const chaveDasRolagens = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'rolagens'] as const

const POR_PAGINA = 30

/** `GET /api/campaigns/{id}/rolls` com cursor. Mestre: tudo; jogador: só as dele. */
export function useRolagens(campanhaId: string, filtros: FiltrosDeRolagens) {
  return useInfiniteQuery({
    queryKey: [...chaveDasRolagens(campanhaId), filtros],
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ limit: String(POR_PAGINA) })
      if (pageParam) query.set('cursor', pageParam)
      if (filtros.characterId) query.set('characterId', filtros.characterId)
      if (filtros.userId) query.set('userId', filtros.userId)
      if (filtros.search?.trim()) query.set('search', filtros.search.trim())
      if (filtros.date) query.set('date', filtros.date)
      if (filtros.free) query.set('free', 'true')
      return api<PaginaDeRolagens>(`/api/campaigns/${campanhaId}/rolls?${query}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    refetchOnWindowFocus: true,
  })
}

/** O teste de uma rolagem ou de um pedido (`skill`, `ability`, `saving_throw`, `initiative`). */
export interface TesteDaRolagem {
  type: string
  key: string
}

/** Modo da bandeja: só o mestre muda; ele nunca é barrado. */
export type ModoDaBandeja = 'free' | 'only_on_request' | 'paused'

/** Pedido de teste do mestre. `dc` e `success` só vêm na versão do mestre. */
export interface PedidoDeTeste {
  id: string
  check: TesteDaRolagem & { label: string }
  status: 'open' | 'closed'
  targets: (Pessoa & { roll: { id: string; total: number | null } | null; success?: boolean })[]
  dc?: number | null
  createdAt: string
  closedAt: string | null
}

/** O `tray` do detalhe da campanha. */
export interface Bandeja {
  mode: ModoDaBandeja
  openBy: Pessoa[]
  rollRequest: PedidoDeTeste | null
}

/** Troca o modo da bandeja (só o mestre): `PUT /api/campaigns/{id}/tray`. */
export function mudarModoDaBandeja(campanhaId: string, mode: ModoDaBandeja) {
  return api<{ mode: ModoDaBandeja }>(`/api/campaigns/${campanhaId}/tray`, {
    method: 'PUT',
    body: { mode },
  })
}

/** O corpo de `POST /api/campaigns/{id}/roll-requests`. */
export interface NovoPedidoDeTeste {
  check: TesteDaRolagem & { label: string }
  userIds: string[]
  dc?: number
}

/** O mestre pede um teste (um aberto por vez: outro dá 409). */
export function pedirTeste(campanhaId: string, pedido: NovoPedidoDeTeste) {
  return api<PedidoDeTeste>(`/api/campaigns/${campanhaId}/roll-requests`, {
    method: 'POST',
    body: pedido,
  })
}

/** O mestre encerra o pedido (já encerrado: 409). */
export function encerrarPedido(campanhaId: string, pedidoId: string) {
  return api<void>(`/api/campaigns/${campanhaId}/roll-requests/${pedidoId}/close`, {
    method: 'POST',
  })
}

/** O corpo de `POST /api/campaigns/{id}/rolls` feito pela ficha. */
export interface RolagemPelaFicha {
  characterId: string
  description: string
  formula: string
  mode: ModoDaRolagem
  check?: TesteDaRolagem
  rollRequestId?: string
}

/** Rola pela ficha: `POST /api/campaigns/{id}/rolls` com `source: "character"`. */
export function rolarPelaFicha(campanhaId: string, corpo: RolagemPelaFicha) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { ...corpo, source: 'character' },
  })
}

export const chaveDasRolagensDaFicha = (fichaId: string) => ['ficha', fichaId, 'rolagens'] as const

/** O histórico da ficha (`GET /api/characters/{id}/rolls` com cursor), para o dono e o mestre. */
export function useRolagensDaFicha(fichaId: string) {
  return useInfiniteQuery({
    queryKey: chaveDasRolagensDaFicha(fichaId),
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ limit: '20' })
      if (pageParam) query.set('cursor', pageParam)
      return api<PaginaDeRolagens>(`/api/characters/${fichaId}/rolls?${query}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    refetchOnWindowFocus: false,
  })
}

/** O corpo de `POST /api/campaigns/{id}/rolls` feito pela bandeja (com ficha ou dados livres). */
export interface RolagemPelaBandeja {
  characterId?: string
  description?: string
  formula: string
  mode: ModoDaRolagem
  /** `gm_hidden` só o mestre usa. */
  visibility: 'public' | 'gm_hidden'
  check?: TesteDaRolagem
  rollRequestId?: string
}

/** Rola pela bandeja: `POST /api/campaigns/{id}/rolls` com `source: "tray"` (espera de 4 s na API). */
export function rolarPelaBandeja(campanhaId: string, corpo: RolagemPelaBandeja) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { ...corpo, source: 'tray' },
  })
}

/** Um item do histórico curto da bandeja: uma rolagem ou um pedido de teste encerrado. */
export type ItemDoFeed =
  { type: 'roll'; roll: Rolagem } | { type: 'roll_request'; rollRequest: PedidoDeTeste }

export const chaveDoFeedDaBandeja = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'bandeja', 'feed'] as const

/** O histórico curto da bandeja (`GET /api/campaigns/{id}/rolls/feed`); só busca com ela aberta. */
export function useFeedDaBandeja(campanhaId: string, aberta: boolean) {
  return useQuery({
    queryKey: chaveDoFeedDaBandeja(campanhaId),
    queryFn: ({ signal }) =>
      api<ItemDoFeed[]>(`/api/campaigns/${campanhaId}/rolls/feed?limit=20`, { signal }),
    enabled: aberta,
    // Fechada, a bandeja não recebe as rolagens dos outros: ao abrir, busca de novo.
    staleTime: 0,
    refetchOnWindowFocus: false,
  })
}

/** Rolagem oculta do mestre vista por um jogador: sem os valores (`total` null). */
export const semValores = (r: Rolagem) => r.visibility === 'gm_hidden' && r.total === null

/** Os dados lançados de uma rolagem, na ordem, com os lados de cada um. */
export const dadosDaRolagem = (r: Rolagem) =>
  r.results.flatMap((t) => (t.dice ?? []).map((d) => ({ ...d, lados: t.sides ?? 0 })))

/** Rolagem livre pela bandeja (sem ficha): `POST /api/campaigns/{id}/rolls`. */
export function rolarLivre(campanhaId: string, formula: string, description: string | null) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { source: 'tray', formula, description },
  })
}

/**
 * Rolagem sem ficha feita fora da bandeja (`source: "character"`, sem a espera de 4 s): os
 * atributos do assistente de criação, antes de a ficha existir.
 */
export function rolarSemFicha(campanhaId: string, formula: string, description: string) {
  return api<Rolagem>(`/api/campaigns/${campanhaId}/rolls`, {
    method: 'POST',
    body: { source: 'character', formula, description },
  })
}
