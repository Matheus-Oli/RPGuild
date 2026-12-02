import { z } from 'zod'

/**
 * As regras de conta da API (api/README.md, "Regras de conta"), repetidas aqui para avisar
 * antes de enviar. Quem decide é a API.
 */
export const NOME_MAXIMO = 100
export const NICK_MINIMO = 3
export const NICK_MAXIMO = 20
export const SENHA_MINIMA = 8

const FORMATO_DO_NICK = /^[A-Za-z0-9_]{3,20}$/

export function nickValido(nick: string): boolean {
  return FORMATO_DO_NICK.test(nick)
}

/** A lista "Requisitos da senha": 8+ caracteres, uma letra e um número (sem símbolo). */
export const REGRAS_DA_SENHA = [
  {
    id: 'tamanho',
    texto: `Pelo menos ${SENHA_MINIMA} caracteres`,
    ok: (s: string) => s.length >= SENHA_MINIMA,
  },
  { id: 'letra', texto: 'Uma letra', ok: (s: string) => /\p{L}/u.test(s) },
  { id: 'numero', texto: 'Um número', ok: (s: string) => /\p{Nd}/u.test(s) },
] as const

export const esquemaDoNome = z
  .string()
  .trim()
  .min(1, 'Informe o nome.')
  .max(NOME_MAXIMO, `O nome pode ter no máximo ${NOME_MAXIMO} caracteres.`)

export const esquemaDoNick = z
  .string()
  .min(NICK_MINIMO, `Use pelo menos ${NICK_MINIMO} caracteres.`)
  .max(NICK_MAXIMO, `Use no máximo ${NICK_MAXIMO} caracteres.`)
  .regex(FORMATO_DO_NICK, 'Só letras sem acento, números e "_".')

export const esquemaDoEmail = z
  .string()
  .trim()
  .min(1, 'Informe o e-mail.')
  .pipe(z.email('E-mail inválido.'))

export const esquemaDaSenhaNova = z
  .string()
  .min(1, 'Informe a senha.')
  .min(SENHA_MINIMA, `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`)
  .refine((s) => REGRAS_DA_SENHA[1].ok(s), 'A senha precisa de pelo menos uma letra.')
  .refine((s) => REGRAS_DA_SENHA[2].ok(s), 'A senha precisa de pelo menos um número.')

export const MENSAGEM_DAS_SENHAS_DIFERENTES = 'As senhas não conferem.'
