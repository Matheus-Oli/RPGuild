import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import FadeContent from '@/components/reactbits/FadeContent'
import { Button } from '@/components/ui/button'
import {
  chaveDasCampanhas,
  chaveDaCampanha,
  chaveDosConvitesDaCampanha,
  chaveDosMembros,
  useCampanha,
  useMembros,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { useCampanhaAoVivo, useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { Etiqueta, FundoDaCampanha } from '../comum'
import { siglaDoSistema } from '../textos'
import { MenuDaCampanha } from './MenuDaCampanha'
import { EmBreve, Secao } from './Secao'
import { SecaoConfiguracoes } from './SecaoConfiguracoes'
import { SecaoJogadores } from './SecaoJogadores'
import { SecaoVisaoGeral } from './SecaoVisaoGeral'
import { SECOES, useSecoes } from './secoes'

/**
 * O tempo real da página: dados da campanha, entrada e saída de jogadores, convites e o que muda a
 * Visão geral (sessões e documentos). Se quem saiu (ou a campanha) sumiu, volta para a grade.
 */
function useCampanhaNaTela(id: string, meuId: string | undefined) {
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

  useEventoDaCampanha('InvitesChanged', ({ campaignId }) => {
    if (campaignId === id) {
      void queryClient.invalidateQueries({ queryKey: chaveDosConvitesDaCampanha(id) })
      void queryClient.invalidateQueries({ queryKey: chaveDosMembros(id) })
    }
  })

  useEventoDaCampanha('SessionChanged', ({ campaignId }) => recarregarDetalhe(campaignId))
  useEventoDaCampanha('DocumentChanged', ({ campaignId }) => recarregarDetalhe(campaignId))
}

function Hero({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const mestre = detalhe.role === 'gm'
  return (
    <FundoDaCampanha url={detalhe.bannerUrl} className="camp-hero">
      <div aria-hidden="true" className="camp-hero-sombra" />
      <Link to="/campanhas" className="voltar-camp">
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.8} /> Campanhas
      </Link>
      <div className="relative mx-auto box-border flex w-full max-w-[1400px] flex-col gap-2.5 px-8 pb-10 max-lg:px-4 max-lg:pb-5">
        <div className="flex flex-wrap gap-2">
          <Etiqueta tom="hero">{siglaDoSistema(detalhe.system)}</Etiqueta>
          <Etiqueta tom="hero-forte">{mestre ? 'VOCÊ É O MESTRE' : 'JOGADOR'}</Etiqueta>
        </div>
        <FadeContent trigger="mount" duration={0.9}>
          <h1 className="m-0 font-cinzel text-5xl leading-[56px] font-bold break-words text-white max-lg:text-[28px] max-lg:leading-[34px]">
            {detalhe.name}
          </h1>
        </FadeContent>
      </div>
    </FundoDaCampanha>
  )
}

const TEXTOS_EM_BREVE = {
  sessoes: 'As próximas sessões da campanha vão aparecer aqui.',
  fichas: 'As fichas da mesa vão aparecer aqui.',
  documentos: 'Os documentos da campanha vão aparecer aqui.',
  rolagens: 'As rolagens da mesa vão aparecer aqui.',
  sair: 'Aqui você vai poder pedir para sair da campanha.',
} as const

function Campanha({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const { usuario } = useUsuario()
  const membros = useMembros(detalhe.id)
  const mestre = detalhe.role === 'gm'
  const visiveis = SECOES.filter((s) => !s.so || s.so === detalhe.role)
  const secoes = useSecoes(visiveis)

  const emBreve = (id: keyof typeof TEXTOS_EM_BREVE) => {
    const secao = visiveis.find((s) => s.id === id)
    if (!secao) return null
    return (
      <Secao
        key={id}
        id={id}
        titulo={secao.titulo}
        aberta={secoes.aberta(id)}
        onAlternar={secoes.alternar}
      >
        <EmBreve texto={TEXTOS_EM_BREVE[id]} />
      </Secao>
    )
  }

  return (
    <>
      <Hero detalhe={detalhe} />
      <div className="mx-auto box-border grid w-full max-w-[1400px] flex-auto grid-cols-[176px_minmax(0,1fr)] items-start gap-9 px-8 pt-8 pb-24 max-lg:block max-lg:px-4 max-lg:pt-1 max-lg:pb-14">
        <MenuDaCampanha
          secoes={visiveis}
          atual={secoes.atual}
          irPara={secoes.irPara}
          abrirTudo={secoes.abrirTudo}
          recolherTudo={secoes.recolherTudo}
        />
        <div className="min-w-0">
          <SecaoJogadores
            detalhe={detalhe}
            membros={membros.data}
            erroNosMembros={membros.isError}
            aberta={secoes.aberta('jogadores')}
            onAlternar={secoes.alternar}
          />
          <SecaoVisaoGeral
            detalhe={detalhe}
            meuId={usuario?.id}
            aberta={secoes.aberta('visao')}
            onAlternar={secoes.alternar}
            irPara={secoes.irPara}
          />
          {emBreve('sessoes')}
          {emBreve('fichas')}
          {emBreve('documentos')}
          {emBreve('rolagens')}
          {mestre && (
            <SecaoConfiguracoes
              detalhe={detalhe}
              aberta={secoes.aberta('configuracoes')}
              onAlternar={secoes.alternar}
            />
          )}
          {emBreve('sair')}
        </div>
      </div>
    </>
  )
}

export function CampanhaPage() {
  const { id = '' } = useParams()
  const { usuario } = useUsuario()
  const campanha = useCampanha(id)
  useCampanhaNaTela(id, usuario?.id)

  if (campanha.data) return <Campanha key={id} detalhe={campanha.data} />

  if (campanha.isError) {
    const naoExiste = isApiError(campanha.error) && campanha.error.status === 404
    return (
      <Pagina>
        <EstadoVazio
          titulo={naoExiste ? 'Campanha não encontrada' : 'Não foi possível abrir a campanha'}
          texto={
            naoExiste
              ? 'Ela não existe mais ou você não participa dela.'
              : 'Algo deu errado ao carregar. Tente de novo daqui a pouco.'
          }
          acoes={
            <Button asChild>
              <Link to="/campanhas">VOLTAR PARA CAMPANHAS</Link>
            </Button>
          }
        />
      </Pagina>
    )
  }

  return <Pagina>{null}</Pagina>
}
