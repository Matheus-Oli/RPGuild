import { api } from './client'

/** Tipos do `POST /api/uploads/sign`. */
export type TipoDeUpload = 'avatar' | 'cover' | 'banner' | 'portrait' | 'document'

interface UploadAssinado {
  uploadUrl: string
  path: string
  publicUrl: string
}

/**
 * Sobe a imagem direto no Storage (`POST /api/uploads/sign` e `PUT` na URL assinada) e devolve o
 * `path` para mandar à API (`avatarPath`, `coverPath`, `bannerPath`...).
 */
export async function enviarImagem(imagem: Blob, tipo: TipoDeUpload): Promise<string> {
  const assinado = await api<UploadAssinado>('/api/uploads/sign', {
    method: 'POST',
    body: { type: tipo, contentType: imagem.type },
  })
  const resposta = await fetch(assinado.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': imagem.type },
    body: imagem,
  })
  if (!resposta.ok) throw new Error(`Falha ao enviar a imagem (${resposta.status}).`)
  return assinado.path
}
