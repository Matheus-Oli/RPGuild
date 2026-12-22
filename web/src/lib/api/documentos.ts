import { useQuery } from '@tanstack/react-query'
import type { JSONContent } from '@tiptap/react'
import { api } from './client'
import { chaveDaCampanha, type Papel, type Pessoa } from './campanhas'

export type Visibilidade = 'private' | 'public'

export interface NoDeDocumento {
  type: 'document'
  id: string
  title: string
  visibility: Visibilidade
  /** Privado, mas com jogadores escolhidos pelo dono. */
  shared: boolean
  updatedAt: string
}

export interface NoDePasta {
  type: 'folder'
  id: string
  name: string
  items: NoDaArvore[]
}

export type NoDaArvore = NoDePasta | NoDeDocumento

/** `GET /api/campaigns/{id}/documents/tree` */
export interface ArvoreDeDocumentos {
  /** Os meus, em árvore e na ordem manual. */
  mine: NoDaArvore[]
  /** Os dos outros, sem pastas e agrupados por dono (mestre: os dos jogadores; jogador: os públicos e os compartilhados com ele). */
  others: { owner: Pessoa & { role: Papel }; documents: NoDeDocumento[] }[]
}

/** O JSON do TipTap (`{"type":"doc","content":[...]}`). */
export type ConteudoDoDocumento = JSONContent & { type: 'doc' }

/** `GET /api/documents/{id}`. `folder` e `breadcrumb` só vêm para o dono (para os outros, null). */
export interface Documento {
  id: string
  campaignId: string
  title: string
  content: ConteudoDoDocumento
  visibility: Visibilidade
  isJournal: boolean
  folder: { id: string; name: string } | null
  /** As pastas da raiz até a do documento (`[]` na raiz). */
  breadcrumb: { id: string; name: string }[] | null
  owner: Pessoa
  /** Os jogadores que também veem o documento privado. Só para o dono e o mestre (para os outros, null). */
  viewerIds: string[] | null
  /** Só o dono edita. */
  canEdit: boolean
  createdAt: string
  updatedAt: string
}

export interface DadosDoDocumento {
  title: string
  content: ConteudoDoDocumento
  visibility: Visibilidade
  folderId: string | null
  /** Vale só no privado; no público a API esvazia a lista. */
  viewerIds: string[]
}

export interface ItemMovido {
  type: 'folder' | 'document'
  id: string
}

export const chaveDosDocumentos = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'documentos'] as const

export function useArvoreDeDocumentos(campanhaId: string) {
  return useQuery({
    queryKey: chaveDosDocumentos(campanhaId),
    queryFn: ({ signal }) =>
      api<ArvoreDeDocumentos>(`/api/campaigns/${campanhaId}/documents/tree`, { signal }),
    refetchOnWindowFocus: true,
  })
}

export const chaveDoDocumento = (id: string) => ['documento', id] as const

export const buscarDocumento = (id: string, signal?: AbortSignal) =>
  api<Documento>(`/api/documents/${id}`, { signal })

/** Sem busca ao voltar o foco: quem mantém o documento em dia é o `DocumentChanged`. */
export function useDocumento(id: string) {
  return useQuery({
    queryKey: chaveDoDocumento(id),
    queryFn: ({ signal }) => buscarDocumento(id, signal),
    refetchOnWindowFocus: false,
    retry: false,
  })
}

/** Grava o documento inteiro; trocar `folderId` leva o documento para o fim da pasta nova. */
export function salvarDocumento(id: string, dados: DadosDoDocumento) {
  return api<Documento>(`/api/documents/${id}`, { method: 'PUT', body: dados })
}

/** Marca (ou desmarca) o documento como o diário da campanha; marcar um tira a marca do anterior. */
export function marcarDiario(id: string, marked: boolean) {
  return api<Documento>(`/api/documents/${id}/journal`, { method: 'PUT', body: { marked } })
}

interface PastaCriada {
  id: string
  name: string
  parentId: string | null
}

export function criarPasta(campanhaId: string, name: string, parentId: string | null) {
  return api<PastaCriada>(`/api/campaigns/${campanhaId}/folders`, {
    method: 'POST',
    body: { name, parentId },
  })
}

export function renomearPasta(id: string, name: string) {
  return api<PastaCriada>(`/api/folders/${id}`, { method: 'PUT', body: { name } })
}

export function excluirPasta(id: string): Promise<void> {
  return api<void>(`/api/folders/${id}`, { method: 'DELETE' })
}

export function criarDocumento(campanhaId: string, title: string, folderId: string | null) {
  return api<{ id: string }>(`/api/campaigns/${campanhaId}/documents`, {
    method: 'POST',
    body: { title, folderId },
  })
}

export function excluirDocumento(id: string): Promise<void> {
  return api<void>(`/api/documents/${id}`, { method: 'DELETE' })
}

/** Move o item para `destination` (a pasta, ou null para a raiz), antes de `before` (ou no fim). */
export function moverItem(
  campanhaId: string,
  item: ItemMovido,
  destination: string | null,
  before: ItemMovido | null,
): Promise<void> {
  return api<void>(`/api/campaigns/${campanhaId}/documents/move`, {
    method: 'POST',
    body: { item, destination, before },
  })
}
