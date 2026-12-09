import type { Atividade, ProximaSessao, RespostaDaSessao } from '@/lib/api/campanhas'
import { diaDoMes } from '@/lib/datas'

/** Cor de cada resposta à próxima sessão (anel do avatar e ponto do jogador). */
export const COR_DA_RESPOSTA: Record<RespostaDaSessao, string> = {
  going: 'var(--azul-escuro)',
  maybe: 'var(--terracota)',
  not_going: 'var(--vinho)',
  pending: 'rgb(var(--tinta-rgb) / 0.35)',
}

/** Na dica do avatar e no rodapé do card do jogador. */
export const RESPOSTA_CURTA: Record<RespostaDaSessao, string> = {
  going: 'Vai',
  maybe: 'Talvez',
  not_going: 'Não vai',
  pending: 'Sem resposta',
}

/** No painel do jogador. */
export const RESPOSTA_LONGA: Record<RespostaDaSessao, string> = {
  going: 'Vai à próxima sessão',
  maybe: 'Talvez na próxima sessão',
  not_going: 'Não vai à próxima sessão',
  pending: 'Ainda não respondeu à próxima sessão',
}

/** A resposta do jogador à próxima sessão, se ele foi convidado. */
export function respostaDe(proxima: ProximaSessao | null, userId: string): RespostaDaSessao | null {
  return proxima?.invitees.find((c) => c.userId === userId)?.status ?? null
}

/** "3 vão · 1 talvez · 1 sem resposta". */
export function resumoDasRespostas({
  responseCounts: c,
}: Pick<ProximaSessao, 'responseCounts'>): string {
  const partes = [
    c.going && `${c.going} ${c.going === 1 ? 'vai' : 'vão'}`,
    c.maybe && `${c.maybe} talvez`,
    c.notGoing && `${c.notGoing} não ${c.notGoing === 1 ? 'vai' : 'vão'}`,
    c.pending && `${c.pending} sem resposta`,
  ].filter(Boolean)
  return partes.join(' · ')
}

/** Horas de mesa: "33h", "1,5h". */
export function horasDeMesa(horas: number): string {
  return `${horas.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}h`
}

const texto = (d: Record<string, unknown>, chave: string) =>
  typeof d[chave] === 'string' ? (d[chave] as string) : ''

/** O que a pessoa fez, depois do nome ("marcou a Sessão 12 para 29/11"). */
export function fraseDaAtividade(atividade: Atividade): string {
  const d = atividade.data
  const titulo = texto(d, 'title')
  const dia = (chave: string) => (texto(d, chave) ? diaDoMes(texto(d, chave)) : '')
  switch (atividade.type) {
    case 'session_scheduled':
      return `marcou a ${titulo} para ${dia('start')}`
    case 'session_rescheduled':
      return `remarcou a ${titulo} para ${dia('start')}`
    case 'session_canceled':
      return `cancelou a ${titulo} de ${dia('start')}`
    case 'document_published':
      return `publicou “${titulo}”`
    default:
      return 'mexeu na campanha'
  }
}
