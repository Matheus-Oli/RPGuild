import type { Conversa, Mensagem, TipoDoCartao } from '@/lib/api/conversas'
import { diaDoMes, horaDaRolagem, tituloDoDia } from '@/lib/datas'

/** A outra pessoa da conversa de dois. */
export const outroDe = (c: Conversa, meuId: string) => c.members.find((m) => m.userId !== meuId)

export const nomeDaConversa = (c: Conversa, meuId: string) =>
  c.name ?? outroDe(c, meuId)?.name ?? 'Conversa'

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? nome

/** O que aconteceu no grupo ("Ana colocou Beto no grupo"). */
export function textoDoAcontecimento(m: Mensagem, meuId: string): string {
  const minha = m.author.userId === meuId
  const quem = minha ? 'Você' : m.author.name
  switch (m.type) {
    case 'group_created':
      return `${quem} criou o grupo “${m.text}”`
    case 'group_renamed':
      return `${quem} mudou o nome do grupo para “${m.text}”`
    case 'group_photo_changed':
      return `${quem} trocou a foto do grupo`
    case 'group_photo_removed':
      return `${quem} tirou a foto do grupo`
    case 'member_added':
      return `${quem} colocou ${m.text} no grupo`
    case 'member_removed':
      return `${quem} tirou ${m.text} do grupo`
    case 'member_left':
      return `${quem} saiu do grupo`
    default:
      return m.text
  }
}

export const NOME_DO_CARTAO: Record<TipoDoCartao | 'poll', string> = {
  roll: 'Rolagem',
  sheet: 'Ficha',
  document: 'Documento',
  poll: 'Melhor dia da sessão',
}

/** A mensagem numa linha só: "Foto: olha isso", "Ficha: Guarda da cidade". */
export function resumoDaMensagem(m: Mensagem): string {
  if (m.isDeleted) return 'Mensagem apagada'
  if (m.poll) return [NOME_DO_CARTAO.poll, m.text].filter(Boolean).join(': ')
  if (m.card) return `${NOME_DO_CARTAO[m.card.type]}: ${m.text || m.card.name}`
  return [m.image && 'Foto', m.text].filter(Boolean).join(': ')
}

/** A linha de baixo de cada conversa na lista. */
export function resumoDaConversa(c: Conversa, meuId: string): string {
  const m = c.lastMessage
  if (!m) return 'Nenhuma mensagem ainda'
  if (m.type !== 'text') return textoDoAcontecimento(m, meuId)
  const texto = resumoDaMensagem(m)
  if (m.author.userId === meuId) return `Você: ${texto}`
  return c.type !== 'direct' ? `${primeiroNome(m.author.name)}: ${texto}` : texto
}

/** A hora, se foi hoje; "Ontem"; ou o dia. */
export function quandoCurto(iso: string): string {
  const dia = tituloDoDia(iso)
  if (dia === 'Hoje') return horaDaRolagem(iso)
  return dia === 'Ontem' ? dia : diaDoMes(iso)
}
