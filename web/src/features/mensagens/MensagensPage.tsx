import { MessageCircle } from 'lucide-react'
import { useParams } from 'react-router'
import { CartaoDaChamada } from '@/features/voz/CartaoDaChamada'
import { useConversa } from '@/lib/api/conversas'
import { useUsuario } from '@/lib/api/me'
import { useCelular } from '@/lib/useCelular'
import { cn } from '@/lib/utils'
import { ConviteDosAvisos } from './AvisosNoAparelho'
import { BarraDeConversas } from './BarraDeConversas'
import { ConversaAberta } from './ConversaAberta'
import { ListaDeConversas } from './ListaDeConversas'
import { NovoGrupo } from './NovoGrupo'
import { nomeDaConversa } from './textos'

/**
 * Mensagens privadas (`/mensagens`): no PC, os avatares das conversas à esquerda, a chamada de
 * voz (se for o chat de uma campanha) e a conversa; no celular, uma tela de cada vez. A página ocupa a altura da janela e só o miolo rola.
 */
export function MensagensPage() {
  const { id, painel } = useParams()
  const { usuario } = useUsuario()
  const celular = useCelular()
  if (!usuario) return null

  return (
    <main className={cn('ms', id && 'ms-aberta')}>
      {celular ? (
        <ListaDeConversas ativa={id} meuId={usuario.id} />
      ) : (
        <>
          <BarraDeConversas ativa={id} meuId={usuario.id} />
          {id && id !== 'novo-grupo' && <ColunaDaVoz id={id} meuId={usuario.id} />}
        </>
      )}
      <section className="ms-lado" aria-label="Conversa">
        {!id && (
          <div className="ms-vazio">
            <ConviteDosAvisos meuId={usuario.id} />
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

/** Só o chat de campanha tem voz. */
function ColunaDaVoz({ id, meuId }: { id: string; meuId: string }) {
  const { conversa } = useConversa(id)
  if (!conversa?.campaignId) return null
  return (
    <CartaoDaChamada
      campanha={{ id: conversa.campaignId, name: nomeDaConversa(conversa, meuId) }}
    />
  )
}
