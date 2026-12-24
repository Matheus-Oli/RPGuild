import { Dices, FileText, ScrollText, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import type { CartaoDaMensagem, TipoDoCartao } from '@/lib/api/conversas'
import { cn } from '@/lib/utils'
import { RolagemNaMensagem } from './RolagemNaMensagem'
import { NOME_DO_CARTAO } from './textos'

export const ICONE_DO_CARTAO: Record<TipoDoCartao, LucideIcon> = {
  roll: Dices,
  sheet: ScrollText,
  document: FileText,
}

interface CartaoNaMensagemProps {
  cartao: CartaoDaMensagem
  mensagemId: string
  /** A pessoa ainda não tinha visto a mensagem. */
  nova: boolean
}

/** A rolagem, a ficha ou o documento dentro da mensagem. */
export function CartaoNaMensagem({ cartao, mensagemId, nova }: CartaoNaMensagemProps) {
  if (cartao.roll)
    return <RolagemNaMensagem mensagemId={mensagemId} rolagem={cartao.roll} nova={nova} />

  const Icone = ICONE_DO_CARTAO[cartao.type]
  const conteudo = (
    <>
      <span className={cn('ms-cartao-icone', `ms-cor-${cartao.type}`)}>
        <Icone aria-hidden="true" size={22} strokeWidth={1.7} />
      </span>
      <span className="ms-cartao-txt">
        <small>{NOME_DO_CARTAO[cartao.type]}</small>
        <b>{cartao.name}</b>
        <small>{cartao.canOpen ? 'Abrir' : 'Você não tem acesso'}</small>
      </span>
    </>
  )
  if (!cartao.canOpen) return <div className="ms-cartao ms-cartao-fechado">{conteudo}</div>
  return (
    <Link
      to={`/campanhas/${cartao.campaignId}/${cartao.type === 'sheet' ? 'fichas' : 'documentos'}/${cartao.id}`}
      className="ms-cartao"
    >
      {conteudo}
    </Link>
  )
}
