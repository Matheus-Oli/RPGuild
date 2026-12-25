import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Criacao, CriacaoSalva, TipoDeCriacao } from './homebrew'
import { chaveDaTaberna } from './taberna'

/** Quem criou. */
export interface AutorDoItem {
  name: string
  nick: string
  avatarUrl: string | null
}

interface ItemBase {
  id: string
  /** O slug do sistema (coc, dnd2024 ou fu). */
  system: string
  type: TipoDeCriacao
  name: string
  /** O mesmo formato do homebrew da campanha. */
  data: Record<string, unknown>
}

/** Uma criação da oficina de alguém. */
export interface ItemDaOficina extends ItemBase {
  /** Falso: só abre pelo link. */
  public: boolean
  /** O do link; é também por ele que outra pessoa salva. */
  code: string
  /** Quantas pessoas salvaram. */
  saves: number
  isMine: boolean
  /** Eu já denunciei. */
  isReported?: boolean
  /** A decisão que tirou do ar (só o autor recebe), ou null. */
  removalId?: string | null
  /** A minha cópia, ou null. */
  saveId: string | null
  author: AutorDoItem
  updatedAt: string
}

/** A cópia de uma criação que eu salvei. Só muda se eu atualizar. */
export interface ItemSalvo extends ItemBase {
  /** O autor mudou a criação depois desta cópia. */
  hasUpdate: boolean
  /** O autor apagou. */
  deleted: boolean
  /** Veio de uma campanha cancelada: não tem link nem atualização. */
  fromCampaign: boolean
  author: AutorDoItem | null
  savedAt: string
}

/** O item no formato que os cartões e formulários do homebrew leem. */
export const comoCriacao = (i: ItemBase): Criacao => ({
  id: i.id,
  type: i.type,
  name: i.name,
  data: i.data,
  visible: true,
  updatedAt: '',
})

const URL = '/api/workshop'
const chaveDaOficina = ['oficina'] as const

export const useMinhaOficina = () =>
  useQuery({
    queryKey: [...chaveDaOficina, 'minha'],
    queryFn: ({ signal }) => api<ItemDaOficina[]>(URL, { signal }),
  })

export const useSalvos = () =>
  useQuery({
    queryKey: [...chaveDaOficina, 'salvos'],
    queryFn: ({ signal }) => api<ItemSalvo[]>(`${URL}/saves`, { signal }),
  })

/** Só as públicas. */
export const useOficinaDe = (nick: string) =>
  useQuery({
    queryKey: [...chaveDaOficina, 'de', nick.toLowerCase()],
    queryFn: ({ signal }) =>
      api<ItemDaOficina[]>(`${URL}/users/${encodeURIComponent(nick)}`, { signal }),
  })

export interface FiltrosDaComunidade {
  /** O slug; null são todos. */
  system: string | null
  type: TipoDeCriacao | null
  /** Parte do nome da criação, do autor ou do nick. */
  search: string
  soDeAmigos: boolean
  maisSalvas: boolean
}

interface PaginaDaComunidade {
  items: ItemDaOficina[]
  hasMore: boolean
}

/** As públicas de todo mundo, em páginas. Trocar o filtro mantém a lista de antes até a nova chegar. */
export const useComunidade = (f: FiltrosDaComunidade) =>
  useInfiniteQuery({
    queryKey: [...chaveDaOficina, 'comunidade', f],
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ page: String(pageParam) })
      if (f.system) query.set('system', f.system)
      if (f.type) query.set('type', f.type)
      if (f.search) query.set('search', f.search)
      if (f.soDeAmigos) query.set('friends', 'true')
      if (f.maisSalvas) query.set('sort', 'popular')
      return api<PaginaDaComunidade>(`${URL}/community?${query}`, { signal })
    },
    initialPageParam: 1,
    getNextPageParam: (ultima, todas) => (ultima.hasMore ? todas.length + 1 : undefined),
    placeholderData: keepPreviousData,
  })

export const useItemDoLink = (codigo: string, ligado: boolean) =>
  useQuery({
    queryKey: [...chaveDaOficina, 'link', codigo],
    queryFn: ({ signal }) =>
      api<ItemDaOficina>(`${URL}/link/${encodeURIComponent(codigo)}`, { signal }),
    enabled: ligado,
  })

/** Busca tudo da oficina de novo, e os perfis (a contagem de publicações). */
export function useRecarregarOficina() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: chaveDaOficina }),
      queryClient.invalidateQueries({ queryKey: [...chaveDaTaberna, 'usuario'] }),
    ])
}

export const publicarItem = (
  system: string,
  type: TipoDeCriacao,
  c: CriacaoSalva & { public: boolean },
) => api<ItemDaOficina>(URL, { method: 'POST', body: { system, type, ...c } })

export const editarItem = (id: string, c: CriacaoSalva) =>
  api<ItemDaOficina>(`${URL}/${id}`, { method: 'PUT', body: c })

export const mudarVisibilidade = (id: string, publica: boolean) =>
  api<ItemDaOficina>(`${URL}/${id}/visibility`, { method: 'PUT', body: { public: publica } })

export const apagarItem = (id: string) => api<void>(`${URL}/${id}`, { method: 'DELETE' })

export const salvarItem = (codigo: string) =>
  api<ItemDaOficina>(`${URL}/link/${encodeURIComponent(codigo)}/save`, { method: 'POST' })

export const tirarDosSalvos = (saveId: string) =>
  api<void>(`${URL}/saves/${saveId}`, { method: 'DELETE' })

export const atualizarSalvo = (saveId: string) =>
  api<void>(`${URL}/saves/${saveId}/update`, { method: 'PUT' })

/** Ids das minhas criações e das cópias salvas que vão para uma campanha. */
export interface LevarDaOficina {
  items: string[]
  saves: string[]
}

/** Põe cópias no homebrew da campanha, escondidas. As que ela já tem iguais ficam de fora. */
export const levarParaACampanha = (campanhaId: string, escolhidas: LevarDaOficina) =>
  api<{ added: number; skipped: number }>(`/api/campaigns/${campanhaId}/homebrew/from-workshop`, {
    method: 'POST',
    body: escolhidas,
  })

export const linkDoItem = (codigo: string) => `/oficina/item/${codigo}`

export const linkDaOficina = (nick: string) => `/perfil/${encodeURIComponent(nick)}/oficina`
