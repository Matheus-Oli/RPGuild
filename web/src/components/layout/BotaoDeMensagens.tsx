import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import { useMensagensNaoLidas } from '@/lib/api/conversas'
import { useSessao } from '@/lib/api/session'

/** O balão do menu: abre as mensagens privadas e mostra quantas não foram lidas. Só para quem entrou. */
export function BotaoDeMensagens() {
  const logado = useSessao((s) => s.status === 'logado')
  const naoLidas = useMensagensNaoLidas()
  if (!logado) return null

  return (
    <Link
      to="/mensagens"
      aria-label={naoLidas > 0 ? `Mensagens (${naoLidas} não lidas)` : 'Mensagens'}
      title="Mensagens"
      className="menu-mensagens relative flex size-11 flex-none items-center justify-center text-inherit"
    >
      <MessageCircle aria-hidden="true" size={22} strokeWidth={1.6} />
      {naoLidas > 0 && <span className="np-badge">{naoLidas > 99 ? '99+' : naoLidas}</span>}
    </Link>
  )
}
