import { FecharModal, Modal } from '@/components/comum/Modal'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { ConteudoDaSaida } from './ConteudoDaSaida'

/** "Sair da campanha" (só o jogador): pedir a saída ao mestre ou cancelar o pedido. */
export function ModalSaida({
  aberto,
  onFechar,
  detalhe,
}: {
  aberto: boolean
  onFechar: () => void
  /** Sem ele (aberto pela lista de campanhas), mostra que está carregando. */
  detalhe: DetalheDaCampanha | undefined
}) {
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="sd-titulo" folha className="max-w-[560px]">
      <FecharModal onClick={onFechar} />
      <h2
        id="sd-titulo"
        className="m-0 flex-none px-6 pt-6 pr-16 pb-4 font-cinzel text-[21px] leading-7 font-bold max-lg:px-4 max-lg:pt-4 max-lg:pr-14"
      >
        Sair da campanha
      </h2>
      <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain px-6 pb-6 max-lg:px-4 max-lg:pb-5">
        {aberto &&
          (detalhe ? (
            <ConteudoDaSaida detalhe={detalhe} />
          ) : (
            <p className="m-0 text-muted-foreground">Carregando…</p>
          ))}
      </div>
    </Modal>
  )
}
