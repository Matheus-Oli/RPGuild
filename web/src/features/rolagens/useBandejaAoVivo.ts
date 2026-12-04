import { useQueryClient } from '@tanstack/react-query'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Bandeja } from '@/lib/api/rolagens'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'

/**
 * Mantém o `tray` do detalhe da campanha em dia pelo `CampaignHub`: o modo (`TrayModeChanged`), o
 * pedido de teste aberto (`RollRequestChanged`) e quem está com a bandeja aberta
 * (`TrayPresenceChanged`). Quando a conexão volta, ou quando um chamado rola o teste pedido
 * (`RollCreated`), busca o detalhe de novo. Precisa da campanha aberta com `useCampanhaAoVivo`.
 */
export function useBandejaAoVivo(campanhaId: string) {
  const queryClient = useQueryClient()

  const mudar = (mudanca: (bandeja: Bandeja) => Partial<Bandeja>) =>
    queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanhaId), (c) =>
      c?.tray ? { ...c, tray: { ...c.tray, ...mudanca(c.tray) } } : c,
    )

  const buscarDeNovo = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanhaId), exact: true })

  useEventoDaCampanha('TrayModeChanged', ({ campaignId, mode }) => {
    if (campaignId === campanhaId) mudar(() => ({ mode }))
  })
  useEventoDaCampanha('TrayPresenceChanged', ({ campaignId, users }) => {
    if (campaignId === campanhaId) mudar(() => ({ openBy: users }))
  })
  // O evento do pedido não traz a campanha: só chega o das campanhas abertas (vale para a da
  // tela), e um pedido encerrado só sai da tela se for o mesmo que estava aberto.
  useEventoDaCampanha('RollRequestChanged', ({ rollRequest }) => {
    mudar((b) =>
      rollRequest.status === 'open'
        ? { rollRequest }
        : b.rollRequest?.id === rollRequest.id
          ? { rollRequest: null }
          : {},
    )
  })
  // Um chamado rolou o teste pedido: o resultado (e o pedido encerrado) vem do servidor.
  useEventoDaCampanha('RollCreated', (r) => {
    if (r.campaignId !== campanhaId || !r.check) return
    const pedido = queryClient.getQueryData<DetalheDaCampanha>(chaveDaCampanha(campanhaId))?.tray
      ?.rollRequest
    const chamado = pedido?.targets.some((t) => t.userId === r.author.userId && !t.roll)
    if (chamado && pedido?.check.type === r.check.type && pedido.check.key === r.check.key)
      buscarDeNovo()
  })
  useReconexaoDaCampanha(buscarDeNovo)
}
