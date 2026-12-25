import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import {
  chaveDasCampanhas,
  chaveDaCampanha,
  chaveDosConvitesDaCampanha,
  chaveDosMembros,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { chaveDoDocumento, chaveDosDocumentos } from '@/lib/api/documentos'
import { chaveDaFicha, chaveDasFichas } from '@/lib/api/fichas'
import { chaveDoMapa } from '@/lib/api/mapa'
import { chaveDasRolagens } from '@/lib/api/rolagens'
import { chaveDosPedidosDeSaida } from '@/lib/api/saida'
import { chaveDasSessoes } from '@/lib/api/sessoes'
import { avisar } from '@/lib/avisos'
import { useCampanhaAoVivo, useEventoDaCampanha } from '@/lib/tempo-real/campanha'

/**
 * O tempo real da página: dados da campanha, entrada e saída de jogadores, convites e o que muda a
 * Visão geral (sessões e documentos). Se quem saiu (ou a campanha) sumiu, volta para a grade.
 *
 * `fichaAberta`: a ficha que está aberta para jogar nesta mesma tela. Ela recebe as mudanças pelo
 * próprio salvamento; buscar de novo apagaria o que ainda está na fila.
 */
export function useCampanhaNaTela(id: string, meuId: string | undefined, fichaAberta?: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  useCampanhaAoVivo(id)

  const recarregarDetalhe = useCallback(
    (campaignId: string) => {
      if (campaignId === id) void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(id) })
    },
    [id, queryClient],
  )

  useEventoDaCampanha('CampaignUpdated', (c) => {
    if (c.id !== id) return
    queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(id), (d) =>
      d
        ? {
            ...d,
            name: c.name,
            description: c.description,
            system: c.system,
            coverUrl: c.coverUrl,
            bannerUrl: c.bannerUrl,
          }
        : d,
    )
    void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
  })

  useEventoDaCampanha('MemberChanged', ({ campaignId, type, member }) => {
    if (campaignId !== id) return
    void queryClient.invalidateQueries({ queryKey: chaveDosMembros(id) })
    if (type === 'left' && member.userId === meuId) {
      const nome = queryClient.getQueryData<DetalheDaCampanha>(chaveDaCampanha(id))?.name
      avisar(
        nome ? `Você não está mais na campanha ${nome}.` : 'Você não está mais nessa campanha.',
      )
      void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
      void navigate('/campanhas')
      return
    }
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(id) })
  })

  useEventoDaCampanha('CampaignDeleted', ({ campaignId, campaignName }) => {
    if (campaignId !== id) return
    avisar(`A campanha ${campaignName} foi excluída.`)
    void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
    void navigate('/campanhas')
  })

  useEventoDaCampanha('RuleOptionsChanged', ({ campaignId }) => recarregarDetalhe(campaignId))

  useEventoDaCampanha('InvitesChanged', ({ campaignId }) => {
    if (campaignId === id) {
      void queryClient.invalidateQueries({ queryKey: chaveDosConvitesDaCampanha(id) })
      void queryClient.invalidateQueries({ queryKey: chaveDosMembros(id) })
    }
  })

  useEventoDaCampanha('SessionChanged', ({ campaignId }) => {
    if (campaignId !== id) return
    // A seção Próximas sessões e a Visão geral (próxima sessão, onde paramos) buscam de novo.
    void queryClient.invalidateQueries({ queryKey: chaveDasSessoes(id) })
    recarregarDetalhe(campaignId)
  })

  useEventoDaCampanha('LeaveRequestChanged', ({ campaignId, type }) => {
    if (campaignId !== id) return
    // O mestre busca as solicitações; o jogador, o detalhe (o "Pedido enviado" some ou volta).
    void queryClient.invalidateQueries({ queryKey: chaveDosPedidosDeSaida(id) })
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(id) })
    const detalhe = queryClient.getQueryData<DetalheDaCampanha>(chaveDaCampanha(id))
    if (type === 'declined' && detalhe?.role === 'player') {
      avisar('O mestre recusou o seu pedido de saída. Você continua na campanha.')
    }
  })
  useEventoDaCampanha('DocumentChanged', ({ campaignId, itemType, itemId }) => {
    if (campaignId !== id) return
    void queryClient.invalidateQueries({ queryKey: chaveDosDocumentos(id) })
    // O texto do diário aparece na Visão geral.
    if (itemType === 'document')
      void queryClient.invalidateQueries({ queryKey: chaveDoDocumento(itemId) })
    recarregarDetalhe(campaignId)
  })

  // A lista decide qual é a ficha mais recente de cada jogador; o detalhe dela, o resumo do mestre
  // na seção Jogadores (classe, nível e PV).
  useEventoDaCampanha('CharacterUpdated', ({ campaignId, characterId }) => {
    if (campaignId !== id) return
    void queryClient.invalidateQueries({ queryKey: chaveDasFichas(id) })
    if (characterId !== fichaAberta)
      void queryClient.invalidateQueries({ queryKey: chaveDaFicha(characterId), exact: true })
  })

  // A API apaga o alfinete da ficha junto: o mapa busca de novo.
  useEventoDaCampanha('CharacterDeleted', ({ campaignId, characterId }) => {
    if (campaignId !== id) return
    queryClient.removeQueries({ queryKey: chaveDaFicha(characterId), exact: true })
    void queryClient.invalidateQueries({ queryKey: chaveDasFichas(id) })
    void queryClient.invalidateQueries({ queryKey: chaveDoMapa(id) })
  })

  // Aqui a ficha aberta também busca de novo: ela pode ter mudado de dono.
  useEventoDaCampanha('ReadyCharactersChanged', ({ campaignId, characterId }) => {
    if (campaignId !== id) return
    void queryClient.invalidateQueries({ queryKey: chaveDasFichas(id) })
    void queryClient.invalidateQueries({ queryKey: chaveDaFicha(characterId), exact: true })
  })

  // O mestre recebe todas as rolagens; o jogador, as dele.
  useEventoDaCampanha('RollCreated', ({ campaignId }) => {
    if (campaignId === id) void queryClient.invalidateQueries({ queryKey: chaveDasRolagens(id) })
  })
}
