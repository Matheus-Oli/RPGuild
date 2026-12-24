import {
  ArrowLeft,
  BookOpen,
  Dices,
  ExternalLink,
  Map as Mapa,
  MessageCircle,
  Music,
  ScrollText,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { PaginaEmEspera } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { BotaoDeTema } from '@/components/layout/BotaoDeTema'
import { Sininho } from '@/components/layout/Sininho'
import { Button } from '@/components/ui/button'
import { DocumentosNaJanela } from '@/features/fichas/janela/DocumentosNaJanela'
import { useMapaNaTela } from '@/features/fichas/janela/useMapaNaTela'
import { MusicaDaMesa } from '@/features/musica/MusicaDaMesa'
import { useBandejaDaTela, useFecharBandejaAoSair } from '@/features/rolagens/estado'
import { PainelDaBandeja } from '@/features/rolagens/PainelDaBandeja'
import { useBandejaAoVivo } from '@/features/rolagens/useBandejaAoVivo'
import { useChamada } from '@/features/voz/estado'
import { useCampanha, useMembros, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFichas } from '@/lib/api/fichas'
import { useMapa } from '@/lib/api/mapa'
import { useUsuario } from '@/lib/api/me'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { useCelular } from '@/lib/useCelular'
import { cn } from '@/lib/utils'
import { temChat } from '../pagina/chat'
import { ancoraDaSecao } from '../pagina/secoes'
import { useCampanhaNaTela } from '../pagina/useCampanhaNaTela'
import { ChatNaSessao } from './ChatNaSessao'
import { Divisoria } from './Divisoria'
import { FichaNaSessao } from './FichaNaSessao'
import { GrupoNaSessao } from './GrupoNaSessao'
import { MapaNaSessao } from './MapaNaSessao'
import { MusicaNaSessao } from './MusicaNaSessao'
import { Painel } from './Painel'
import {
  COLUNAS,
  LARGURA_MAXIMA,
  LARGURA_MINIMA,
  LARGURA_PADRAO,
  usePreferenciasDaSessao,
  type IdDaColuna,
  type IdDaParte,
} from './partes'
import { VozNoTopo } from './VozNoTopo'

/** Quem cresce para ocupar o que sobra: a primeira destas que estiver na tela. */
const QUEM_CRESCE: IdDaColuna[] = ['mapa', 'ficha', 'lado', 'bandeja']

/** O menor tamanho do chat e dos documentos, um em cima do outro. */
const ALTURA_MINIMA = 180

function Sessao({ campanha }: { campanha: DetalheDaCampanha }) {
  const { usuario } = useUsuario()
  const meuId = usuario?.id
  const mestre = campanha.role === 'gm'
  const membros = useMembros(campanha.id)
  const fichas = useFichas(campanha.id)
  const mapaCarregando = useMapa(campanha.id).isPending
  const mapa = useMapaNaTela(campanha.id)
  const {
    escondidas,
    larguras,
    fichas: escolhidas,
    documentos,
    alturaDoChat,
    mudar,
  } = usePreferenciasDaSessao()
  /** O que estava escondido antes do "Ver só o mapa", para voltar como era. */
  const [antesDoMapa, setAntesDoMapa] = useState<IdDaParte[] | null>(null)
  /** A ficha que o mestre abriu no lugar do grupo. */
  const [fichaDoMestre, setFichaDoMestre] = useState<string | null>(null)

  const minhas = (fichas.data ?? []).filter((f) => f.owner.userId === meuId && !f.isNpc)
  const minhaFicha = minhas.find((f) => f.id === escolhidas[campanha.id]) ?? minhas[0]
  const fichaAberta = mestre ? (fichaDoMestre ?? undefined) : minhaFicha?.id
  const fichaVisivel = !escondidas.includes('ficha')

  useCampanhaNaTela(campanha.id, meuId, fichaVisivel ? fichaAberta : undefined)
  useBandejaAoVivo(campanha.id)
  useFecharBandejaAoSair(campanha.id)

  // A bandeja aberta é a mesma do resto do site: a ficha também pode abrir (um pedido pronto).
  const bandeja = useBandejaDaTela(campanha.id)
  const comBandeja = !escondidas.includes('bandeja')
  const { abrir, fechar } = bandeja
  useEffect(() => {
    if (comBandeja) abrir()
    else fechar()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `abrir` e `fechar` mudam a cada render
  }, [comBandeja, campanha.id])

  const esconder = (id: IdDaParte) => {
    setAntesDoMapa(null)
    mudar((p) => ({ escondidas: [...p.escondidas.filter((x) => x !== id), id] }))
  }
  const mostrar = (id: IdDaParte) => {
    setAntesDoMapa(null)
    mudar((p) => ({ escondidas: p.escondidas.filter((x) => x !== id) }))
  }
  const visivel = (id: IdDaParte) => (id === 'bandeja' ? bandeja.aberta : !escondidas.includes(id))

  // O jogador não vê a parte do mapa se a campanha não tem um; o mestre vê como ligar.
  const temMapa = !!mapa || mestre
  const partes: { id: IdDaParte; nome: string; icone: LucideIcon }[] = [
    mestre
      ? { id: 'ficha', nome: 'Grupo', icone: Users }
      : { id: 'ficha', nome: 'Ficha', icone: ScrollText },
    ...(temMapa ? [{ id: 'mapa' as const, nome: 'Mapa', icone: Mapa }] : []),
    { id: 'chat', nome: 'Chat', icone: MessageCircle },
    { id: 'documentos', nome: 'Documentos', icone: BookOpen },
    { id: 'bandeja', nome: 'Bandeja', icone: Dices },
    { id: 'musica', nome: 'Música', icone: Music },
  ]
  const nomeDe = (id: IdDaColuna) =>
    id === 'lado' ? 'Chat e documentos' : (partes.find((p) => p.id === id)?.nome ?? '')

  const comChat = visivel('chat')
  const comDocumentos = visivel('documentos')
  // Quem está na chamada vê a voz no lugar do texto; dá para espiar o texto, até entrar ou sair de novo.
  const naVoz = useChamada((s) => s.campanha?.id === campanha.id && s.status !== 'fora')
  const [espiando, setEspiando] = useState(false)
  const [estavaNaVoz, setEstavaNaVoz] = useState(naVoz)
  if (estavaNaVoz !== naVoz) {
    setEstavaNaVoz(naVoz)
    setEspiando(false)
  }
  const mostraVoz = (naVoz && !espiando) || !temChat(campanha)
  // Esconder os documentos não desmonta: o que não foi salvo no que está aberto continua lá.
  const [documentosMontados, setDocumentosMontados] = useState(comDocumentos)
  if (comDocumentos && !documentosMontados) setDocumentosMontados(true)

  const naTela = (id: IdDaColuna) =>
    id === 'lado' ? comChat || comDocumentos : partes.some((p) => p.id === id) && visivel(id)
  const colunas = COLUNAS.filter(naTela)
  const cresce = QUEM_CRESCE.find((id) => colunas.includes(id))
  const soOMapa = antesDoMapa !== null
  const alternarSoOMapa = () => {
    if (antesDoMapa) {
      mudar(() => ({ escondidas: antesDoMapa }))
      setAntesDoMapa(null)
    } else {
      setAntesDoMapa(escondidas)
      mudar(() => ({ escondidas: ['ficha', 'chat', 'documentos', 'bandeja'] }))
    }
  }

  const daFicha = (): ReactNode => {
    const aFicha = (fichas.data ?? []).find((f) => f.id === fichaAberta)
    const abrirInteira = fichaAberta && (
      <Link
        to={`/campanhas/${campanha.id}/fichas/${fichaAberta}`}
        className="ss-icone"
        aria-label="Abrir a ficha inteira"
        title="Abrir a ficha inteira (sai do Modo sessão)"
      >
        <ExternalLink aria-hidden="true" size={16} strokeWidth={1.8} />
      </Link>
    )
    const aberta = fichaAberta && (
      <FichaNaSessao
        key={fichaAberta}
        fichaId={fichaAberta}
        campanha={campanha}
        aoSumir={() => setFichaDoMestre(null)}
      />
    )
    if (mestre)
      return (
        <Painel
          icone={fichaAberta ? ScrollText : Users}
          titulo={fichaAberta ? (aFicha?.name ?? 'Ficha') : 'Grupo'}
          aoEsconder={() => esconder('ficha')}
          acoes={
            fichaAberta && (
              <>
                <button type="button" className="ss-bt" onClick={() => setFichaDoMestre(null)}>
                  <ArrowLeft aria-hidden="true" size={15} strokeWidth={2} /> Grupo
                </button>
                {abrirInteira}
              </>
            )
          }
        >
          {aberta || (
            <GrupoNaSessao
              campanha={campanha}
              membros={membros.data ?? []}
              fichas={fichas.data ?? []}
              aoAbrirFicha={setFichaDoMestre}
            />
          )}
        </Painel>
      )
    return (
      <Painel
        icone={ScrollText}
        titulo="Ficha"
        aoEsconder={() => esconder('ficha')}
        acoes={abrirInteira}
      >
        {minhas.length > 1 && (
          <div className="ss-pilulas" role="group" aria-label="Qual ficha usar">
            {minhas.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={f.id === minhaFicha?.id}
                title={f.name}
                onClick={() => mudar((p) => ({ fichas: { ...p.fichas, [campanha.id]: f.id } }))}
              >
                {f.name}
              </button>
            ))}
          </div>
        )}
        {aberta ||
          (fichas.isSuccess && (
            <div className="ss-aviso">
              <p>Você ainda não tem ficha nesta campanha.</p>
              <Link className="ss-bt" to={`/campanhas/${campanha.id}#${ancoraDaSecao('fichas')}`}>
                Criar a ficha
              </Link>
            </div>
          ))}
      </Painel>
    )
  }

  const daColuna: Record<IdDaColuna, () => ReactNode> = {
    ficha: daFicha,
    mapa: () =>
      mapa ? (
        <MapaNaSessao
          detalhe={campanha}
          mapa={mapa}
          meuId={meuId}
          soOMapa={soOMapa}
          aoAlternarSoOMapa={alternarSoOMapa}
          aoEsconder={() => esconder('mapa')}
        />
      ) : (
        <Painel icone={Mapa} titulo="Mapa" aoEsconder={() => esconder('mapa')}>
          {!mapaCarregando && (
            <div className="ss-aviso">
              <p>Esta campanha ainda não tem mapa. Envie a imagem e ligue o mapa.</p>
              <Link
                className="ss-bt"
                to={`/campanhas/${campanha.id}#${ancoraDaSecao('cf-secoes')}`}
              >
                Abrir as Configurações
              </Link>
            </div>
          )}
        </Painel>
      ),
    lado: () => (
      <>
        {comChat && meuId && (
          <div
            className={cn('ss-metade', comDocumentos && 'ss-metade-chat')}
            style={
              alturaDoChat ? ({ '--altura': `${alturaDoChat}px` } as CSSProperties) : undefined
            }
          >
            <ChatNaSessao
              campanha={campanha}
              meuId={meuId}
              naVoz={naVoz}
              mostraVoz={mostraVoz}
              aoTrocar={() => setEspiando((v) => !v)}
              aoEsconder={() => esconder('chat')}
            />
          </div>
        )}
        {comChat && comDocumentos && (
          <Divisoria
            nome="Chat"
            muda="anterior"
            deitada
            minimo={ALTURA_MINIMA}
            maximo={window.innerHeight - ALTURA_MINIMA * 2}
            aoMudar={(altura) => mudar(() => ({ alturaDoChat: altura }))}
            aoRestaurar={() => mudar(() => ({ alturaDoChat: null }))}
          />
        )}
        {documentosMontados && (
          <div className="ss-metade" hidden={!comDocumentos}>
            <Painel icone={BookOpen} titulo="Documentos" aoEsconder={() => esconder('documentos')}>
              <AreaDeRolagem rotulo="Documentos">
                <div className="jc-corpo ss-documentos">
                  <DocumentosNaJanela
                    campanha={campanha}
                    documentoId={documentos[campanha.id] ?? null}
                    aoTrocar={(id) =>
                      mudar((p) => ({ documentos: { ...p.documentos, [campanha.id]: id } }))
                    }
                  />
                </div>
              </AreaDeRolagem>
            </Painel>
          </div>
        )}
      </>
    ),
    bandeja: () => (
      <PainelDaBandeja
        campanha={campanha}
        como="painel"
        fichaId={fichaAberta}
        aoFechar={() => esconder('bandeja')}
      />
    ),
  }

  const mudarLargura = (id: IdDaColuna, largura: number | undefined) =>
    mudar((p) => ({ larguras: { ...p.larguras, [id]: largura } }))

  return (
    <div className="ss">
      <header className="ss-topo">
        <Link to={`/campanhas/${campanha.id}`} className="ss-bt ss-sair">
          <X aria-hidden="true" size={16} strokeWidth={2} /> Sair da sessão
        </Link>
        <h1 title={campanha.name}>{campanha.name}</h1>
        <nav className="ss-partes" aria-label="Partes da tela">
          {partes.map(({ id, nome, icone: Icone }) => (
            <button
              key={id}
              type="button"
              aria-pressed={visivel(id)}
              title={visivel(id) ? `Esconder: ${nome}` : `Mostrar: ${nome}`}
              onClick={() => {
                // A ficha pode ter aberto a bandeja escondida: aí o botão fecha.
                if (visivel(id)) esconder(id)
                else mostrar(id)
                if (id === 'bandeja') bandeja.alternar()
              }}
            >
              <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
              <span>{nome}</span>
            </button>
          ))}
        </nav>
        <div className="ss-topo-lado">
          {!(comChat && mostraVoz) && (
            <VozNoTopo
              campanha={campanha}
              comEntrar={!comChat}
              aoAbrirChat={() => {
                mostrar('chat')
                setEspiando(false)
              }}
            />
          )}
          <Sininho />
          <BotaoDeTema cor="var(--tinta)" />
        </div>
      </header>
      <main className="ss-meio">
        {colunas.length === 0 && (
          <p className="ss-aviso">Tudo escondido. Escolha em cima o que você quer ver.</p>
        )}
        {COLUNAS.map((id) => {
          const visivelAgora = colunas.includes(id)
          if (!visivelAgora && !(id === 'lado' && documentosMontados)) return null
          const i = colunas.indexOf(id)
          const antes = colunas[i - 1]
          // A alça mexe na coluna do lado de fora; a que cresce fica com o que sobrar.
          const muda = antes && cresce && (i <= colunas.indexOf(cresce) ? antes : id)
          return (
            <Fragment key={id}>
              {muda && (
                <Divisoria
                  nome={nomeDe(muda)}
                  muda={muda === antes ? 'anterior' : 'proxima'}
                  minimo={LARGURA_MINIMA}
                  maximo={LARGURA_MAXIMA}
                  aoMudar={(largura) => mudarLargura(muda, largura)}
                  aoRestaurar={() => mudarLargura(muda, undefined)}
                />
              )}
              <div
                className={cn('ss-coluna', id === cresce && 'cresce')}
                hidden={!visivelAgora}
                style={{ '--largura': `${larguras[id] ?? LARGURA_PADRAO[id]}px` } as CSSProperties}
              >
                {daColuna[id]()}
              </div>
            </Fragment>
          )
        })}
      </main>
      {visivel('musica') && <MusicaNaSessao campanhaId={campanha.id} />}
      <MusicaDaMesa campanhaId={campanha.id} />
    </div>
  )
}

