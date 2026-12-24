import { z } from 'zod'
import type { Pessoa } from '@/lib/api/campanhas'

export const NOME_MAXIMO = 80
export const DESCRICAO_MAXIMA = 2000

export const esquemaDoNome = z
  .string()
  .trim()
  .min(1, 'Dê um nome à campanha.')
  .max(NOME_MAXIMO, `Use até ${NOME_MAXIMO} caracteres.`)

export const esquemaDaDescricao = z
  .string()
  .max(DESCRICAO_MAXIMA, `Use até ${DESCRICAO_MAXIMA} caracteres.`)

/** Descrição vazia vai como null. */
export const descricaoParaApi = (texto: string) => (texto.trim() ? texto.trim() : null)

/** Sem acento e em minúsculas, para buscar. */
export const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** A pessoa bate com a busca pelo nome ou pelo nick (com ou sem @). */
export function bateComABusca(pessoa: Pick<Pessoa, 'name' | 'nick'>, busca: string): boolean {
  const termo = semAcento(busca.trim().replace(/^@/, ''))
  if (!termo) return true
  return semAcento(pessoa.name).includes(termo) || semAcento(pessoa.nick).includes(termo)
}
