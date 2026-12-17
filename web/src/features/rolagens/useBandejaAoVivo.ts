import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import {
  chaveDasRolagens,
  chaveDasRolagensDaFicha,
  chaveDoFeedDaBandeja,
  type Bandeja,
  type ItemDoFeed,
  type PaginaDeRolagens,
  type Rolagem,
} from '@/lib/api/rolagens'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'

/**
 * Mantém o `tray` do detalhe da campanha em dia pelo `CampaignHub`: o modo (`TrayModeChanged`), o
 * pedido de teste aberto (`RollRequestChanged`) e quem está com a bandeja aberta
 * (`TrayPresenceChanged`). Quando a conexão volta, ou quando um chamado rola o teste pedido
 * (`RollCreated`), busca o detalhe de novo. Uma rolagem revelada (`RollRevealed`) ou alterada
 * (`RollUpdated`) troca de lugar com a antiga no histórico da bandeja, no da ficha e no painel da
 * campanha. Precisa da campanha
 * aberta com `useCampanhaAoVivo`.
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
  useEventoDaCampanha('TrayTargetsChanged', ({ campaignId, targets }) => {
    if (campaignId === campanhaId) mudar(() => ({ targets }))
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
  // Um chamado rolou o teste pedido (no oposto, cada lado o seu): o resultado (e o pedido
  // encerrado) vem do servidor.
  useEventoDaCampanha('RollCreated', (r) => {
    if (r.campaignId !== campanhaId || !r.check) return
    const pedido = queryClient.getQueryData<DetalheDaCampanha>(chaveDaCampanha(campanhaId))?.tray
      ?.rollRequest
    const chamado = pedido?.targets.some((t) => t.userId === r.author.userId && !t.roll)
    const esperado =
      pedido?.check.opposed?.userId === r.author.userId ? pedido.check.opposed : pedido?.check
    if (chamado && esperado?.type === r.check.type && esperado.key === r.check.key) buscarDeNovo()
  })
  useEventoDaCampanha('RollRevealed', (r) => {
    if (r.campaignId === campanhaId) trocarRolagemNosCaches(queryClient, r)
  })
  // Call of Cthulhu: Sorte gasta, ou rolagem forçada por outra.
  useEventoDaCampanha('RollUpdated', (r) => {
    if (r.campaignId === campanhaId) trocarRolagemNosCaches(queryClient, r)
  })
  useReconexaoDaCampanha(buscarDeNovo)
}

/**
 * Troca a rolagem (pelo id) onde ela já estiver: o histórico curto da bandeja, o histórico da
 * ficha e o painel de rolagens da campanha. Usado na revelação (pelo evento e pela própria
 * resposta, para quem revelou).
 */
export function trocarRolagemNosCaches(queryClient: ReturnType<typeof useQueryClient>, r: Rolagem) {
  const trocar = (i: Rolagem) => (i.id === r.id ? { ...r, diceColor: i.diceColor } : i)
  queryClient.setQueryData<ItemDoFeed[]>(chaveDoFeedDaBandeja(r.campaignId), (velho) =>
    velho?.map((i) =>
      i.type === 'roll' && i.roll.id === r.id ? { ...i, roll: trocar(i.roll) } : i,
    ),
  )
  const paginas = (velho: InfiniteData<PaginaDeRolagens> | undefined) =>
    velho && {
      ...velho,
      pages: velho.pages.map((p) => ({ ...p, items: p.items.map(trocar) })),
    }
  if (r.character?.id)
    queryClient.setQueryData<InfiniteData<PaginaDeRolagens>>(
      chaveDasRolagensDaFicha(r.character.id),
      paginas,
    )
  queryClient.setQueriesData<InfiniteData<PaginaDeRolagens>>(
    { queryKey: chaveDasRolagens(r.campaignId) },
    paginas,
  )
}
