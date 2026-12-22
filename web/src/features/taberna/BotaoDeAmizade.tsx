import { useQueryClient } from '@tanstack/react-query'
import { Check, Clock, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { isApiError } from '@/lib/api/problem'
import { aceitarPedido, cancelarPedido, chaveDaTaberna, enviarPedido } from '@/lib/api/taberna'
import type { AmizadeComUsuario } from '@/lib/api/usuarios'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'

interface BotaoDeAmizadeProps {
  nick: string
  /** Sem a amizade (ainda carregando), o botão não aparece. */
  amizade: Pick<AmizadeComUsuario, 'status' | 'requestId'> | undefined
  className?: string
}

/**
 * Convite de amizade direto da campanha ou do perfil: ADICIONAR AMIGO, ACEITAR o pedido recebido,
 * CANCELAR o enviado; entre amigos, só o selo. No próprio perfil, nada.
 */
export function BotaoDeAmizade({ nick, amizade, className }: BotaoDeAmizadeProps) {
  const queryClient = useQueryClient()
  const [ocupado, setOcupado] = useState(false)

  if (!amizade || amizade.status === 'self') return null

  if (amizade.status === 'friends') {
    return (
      <span
        className={cn(
          'inline-flex h-8 items-center gap-1.5 self-start rounded-full border border-azul-escuro px-3 text-sm font-semibold text-azul-escuro',
          className,
        )}
      >
        <Check aria-hidden="true" size={14} strokeWidth={2.2} /> Amigos
      </span>
    )
  }

  const agir = async (acao: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true)
    try {
      await acao()
      avisar(sucesso)
    } catch (erro) {
      // 409 (pedido cruzado, já amigos...): a lista atualizada mostra o estado certo.
      avisar(
        isApiError(erro) && erro.problem.detail
          ? erro.problem.detail
          : 'Não foi possível. Tente de novo.',
        'erro',
      )
    } finally {
      await queryClient.invalidateQueries({ queryKey: chaveDaTaberna })
      setOcupado(false)
    }
  }

  if (amizade.status === 'request_received' && amizade.requestId) {
    const id = amizade.requestId
    return (
      <Button
        type="button"
        size="linha"
        className={className}
        disabled={ocupado}
        onClick={() => void agir(() => aceitarPedido(id), `Agora você e @${nick} são amigos.`)}
      >
        <Check aria-hidden="true" size={15} strokeWidth={2} /> ACEITAR AMIZADE
      </Button>
    )
  }

  if (amizade.status === 'request_sent' && amizade.requestId) {
    const id = amizade.requestId
    return (
      <Button
        type="button"
        size="linha"
        variant="perigo"
        className={className}
        disabled={ocupado}
        title="Pedido de amizade enviado. Clique para cancelar."
        onClick={() => void agir(() => cancelarPedido(id), 'Pedido de amizade cancelado.')}
      >
        <Clock aria-hidden="true" size={15} strokeWidth={2} /> CANCELAR PEDIDO
      </Button>
    )
  }

  return (
    <Button
      type="button"
      size="linha"
      className={className}
      disabled={ocupado}
      onClick={() =>
        void agir(() => enviarPedido(nick), `Pedido de amizade enviado para @${nick}.`)
      }
    >
      <UserPlus aria-hidden="true" size={15} strokeWidth={1.8} /> ADICIONAR AMIGO
    </Button>
  )
}