/**
 * `/campanhas/:id/sessao`: a tela única para jogar no computador. Ficha (ou o grupo, para o mestre),
 * mapa, chat com voz, bandeja e música, cada parte com o tamanho que a pessoa quiser.
 */
export function ModoSessaoPage() {
  const { id = '' } = useParams()
  const campanha = useCampanha(id)
  const queda = useErroDeQueda(campanha.error)
  const celular = useCelular()

  if (celular)
    return (
      <Pagina>
        <EstadoVazio
          titulo="O Modo sessão é para o computador"
          texto="Ele junta ficha, mapa e bandeja numa tela só, e isso não cabe aqui. A campanha funciona normalmente no celular."
          acoes={
            <Button asChild>
              <Link to={`/campanhas/${id}`}>VOLTAR PARA A CAMPANHA</Link>
            </Button>
          }
        />
      </Pagina>
    )
  if (campanha.data) return <Sessao key={id} campanha={campanha.data} />
  if (campanha.isError && !queda)
    return (
      <Pagina>
        <EstadoVazio
          titulo="Não foi possível abrir a sessão"
          texto="A campanha não existe mais, você não participa dela ou algo deu errado ao carregar."
          acoes={
            <Button asChild>
              <Link to="/campanhas">VOLTAR PARA CAMPANHAS</Link>
            </Button>
          }
        />
      </Pagina>
    )
  return <PaginaEmEspera />
}
