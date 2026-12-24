import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { MembroDaConversa } from '@/lib/api/conversas'
import { linkDoPerfil } from '@/lib/api/usuarios'

const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi
/** Pontuação que encosta no fim do link, mas é da frase. */
const SOBRA = /[.,;:!?)\]}'”]+$/
/** O mesmo que a API entende como menção: um @nick que não está no meio de uma palavra. */
const MENCAO = /(?<![A-Za-z0-9_@.])@([A-Za-z0-9_]{3,20})(?![A-Za-z0-9_])/g

interface TextoDaMensagemProps {
  texto: string
  /** Quem pode ser mencionado: os membros da conversa. */
  membros: MembroDaConversa[]
  meuId: string
}

/** O texto com os endereços clicáveis (em outra aba) e as menções em destaque. */
export function TextoDaMensagem({ texto, membros, meuId }: TextoDaMensagemProps) {
  const partes: ReactNode[] = []
  let fim = 0
  for (const achado of texto.matchAll(LINK)) {
    const endereco = achado[0].replace(SOBRA, '')
    partes.push(<ComMencoes texto={texto.slice(fim, achado.index)} {...{ membros, meuId }} />)
    partes.push(
      <a
        href={/^www\./i.test(endereco) ? `https://${endereco}` : endereco}
        target="_blank"
        rel="noopener noreferrer nofollow"
      >
        {endereco}
      </a>,
    )
    fim = achado.index + endereco.length
  }
  partes.push(<ComMencoes texto={texto.slice(fim)} {...{ membros, meuId }} />)
  return partes.map((parte, i) => <Fragment key={i}>{parte}</Fragment>)
}

function ComMencoes({ texto, membros, meuId }: TextoDaMensagemProps) {
  const partes: ReactNode[] = []
  let fim = 0
  for (const achado of texto.matchAll(MENCAO)) {
    const nick = achado[1].toLowerCase()
    const membro = membros.find((m) => m.nick.toLowerCase() === nick)
    if (!membro) continue
    const ate = achado.index + achado[0].length
    partes.push(texto.slice(fim, achado.index))
    partes.push(
      <Link
        key={achado.index}
        to={linkDoPerfil(membro.nick)}
        className={membro.userId === meuId ? 'ms-mencao ms-mencao-eu' : 'ms-mencao'}
        title={membro.name}
      >
        {texto.slice(achado.index, ate)}
      </Link>,
    )
    fim = ate
  }
  partes.push(texto.slice(fim))
  return partes
}
