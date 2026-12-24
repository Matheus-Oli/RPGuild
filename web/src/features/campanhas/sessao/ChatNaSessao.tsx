import { Headphones, MessageCircle, Phone, Volume2 } from 'lucide-react'
import { CartaoDaChamada } from '@/features/voz/CartaoDaChamada'
import { entrarNaChamada } from '@/features/voz/chamada'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { temChat } from '../pagina/chat'
import { ChatDeTexto } from '../pagina/SecaoChat'
import { Painel } from './Painel'

/**
 * O chat da mesa numa parte só: quem está na chamada vê o chat de voz, e quem não está vê o de texto.
 * Durante a chamada dá para espiar o texto e voltar.
 */
export function ChatNaSessao({
  campanha,
  meuId,
  naVoz,
  mostraVoz,
  aoTrocar,
  aoEsconder,
}: {
  campanha: DetalheDaCampanha
  meuId: string
  /** A pessoa está na chamada desta campanha. */
  naVoz: boolean
  mostraVoz: boolean
  /** Troca entre a voz e o texto, durante a chamada. */
  aoTrocar: () => void
  aoEsconder: () => void
}) {
  const comTexto = temChat(campanha)

  return (
    <Painel
      icone={mostraVoz ? Headphones : MessageCircle}
      titulo={mostraVoz ? 'Chat de voz' : 'Chat'}
      aoEsconder={aoEsconder}
      acoes={
        comTexto &&
        (naVoz ? (
          <button type="button" className="ss-bt" onClick={aoTrocar}>
            {mostraVoz ? (
              <MessageCircle aria-hidden="true" size={15} strokeWidth={1.8} />
            ) : (
              <Volume2 aria-hidden="true" size={15} strokeWidth={1.8} />
            )}
            {mostraVoz ? 'Ver o texto' : 'Ver a voz'}
          </button>
        ) : (
          <button
            type="button"
            className="ss-acao cura"
            title="Entrar no chat de voz. O grupo recebe um aviso se a chamada estiver vazia."
            onClick={() => entrarNaChamada(campanha)}
          >
            <Phone aria-hidden="true" size={14} strokeWidth={2} /> Entrar na voz
          </button>
        ))
      }
    >
      <div className="ms ms-aberta ss-chat">
        {mostraVoz ? (
          <CartaoDaChamada campanha={campanha} />
        ) : (
          <div className="ms-lado">
            <ChatDeTexto campanhaId={campanha.id} meuId={meuId} />
          </div>
        )}
      </div>
    </Painel>
  )
}
