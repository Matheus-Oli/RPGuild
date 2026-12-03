import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha, type Papel, type Pessoa } from './campanhas'

export type Visibilidade = 'private' | 'public'

export interface NoDeDocumento {
  type: 'document'
  id: string
  title: string
  visibility: Visibilidade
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
  /** Os dos outros, sem pastas e agrupados por dono (mestre: os dos jogadores; jogador: os públicos). */
  others: { owner: Pessoa & { role: Papel }; documents: NoDeDocumento[] }[]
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
