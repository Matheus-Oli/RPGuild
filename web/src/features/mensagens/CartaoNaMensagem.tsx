import { Dices, FileText, ScrollText, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Faces } from '@/features/rolagens/Faces'
import { formulaDaRolagem, naturalDaRolagem, testeDaRolagem } from '@/features/rolagens/regras'
import { resultadoDaRolagem } from '@/features/rolagens/resultado'
import type { CartaoDaMensagem, TipoDoCartao } from '@/lib/api/conversas'
import type { Rolagem } from '@/lib/api/rolagens'
import { cn } from '@/lib/utils'
import { NOME_DO_CARTAO } from './textos'

export const ICONE_DO_CARTAO: Record<TipoDoCartao, LucideIcon> = {
  roll: Dices,
  sheet: ScrollText,
  document: FileText,
}

/** A rolagem, a ficha ou o documento dentro da mensagem. */
export function CartaoNaMensagem({ cartao }: { cartao: CartaoDaMensagem }) {
  if (cartao.roll) return <Rolada rolagem={cartao.roll} />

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

function Rolada({ rolagem }: { rolagem: Rolagem }) {
  const resultado = resultadoDaRolagem(rolagem)
  const natural = naturalDaRolagem(rolagem)
  return (
    <div className="ms-cartao">
      <span
        className={cn(
          'ms-cartao-total num',
          natural === 20 && 'ms-vinte',
          natural === 1 && 'ms-um',
        )}
        aria-label="Total"
      >
        {rolagem.total ?? <Dices aria-hidden="true" size={24} strokeWidth={1.7} />}
      </span>
      <span className="ms-cartao-txt">
        <small>{rolagem.character?.name ?? rolagem.author.name}</small>
        <b>{testeDaRolagem(rolagem)}</b>
        <small className="num">{formulaDaRolagem(rolagem)}</small>
        <Faces rolagem={rolagem} className="ms-cartao-faces" />
        {resultado && <b className={resultado.classe}>{resultado.texto}</b>}
      </span>
    </div>
  )
}
