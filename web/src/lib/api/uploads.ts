import { api } from './client'

/** Tipos do `POST /api/uploads/sign`. */
export type TipoDeUpload =
  'avatar' | 'cover' | 'banner' | 'portrait' | 'document' | 'map' | 'mindmap' | 'message' | 'group'

interface UploadAssinado {
  uploadUrl: string
  path: string
  publicUrl: string
}

/** Limite de tamanho do Storage para as imagens do site. */
export const LIMITE_DA_IMAGEM = 5 * 1024 * 1024

/**
 * Sobe a imagem direto no Storage (`POST /api/uploads/sign` e `PUT` na URL assinada) e devolve o
 * `path` e a `publicUrl` dela.
 */
export async function subirImagem(
  imagem: Blob,
  tipo: TipoDeUpload,
  signal?: AbortSignal,
): Promise<{ path: string; publicUrl: string }> {
  const assinado = await api<UploadAssinado>('/api/uploads/sign', {
    method: 'POST',
    body: { type: tipo, contentType: imagem.type },
  })
  const resposta = await fetch(assinado.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': imagem.type },
    body: imagem,
    signal,
  })
  if (!resposta.ok) throw new Error(`Falha ao enviar a imagem (${resposta.status}).`)
  return { path: assinado.path, publicUrl: assinado.publicUrl }
}

/** Sobe a imagem e devolve o `path` para mandar à API (`avatarPath`, `coverPath`, `bannerPath`...). */
export async function enviarImagem(imagem: Blob, tipo: TipoDeUpload): Promise<string> {
  return (await subirImagem(imagem, tipo)).path
}
