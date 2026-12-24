import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Settings } from 'lucide-react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { useHero } from '@/components/layout/hero'
import { PaginaEmEspera } from '@/components/comum/ForaDoAr'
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
  type Pessoa,
} from '@/lib/api/campanhas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { useNaoLidasDaCampanha } from '@/lib/api/conversas'
import { chaveDoDocumento, chaveDosDocumentos } from '@/lib/api/documentos'
import { chaveDaFicha, chaveDasFichas } from '@/lib/api/fichas'
import { chaveDoMapa, useMapa } from '@/lib/api/mapa'
import { chaveDasRolagens } from '@/lib/api/rolagens'
import { chaveDosPedidosDeSaida } from '@/lib/api/saida'
import { chaveDasSessoes, type Sessao } from '@/lib/api/sessoes'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { useCampanhaAoVivo, useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { BotoesFlutuantes } from '@/components/comum/BotoesFlutuantes'
import { useCelular } from '@/features/agenda/useCelular'
import { useBandejaDaTela, useFecharBandejaAoSair } from '@/features/rolagens/estado'
import { BotaoDaBandeja, PainelDaBandeja } from '@/features/rolagens/PainelDaBandeja'
import { useBandejaAoVivo } from '@/features/rolagens/useBandejaAoVivo'
import { ModalSessao } from '@/features/sessoes/ModalSessao'
import { TourDaTela } from '@/features/tours/TourDaTela'
import {
  tourDaCampanhaDoJogador,
  tourDaCampanhaDoMestre,
} from '@/features/tours/definicoes/campanha'
import { Etiqueta, FundoDaCampanha } from '../comum'
import { siglaDoSistema } from '../textos'
import { PaginaDeConfiguracoes, TelaDeConfiguracoes } from './Configuracoes'
import { ModalSaida } from './ModalSaida'
import { ModalRemocao } from './ModalRemocao'
import { AREAS } from './areas'
import { BarraDaCampanha } from './BarraDaCampanha'
import { MenuLateral } from './MenuLateral'
import { Secao } from './Secao'
import { SecaoDocumentos } from './SecaoDocumentos'
import { SecaoFichas } from './SecaoFichas'
import { temItensDoGrupo } from './itensDoGrupo'
import { SecaoItensDoGrupo } from './SecaoItensDoGrupo'
import { SecaoJogadores } from './SecaoJogadores'
import { SecaoMapa } from './mapa/SecaoMapa'
import { SecaoMusicas } from './SecaoMusicas'
import { CartaoDaChamada } from '@/features/voz/CartaoDaChamada'
import { MusicaDaMesa } from '@/features/musica/MusicaDaMesa'
import { temMapasMentais } from './mapasMentais'
import { SecaoMapasMentais } from './SecaoMapasMentais'
import { temChat } from './chat'
import { SecaoChat } from './SecaoChat'
import { SecaoClocks } from './SecaoClocks'
import { SecaoVeiculos } from './SecaoVeiculos'
import { SecaoRolagens } from './SecaoRolagens'
import { SecaoSessoes } from './SecaoSessoes'
import { SecaoVisaoGeral } from './SecaoVisaoGeral'
import { ID_DO_CONTEUDO, useSecoes, type IdDaSecao, type ParteDasConfiguracoes } from './secoes'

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
    void queryClient.invalidateQueries({ queryKey: chaveDaFicha(characterId), exact: true })
  })

  // A API apaga o alfinete da ficha junto: o mapa busca de novo.
  useEventoDaCampanha('CharacterDeleted', ({ campaignId, characterId }) => {
    if (campaignId !== id) return
    queryClient.removeQueries({ queryKey: chaveDaFicha(characterId), exact: true })
    void queryClient.invalidateQueries({ queryKey: chaveDasFichas(id) })
    void queryClient.invalidateQueries({ queryKey: chaveDoMapa(id) })
  })

  // O mestre recebe todas as rolagens; o jogador, as dele.
  useEventoDaCampanha('RollCreated', ({ campaignId }) => {
    if (campaignId === id) void queryClient.invalidateQueries({ queryKey: chaveDasRolagens(id) })
  })
}

