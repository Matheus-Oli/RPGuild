import { ConversaAberta } from '@/features/mensagens/ConversaAberta'
import { useChatDaCampanha } from '@/lib/api/conversas'
import { ancoraDaSecao } from './secoes'

/** A conversa da mesa inteira: a mesma que aparece na página Mensagens. */
export function SecaoChat({ campanhaId, meuId }: { campanhaId: string; meuId: string }) {
  const { id, erro, tentarDeNovo } = useChatDaCampanha(campanhaId)
  return (
    <section
      id={ancoraDaSecao('chat')}
      className="ms ms-aberta ms-campanha camp-entra"
      aria-label="Chat da campanha"
      data-tour="campanha-chat"
    >
      <div className="ms-lado">
        {id && <ConversaAberta key={id} id={id} meuId={meuId} naCampanha />}
        {!id && erro && (
          <div className="ms-vazio">
            <p>Não deu para abrir o chat.</p>
            <button type="button" className="ms-texto" onClick={() => void tentarDeNovo()}>
              Tentar de novo
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
