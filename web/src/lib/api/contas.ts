import { api, type TokenResponse } from './client'
import type { Perfil } from './me'

/** `POST /api/auth/register` */
export interface DadosDoCadastro {
  name: string
  nick: string
  email: string
  password: string
}

export function entrar(email: string, password: string): Promise<TokenResponse> {
  return api<TokenResponse>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
}

export function cadastrar(dados: DadosDoCadastro): Promise<void> {
  return api<void>('/api/auth/register', { method: 'POST', body: dados, auth: false })
}

/** Responde sempre 204, com ou sem conta para o e-mail. */
export function pedirRedefinicao(email: string): Promise<void> {
  return api<void>('/api/auth/forgot-password', { method: 'POST', body: { email }, auth: false })
}

export function redefinirSenha(token: string, newPassword: string): Promise<void> {
  return api<void>('/api/auth/reset-password', {
    method: 'POST',
    body: { token, newPassword },
    auth: false,
  })
}

/** O nick precisa já seguir a regra (senão a API responde 400). */
export async function nickEstaLivre(nick: string, signal?: AbortSignal): Promise<boolean> {
  const resposta = await api<{ available: boolean }>(
    `/api/auth/nick-available?nick=${encodeURIComponent(nick)}`,
    { auth: false, signal },
  )
  return resposta.available
}

/** Anônimo; com Bearer, a sessão atual continua aberta depois da troca. */
export function confirmarEmail(token: string): Promise<void> {
  return api<void>('/api/me/email/confirm', { method: 'POST', body: { token } })
}

export function atualizarPerfil(dados: {
  name: string
  nick: string
  avatarPath: string | null
}): Promise<Perfil> {
  return api<Perfil>('/api/me', { method: 'PUT', body: dados })
}

export function pedirTrocaDeEmail(newEmail: string, password: string): Promise<void> {
  return api<void>('/api/me/email', { method: 'PUT', body: { newEmail, password } })
}

export function trocarSenha(currentPassword: string, newPassword: string): Promise<void> {
  return api<void>('/api/me/password', {
    method: 'PUT',
    body: { currentPassword, newPassword },
  })
}

export function excluirConta(password: string): Promise<void> {
  return api<void>('/api/me', { method: 'DELETE', body: { password } })
}

/** Campanha do 409 da exclusão da conta (extensão `campaigns`). */
export interface CampanhaDoMestre {
  id: string
  name: string
}

interface UploadAssinado {
  uploadUrl: string
  path: string
  publicUrl: string
}

/**
 * Sobe a imagem do avatar direto no Storage (`POST /api/uploads/sign` e `PUT` na URL assinada)
 * e devolve o `path` para o `PUT /api/me`.
 */
export async function enviarAvatar(imagem: Blob): Promise<string> {
  const assinado = await api<UploadAssinado>('/api/uploads/sign', {
    method: 'POST',
    body: { type: 'avatar', contentType: imagem.type },
  })
  const resposta = await fetch(assinado.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': imagem.type },
    body: imagem,
  })
  if (!resposta.ok) throw new Error(`Falha ao enviar a foto (${resposta.status}).`)
  return assinado.path
}