/**
 * O banner sobe por baixo do menu do site, como o hero da Início: o menu fica transparente sobre
 * ele e ganha fundo depois que o banner sai de baixo dele (pela altura avisada ao `useHero`).
 */
function useBannerSobOMenu() {
  const ref = useRef<HTMLDivElement>(null)
  const setAlturaDoHero = useHero((s) => s.setAltura)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => setAlturaDoHero(el.offsetHeight)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => {
      observador.disconnect()
      setAlturaDoHero(null)
    }
  }, [setAlturaDoHero])
  return ref
}

function Hero({
  detalhe,
  baixo,
  onEngrenagem,
}: {
  detalhe: DetalheDaCampanha
  /** No PC, fora da Mesa o banner é só uma faixa, para o conteúdo da área começar no alto. */
  baixo: boolean
  onEngrenagem: () => void
}) {
  const mestre = detalhe.role === 'gm'
  const banner = useBannerSobOMenu()
  return (
    <FundoDaCampanha
      ref={banner}
      url={detalhe.bannerUrl}
      className={cn('camp-hero', baixo && 'baixo')}
    >
      <div aria-hidden="true" className="camp-hero-sombra" />
      <Link to="/campanhas" className="voltar-camp" title="Voltar para Campanhas">
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.8} />
        <span className="voltar-camp-txt">Campanhas</span>
      </Link>
      {/* Mestre: Configurações; jogador: Sair da campanha. */}
      <button
        type="button"
        className="engrenagem-camp"
        aria-label={mestre ? 'Configurações da campanha' : 'Sair da campanha'}
        title={mestre ? 'Configurações' : 'Sair da campanha'}
        data-tour="campanha-engrenagem"
        onClick={onEngrenagem}
      >
        <Settings aria-hidden="true" size={18} strokeWidth={1.8} />
      </button>
      <div className="relative mx-auto box-border flex w-full max-w-[1400px] flex-col gap-2.5 px-8 pb-10 max-lg:px-4 max-lg:pb-5">
        <FadeContent trigger="mount" duration={0.9}>
          <h1 className="m-0 font-cinzel text-5xl leading-[56px] font-bold break-words text-white max-lg:text-[28px] max-lg:leading-[34px]">
            {detalhe.name}
          </h1>
        </FadeContent>
        <div className="flex flex-wrap gap-2">
          <Etiqueta tom="hero">{siglaDoSistema(detalhe.system)}</Etiqueta>
          <Etiqueta tom="hero-forte">{mestre ? 'VOCÊ É O MESTRE' : 'JOGADOR'}</Etiqueta>
        </div>
      </div>
    </FundoDaCampanha>
  )
}

/** Leva o mestre à parte das Configurações onde se liga a seção. */
function AbrirSecoes({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" size="linha" className="self-start" onClick={onClick}>
      <Settings aria-hidden="true" size={15} strokeWidth={1.8} /> ABRIR CONFIGURAÇÕES
    </Button>
  )
}

