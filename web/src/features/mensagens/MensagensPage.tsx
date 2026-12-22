import { MessageCircle } from 'lucide-react'
import { useParams } from 'react-router'
import { useUsuario } from '@/lib/api/me'
import { cn } from '@/lib/utils'
import { ConversaAberta } from './ConversaAberta'
import { ListaDeConversas } from './ListaDeConversas'
import { NovoGrupo } from './NovoGrupo'

/**
 * Mensagens privadas (`/mensagens`): no PC, as conversas à esquerda e a aberta à direita; no
 * celular, uma tela de cada vez. A página ocupa a altura da janela e só o miolo rola.
 */
export function MensagensPage() {
  const { id, painel } = useParams()
  const { usuario } = useUsuario()
  if (!usuario) return null

  return (
    <main className={cn('ms', id && 'ms-aberta')}>
      <ListaDeConversas ativa={id} meuId={usuario.id} />
      <section className="ms-lado" aria-label="Conversa">
        {!id && (
          <div className="ms-vazio">
            <MessageCircle aria-hidden="true" size={40} strokeWidth={1.2} />
            <p>Escolha uma conversa ou um amigo para começar.</p>
          </div>
        )}
        {id === 'novo-grupo' && <NovoGrupo />}
        {id && id !== 'novo-grupo' && (
          <ConversaAberta key={id} id={id} meuId={usuario.id} noGrupo={painel === 'grupo'} />
        )}
      </section>
    </main>
  )
}
