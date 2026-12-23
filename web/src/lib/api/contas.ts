import { api, type TokenResponse } from './client'
import { comApresentacao, type Apresentacao, type Perfil } from './me'
import { enviarImagem } from './uploads'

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

/** `POST /api/auth/google`: conta que já existe entra; sem conta, falta escolher o nick. */
export interface CadastroPendenteDoGoogle {
  needsNick: true
  signupToken: string
  name: string
  email: string
}

export function entrarComGoogle(
  idToken: string,
): Promise<TokenResponse | CadastroPendenteDoGoogle> {
  return api<TokenResponse | CadastroPendenteDoGoogle>('/api/auth/google', {
    method: 'POST',
    body: { idToken },
    auth: false,
  })
}

export function precisaDeNick(
  resposta: TokenResponse | CadastroPendenteDoGoogle,
): resposta is CadastroPendenteDoGoogle {
  return 'needsNick' in resposta && resposta.needsNick
}

/** Cria a conta sem senha com o nick escolhido e entra. 401 = o `signupToken` venceu. */
export function completarCadastroComGoogle(dados: {
  signupToken: string
  nick: string
  name: string
}): Promise<TokenResponse> {
  return api<TokenResponse>('/api/auth/google/complete', {
    method: 'POST',
    body: dados,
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

export function atualizarPerfil(
  dados: { name: string; nick: string; avatarPath: string | null } & Apresentacao,
): Promise<Perfil> {
  return api<Perfil>('/api/me', { method: 'PUT', body: dados }).then(comApresentacao)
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

/** Só para a conta sem senha (entrou pelo Google): não pede a senha atual. */
export function definirSenha(newPassword: string): Promise<void> {
  return api<void>('/api/me/password/set', { method: 'POST', body: { newPassword } })
}

/** Com senha, confirma com `password`; sem senha, com um `idToken` novo do Google. */
export function excluirConta(
  confirmacao: { password: string } | { idToken: string },
): Promise<void> {
  return api<void>('/api/me', { method: 'DELETE', body: confirmacao })
}

/** Campanha do 409 da exclusão da conta (extensão `campaigns`). */
export interface CampanhaDoMestre {
  id: string
  name: string
}

/** Sobe a imagem do avatar no Storage e devolve o `path` para o `PUT /api/me`. */
export function enviarAvatar(imagem: Blob): Promise<string> {
  return enviarImagem(imagem, 'avatar')
}