function Campanha({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const { usuario } = useUsuario()
  const membros = useMembros(detalhe.id)
  const mestre = detalhe.role === 'gm'
  const secoes = useSecoes(mestre)
  const mapa = useMapa(detalhe.id).data
  const fu = detalhe.system.slug === 'fu'
  const itensDoGrupo = temItensDoGrupo(detalhe)
  const chat = temChat(detalhe)
  const naoLidas = useNaoLidasDaCampanha(detalhe.id)
  const mapasMentais = temMapasMentais(detalhe)
  const mapaNaTela = mapa?.enabled && mapa.imageUrl ? { ...mapa, imageUrl: mapa.imageUrl } : null
  const [saidaAberta, setSaidaAberta] = useState(false)
  const [sessaoAberta, setSessaoAberta] = useState(false)
  const [sessaoEmEdicao, setSessaoEmEdicao] = useState<Sessao | null>(null)
  const [removendo, setRemovendo] = useState<Pessoa | null>(null)
  const [removerAberto, setRemoverAberto] = useState(false)

  const marcarSessao = () => {
    setSessaoEmEdicao(null)
    setSessaoAberta(true)
  }
  const editarSessao = (sessao: Sessao) => {
    setSessaoEmEdicao(sessao)
    setSessaoAberta(true)
  }
  const removerJogador = (jogador: Pessoa) => {
    setRemovendo(jogador)
    setRemoverAberto(true)
  }
  // O que esta campanha tem e esta pessoa vê (desligados, os mapas aparecem só para o mestre, que é
  // quem pode ligar); a área sem nenhuma seção some do menu.
  const existe = (id: IdDaSecao) =>
    (id !== 'mapa' || mestre || !!mapaNaTela) &&
    (id !== 'mapas-mentais' || mestre || mapasMentais) &&
    (id !== 'chat' || chat) &&
    (id !== 'itens' || itensDoGrupo) &&
    (id !== 'musicas' || mestre) &&
    (!id.startsWith('cf-') || mestre) &&
    ((id !== 'clocks' && id !== 'veiculos') || fu)
  const areas = AREAS.map((a) => ({ ...a, secoes: a.secoes.filter(existe) })).filter(
    (a) => a.secoes.length > 0,
  )
  const menu = {
    areas,
    area: secoes.area,
    atual: secoes.atual,
    irParaArea: secoes.irParaArea,
    irPara: secoes.irPara,
    ehNova: secoes.ehNova,
    naoLidas,
  }
  const bandejaAberta = useBandejaDaTela(detalhe.id).aberta
  const celular = useCelular()
  const configurando = secoes.area === 'config'
  // No celular as Configurações cobrem a tela, com a área de antes por baixo.
  const area = celular ? secoes.areaDaPagina : secoes.area
  useFecharBandejaAoSair(detalhe.id)
  useBandejaAoVivo(detalhe.id)

  return (
    <>
      <Hero
        detalhe={detalhe}
        baixo={area !== 'mesa'}
        onEngrenagem={() => (mestre ? secoes.abrirConfiguracoes() : setSaidaAberta(true))}
      />
      <div id={ID_DO_CONTEUDO} className="camp-corpo">
        <MenuLateral nome={detalhe.name} {...menu} />
        {/* As Configurações abrem pela engrenagem: não cabem mais itens na barra. */}
        <BarraDaCampanha
          {...menu}
          areas={areas.filter((a) => a.id !== 'config')}
          escondida={configurando}
        />
        {/* A chave refaz a entrada das seções a cada troca de área. */}
        <div key={area} className="min-w-0">
          {area === 'mesa' && (
            <>
              <CartaoDaChamada campanha={detalhe} />
              <SecaoVisaoGeral
                detalhe={detalhe}
                meuId={usuario?.id}
                aberta={secoes.aberta('visao')}
                onAlternar={secoes.alternar}
                onEditar={() => secoes.irPara('cf-dados')}
                onMarcarSessao={marcarSessao}
              />
              <SecaoSessoes
                detalhe={detalhe}
                aberta={secoes.aberta('sessoes')}
                onAlternar={secoes.alternar}
                onMarcar={marcarSessao}
                onEditar={editarSessao}
              />
              <SecaoRolagens
                detalhe={detalhe}
                meuId={usuario?.id}
                aberta={secoes.aberta('rolagens')}
                onAlternar={secoes.alternar}
              />
              {fu && (
                <SecaoClocks
                  detalhe={detalhe}
                  aberta={secoes.aberta('clocks')}
                  onAlternar={secoes.alternar}
                />
              )}
            </>
          )}
          {area === 'mapa' &&
            (mapaNaTela ? (
              <SecaoMapa
                detalhe={detalhe}
                mapa={mapaNaTela}
                meuId={usuario?.id}
                aberta={secoes.aberta('mapa')}
                onAlternar={secoes.alternar}
              />
            ) : (
              <Secao
                id="mapa"
                titulo="Mapa"
                aberta={secoes.aberta('mapa')}
                onAlternar={secoes.alternar}
              >
                <p className="m-0 text-muted-foreground">
                  Esta campanha ainda não tem mapa. Envie a imagem e ligue o mapa em Configurações.
                </p>
                <AbrirSecoes onClick={() => secoes.irPara('cf-secoes')} />
              </Secao>
            ))}
          {area === 'mental' &&
            (mapasMentais ? (
              <SecaoMapasMentais
                detalhe={detalhe}
                aberta={secoes.aberta('mapas-mentais')}
                onAlternar={secoes.alternar}
              />
            ) : (
              <Secao
                id="mapas-mentais"
                titulo="Mapas mentais"
                aberta={secoes.aberta('mapas-mentais')}
                onAlternar={secoes.alternar}
              >
                <p className="m-0 text-muted-foreground">
                  Os mapas mentais estão desligados nesta campanha. Ligue em Configurações.
                </p>
                <AbrirSecoes onClick={() => secoes.irPara('cf-secoes')} />
              </Secao>
            ))}
          {area === 'chat' &&
            (chat ? (
              usuario && <SecaoChat campanhaId={detalhe.id} meuId={usuario.id} />
            ) : (
              <p className="py-8 text-muted-foreground">O chat desta campanha está desligado.</p>
            ))}
          {area === 'documentos' && (
            <SecaoDocumentos
              detalhe={detalhe}
              aberta={secoes.aberta('documentos')}
              onAlternar={secoes.alternar}
            />
          )}
          {area === 'grupo' && (
            <>
              <SecaoJogadores
                detalhe={detalhe}
                membros={membros.data}
                erroNosMembros={membros.isError}
                aberta={secoes.aberta('jogadores')}
                onAlternar={secoes.alternar}
                onRemover={removerJogador}
                meuId={usuario?.id}
              />
              <SecaoFichas
                detalhe={detalhe}
                meuId={usuario?.id}
                aberta={secoes.aberta('fichas')}
                onAlternar={secoes.alternar}
              />
              {itensDoGrupo && (
                <SecaoItensDoGrupo
                  detalhe={detalhe}
                  meuId={usuario?.id}
                  aberta={secoes.aberta('itens')}
                  onAlternar={secoes.alternar}
                />
              )}
              {fu && (
                <SecaoVeiculos
                  detalhe={detalhe}
                  aberta={secoes.aberta('veiculos')}
                  onAlternar={secoes.alternar}
                />
              )}
            </>
          )}
          {area === 'musica' && mestre && (
            <SecaoMusicas
              detalhe={detalhe}
              aberta={secoes.aberta('musicas')}
              onAlternar={secoes.alternar}
            />
          )}
          {area === 'config' && (
            <PaginaDeConfiguracoes
              parte={secoes.atual as ParteDasConfiguracoes}
              irPara={secoes.irPara}
              detalhe={detalhe}
              membros={membros.data}
              onRemover={removerJogador}
            />
          )}
        </div>
      </div>
      {celular && configurando && (
        <TelaDeConfiguracoes
          parte={secoes.parte}
          irPara={secoes.irPara}
          detalhe={detalhe}
          membros={membros.data}
          onRemover={removerJogador}
        />
      )}
      <TourDaTela
        tour={mestre ? tourDaCampanhaDoMestre : tourDaCampanhaDoJogador}
        pronto={!membros.isPending}
        bloqueado={configurando}
      />
      <BotoesFlutuantes>
        <BotaoDaBandeja campanha={detalhe} />
      </BotoesFlutuantes>
      <MusicaDaMesa campanhaId={detalhe.id} />
      {bandejaAberta && (
        <PainelDaBandeja campanha={detalhe} como={celular ? 'gaveta' : 'flutuante'} />
      )}
      {!mestre && (
        <ModalSaida aberto={saidaAberta} onFechar={() => setSaidaAberta(false)} detalhe={detalhe} />
      )}
      {mestre && (
        <>
          <ModalSessao
            aberto={sessaoAberta}
            onFechar={() => setSessaoAberta(false)}
            campanhaId={detalhe.id}
            sessao={sessaoEmEdicao}
          />
          <ModalRemocao
            campanhaId={detalhe.id}
            jogador={removendo}
            aberto={removerAberto}
            onFechar={() => setRemoverAberto(false)}
          />
        </>
      )}
    </>
  )
}

export function CampanhaPage() {
  const { id = '' } = useParams()
  const { usuario } = useUsuario()
  const campanha = useCampanha(id)
  useCampanhaNaTela(id, usuario?.id)

  const queda = useErroDeQueda(campanha.error)

  if (campanha.data) return <Campanha key={id} detalhe={campanha.data} />

  if (queda) return <PaginaEmEspera />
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

  return <PaginaEmEspera />
}
