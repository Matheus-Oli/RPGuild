import { useQueryClient } from '@tanstack/react-query'
import { useId } from 'react'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { EmailDeContato } from '@/features/legal/comum'
import { encerrarNaApi } from '@/lib/api/auth'
import { useSessao } from '@/lib/api/session'
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'

/** Explica a suspensão ou o banimento a quem estava com o site aberto ou voltou com a sessão guardada. */
export function ContaBloqueada() {
  const id = useId()
  const queryClient = useQueryClient()
  const mensagem = useSessao((s) => s.bloqueio)
  useEventoDoSininho('AccountBlocked', ({ message }) => {
    useSessao.getState().bloquear(message)
    queryClient.removeQueries()
  })
  if (!mensagem) return null

  const fechar = () => {
    useSessao.getState().bloquear(null)
    // Apaga o cookie: senão esta janela voltaria a cada visita.
    void encerrarNaApi()
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={id} className="max-w-[520px]">
      <div className="flex flex-col gap-4 overflow-y-auto p-7 max-lg:p-5">
        <h2 id={id} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Você saiu do RPGuild
        </h2>
        <p className="m-0 leading-6 [overflow-wrap:anywhere] whitespace-pre-line">{mensagem}</p>
        <p className="m-0 text-muted-foreground">
          Acha que foi engano? Escreva para <EmailDeContato />.
        </p>
        <Button type="button" data-autofoco className="self-end max-sm:w-full" onClick={fechar}>
          ENTENDI
        </Button>
      </div>
    </Modal>
  )
}
