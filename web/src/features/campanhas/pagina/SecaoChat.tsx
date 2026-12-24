import { ConversaAberta } from '@/features/mensagens/ConversaAberta'
import { CartaoDaChamada } from '@/features/voz/CartaoDaChamada'
import { useChatDaCampanha } from '@/lib/api/conversas'
import { ancoraDaSecao } from './secoes'

interface SecaoChatProps {
  campanha: { id: string; name: string }
  meuId: string
  /** O mestre pode desligar o chat de texto; o de voz continua. */
  comTexto: boolean
}

/** O chat de voz e o de texto da mesa inteira, na tela toda: só as mensagens rolam. Os dois também aparecem na página Mensagens. */
export function SecaoChat({ campanha, meuId, comTexto }: SecaoChatProps) {
  return (
    <section
      id={ancoraDaSecao('chat')}
      className="ms ms-aberta ms-campanha"
      aria-label="Chat da campanha"
      data-tour="campanha-chat"
    >
      <CartaoDaChamada campanha={campanha} />
      <div className="ms-lado">
        {comTexto ? (
          <ChatDeTexto campanhaId={campanha.id} meuId={meuId} />
        ) : (
          <p className="ms-nota">O chat de texto desta campanha está desligado.</p>
        )}
      </div>
    </section>
  )
}

/** A conversa da campanha, só com as mensagens e a caixa de escrever. */
export function ChatDeTexto({ campanhaId, meuId }: { campanhaId: string; meuId: string }) {
  const { id, erro, tentarDeNovo } = useChatDaCampanha(campanhaId)
  if (id) return <ConversaAberta key={id} id={id} meuId={meuId} naCampanha />
  if (!erro) return null
  return (
    <div className="ms-vazio">
      <p>Não deu para abrir o chat.</p>
      <button type="button" className="ms-texto" onClick={() => void tentarDeNovo()}>
        Tentar de novo
      </button>
    </div>
  )
}
