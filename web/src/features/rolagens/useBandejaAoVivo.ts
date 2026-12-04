import { useQueryClient } from '@tanstack/react-query'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Bandeja } from '@/lib/api/rolagens'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'

/**
 * Mantém o `tray` do detalhe da campanha em dia pelo `CampaignHub`: o modo (`TrayModeChanged`), o
 * pedido de teste aberto (`RollRequestChanged`) e quem está com a bandeja aberta
 * (`TrayPresenceChanged`). Precisa da campanha aberta com `useCampanhaAoVivo`.
 */
export function useBandejaAoVivo(campanhaId: string) {
  const queryClient = useQueryClient()

  const mudar = (mudanca: (bandeja: Bandeja) => Partial<Bandeja>) =>
    queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanhaId), (c) =>
      c ? { ...c, tray: { ...c.tray, ...mudanca(c.tray) } } : c,
    )

  useEventoDaCampanha('TrayModeChanged', ({ campaignId, mode }) => {
    if (campaignId === campanhaId) mudar(() => ({ mode }))
  })
  useEventoDaCampanha('TrayPresenceChanged', ({ campaignId, users }) => {
    if (campaignId === campanhaId) mudar(() => ({ openBy: users }))
  })
  // O evento do pedido não traz a campanha: só chega o das campanhas abertas, e um pedido
  // encerrado só sai da tela se for o mesmo que estava aberto.
  useEventoDaCampanha('RollRequestChanged', ({ rollRequest }) => {
    mudar((b) =>
      rollRequest.status === 'open'
        ? { rollRequest }
        : b.rollRequest?.id === rollRequest.id
          ? { rollRequest: null }
          : {},
    )
  })
}
