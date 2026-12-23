import type { ReactNode } from 'react'
import type { Conversa, Mensagem } from '@/lib/api/conversas'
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

/** A linha de baixo de cada conversa na lista. */
export function resumoDaConversa(c: Conversa, meuId: string): string {
  const m = c.lastMessage
  if (!m) return 'Nenhuma mensagem ainda'
  if (m.type !== 'text') return textoDoAcontecimento(m, meuId)
  const texto = m.isDeleted
    ? 'Mensagem apagada'
    : [m.image && 'Foto', m.text].filter(Boolean).join(': ')
  if (m.author.userId === meuId) return `Você: ${texto}`
  return c.type !== 'direct' ? `${primeiroNome(m.author.name)}: ${texto}` : texto
}

/** A hora, se foi hoje; "Ontem"; ou o dia. */
export function quandoCurto(iso: string): string {
  const dia = tituloDoDia(iso)
  if (dia === 'Hoje') return horaDaRolagem(iso)
  return dia === 'Ontem' ? dia : diaDoMes(iso)
}

const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi
/** Pontuação que encosta no fim do link, mas é da frase. */
const SOBRA = /[.,;:!?)\]}'”]+$/

/** O texto com os endereços clicáveis (em outra aba). */
export function comLinks(texto: string): ReactNode[] {
  const partes: ReactNode[] = []
  let fim = 0
  for (const achado of texto.matchAll(LINK)) {
    const endereco = achado[0].replace(SOBRA, '')
    partes.push(texto.slice(fim, achado.index))
    partes.push(
      <a
        key={achado.index}
        href={/^www\./i.test(endereco) ? `https://${endereco}` : endereco}
        target="_blank"
        rel="noopener noreferrer nofollow"
      >
        {endereco}
      </a>,
    )
    fim = achado.index + endereco.length
  }
  partes.push(texto.slice(fim))
  return partes
}
