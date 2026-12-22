import { useQueryClient } from '@tanstack/react-query'
import { ReactFlowProvider, useReactFlow, useViewportStore } from '@xyflow/react'
import {
  ArrowLeft,
  CloudCheck,
  CloudOff,
  CloudUpload,
  Eye,
  History,
  Lock,
  LockOpen,
  Maximize,
  Minus,
  Plus,
  Redo2,
  Trash2,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { PaginaEmEspera } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { BotaoDeSom } from '@/components/layout/BotaoDeSom'
import { Button } from '@/components/ui/button'
import { mesaNoMenu, useMesaNaTela } from '@/features/musica/estado'
import { MusicaDaMesa } from '@/features/musica/MusicaDaMesa'
import { useCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarMapaMental,
  chaveDoMapaMental,
  chaveDosComentarios,
  editarMapaMental,
  useComentarios,
  useMapaMental,
  type ComentarioDoMapaMental,
  type MapaMental,
} from '@/lib/api/mapasMentais'
import { isApiError } from '@/lib/api/problem'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { avisar } from '@/lib/avisos'
import {
  useCampanhaAoVivo,
  useEventoDaCampanha,
  useReconexaoDaCampanha,
} from '@/lib/tempo-real/campanha'
import { ancoraDaSecao } from '../campanhas/pagina/secoes'
import { BalaoDeComentario } from './BalaoDeComentario'
import { BarraDeFerramentas } from './BarraDeFerramentas'
import { Botao } from './Botao'
import type { Selo } from './contexto'
import { EditorDoQuadro } from './EditorDoQuadro'
import { linkServe, subirFotoDoItem } from './extras'
import { FerramentasDaSelecao } from './FerramentasDaSelecao'
import { FOLGA_DAS_BARRAS, TAMANHO_DO_BALAO, type Ponto } from './geometria'
import { HistoricoDoMapa } from './HistoricoDoMapa'
import { ModalDoMapaMental } from './ModalDoMapaMental'
import { ModalExcluirMapa } from './ModalExcluirMapa'
import { PainelDoItem, type AbaDoItem } from './PainelDoItem'
import { Ponteiros } from './Ponteiros'
import { Presentes } from './Presentes'
import { Quadro } from './Quadro'
import { useMandarPonteiro } from './useMandarPonteiro'
import type { Ferramenta, Pincel } from './useCriarNoQuadro'
import { useTeclasDoQuadro } from './useTeclasDoQuadro'

const voltarPara = (campanhaId: string) =>
  `/campanhas/${campanhaId}#${ancoraDaSecao('mapas-mentais')}`

const GRAVACAO = {
  salvo: { icone: CloudCheck, texto: 'Salvo' },
  salvando: { icone: CloudUpload, texto: 'Salvando…' },
  'sem-conexao': { icone: CloudOff, texto: 'Sem conexão. Tentando de novo…' },
  leitura: { icone: Eye, texto: 'Só leitura' },
} as const

/** Com menos que isto livre à esquerda, o painel está embaixo, e não do lado (px). */
const FOLGA_DO_LADO = 100
/** O card que nasce de uma foto (no espaço do quadro). */
const LARGURA_DA_FOTO = 280
const PINCEL_INICIAL: Pincel = { forma: 'retangulo', cor: null, grossura: 1 }

function Tela({ mapa, campanha }: { mapa: MapaMental; campanha: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { fitView, zoomIn, zoomOut, zoomTo, getViewport, setViewport, screenToFlowPosition } =
    useReactFlow()
  const zoom = useViewportStore((v) => Math.round(v.transform[2] * 100))
  const [ferramenta, setFerramenta] = useState<Ferramenta>('mover')
  const [ligandoDe, setLigandoDe] = useState<string | null>(null)
  /** O ponto de um comentário novo, que só vai para o quadro com o primeiro texto. */
  const [novoComentario, setNovoComentario] = useState<Ponto | null>(null)
  const fixado = useRef<string | null>(null)
  const [comRascunho, setComRascunho] = useState(false)
  const [pincel, setPincel] = useState(PINCEL_INICIAL)
  const [renomeando, setRenomeando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [travando, setTravando] = useState(false)
  const [painel, setPainel] = useState<{ id: string; aba: AbaDoItem } | null>(null)
  const [historico, setHistorico] = useState(false)
  const mestre = campanha.role === 'gm'
  const podeEditar = mestre || !mapa.locked
  const comMusica = useMesaNaTela((s) => mesaNoMenu(s.mesa))

  const recarregar = useCallback(
    () =>
      void queryClient.invalidateQueries({
        queryKey: chaveDoMapaMental(campanha.id, mapa.id),
      }),
    [queryClient, campanha.id, mapa.id],
  )

  // O editor nasce uma vez com o mapa que chegou; daí em diante, as mudanças entram pelos métodos.
  const [editor] = useState(
    () =>
      new EditorDoQuadro(mapa, podeEditar, {
        aoRecusar: (erro) => {
          avisar(mensagemDoErro(erro), 'erro')
          recarregar()
        },
        recarregar,
      }),
  )
  const estado = useSyncExternalStore(editor.assinar, editor.ver)
  useEffect(() => {
    const avisarAoSair = (e: BeforeUnloadEvent) => {
      if (editor.faltaGravar()) e.preventDefault()
    }
    window.addEventListener('beforeunload', avisarAoSair)
    return () => window.removeEventListener('beforeunload', avisarAoSair)
  }, [editor])

  useEffect(() => editor.receberInteiro(mapa), [editor, mapa])
  useEffect(() => editor.permitirEditar(podeEditar), [editor, podeEditar])

  const comentarios = useComentarios(campanha.id, mapa.id).data
  const porItem = useMemo(() => {
    const itens = new Map<string, ComentarioDoMapaMental[]>()
    comentarios?.forEach((c) => itens.set(c.nodeId, [...(itens.get(c.nodeId) ?? []), c]))
    return itens
  }, [comentarios])
  const quantosPorItem = useMemo(
    () => new Map([...porItem].map(([id, c]) => [id, c.length])),
    [porItem],
  )

  const autores = useMemo(
    () => new Map([...porItem].map(([id, [c]]) => [id, { nome: c.authorName, userId: c.userId }])),
    [porItem],
  )

  useEventoDaCampanha('MindMapChanged', ({ mindMapId, action, change }) => {
    if (mindMapId !== mapa.id) return
    if (change) editor.receber(change)
    else if (action === 'deleted') {
      if (!mestre) avisar(`O mestre excluiu o mapa mental ${mapa.name}.`)
      void navigate(voltarPara(campanha.id))
    } else if (action === 'comments')
      void queryClient.invalidateQueries({ queryKey: chaveDosComentarios(campanha.id, mapa.id) })
    else recarregar()
  })
  useReconexaoDaCampanha(recarregar)

  const mudar = async (mudanca: { name?: string; locked?: boolean }) => {
    await editarMapaMental(campanha.id, mapa.id, mudanca)
    recarregar()
  }

  const gravacao = GRAVACAO[podeEditar ? estado.gravacao : 'leitura']
  // O painel aberto acompanha o item selecionado.
  const idUnico = estado.selecionados.size === 1 ? [...estado.selecionados][0] : null
  const noDoItemUnico = idUnico ? estado.conteudo.nos.get(idUnico) : undefined
  const noDoPainel = painel && estado.conteudo.nos.get(idUnico ?? painel.id)
  const balaoAberto =
    noDoItemUnico?.type === 'comment' && !estado.emTransito.size ? noDoItemUnico : null
  const vazio = estado.conteudo.nos.size <= 1
  const mandarPonteiro = useMandarPonteiro(campanha.id, mapa.id)

  const escolher = useCallback((f: Ferramenta) => {
    setFerramenta(f)
    setNovoComentario(null)
    setLigandoDe(null)
  }, [])
  // O mestre travou no meio: a ferramenta que estava na mão não vale mais.
  const naMao = podeEditar ? ferramenta : 'mover'
  useTeclasDoQuadro({ editor, podeEditar, ligado: !historico, aoEscolher: escolher })

  const abrirSelo = useCallback(
    (id: string, selo: Selo) => {
      const link = editor.ver().conteudo.nos.get(id)?.link
      if (selo !== 'link') setPainel({ id, aba: selo === 'nota' ? 'detalhes' : 'comentarios' })
      else if (link && linkServe(link)) window.open(link, '_blank', 'noopener')
    },
    [editor],
  )

  /** O painel fica do lado (PC) ou embaixo (celular): o item vai para o meio do que sobrou. */
  const tirarDeBaixo = useCallback(
    (id: string, coberto: DOMRect) => {
      const caixa = editor.caixa(id)
      if (!caixa) return
      const { x, y, zoom } = getViewport()
      const [esquerda, cima] = [caixa.x * zoom + x, caixa.y * zoom + y]
      const [largura, altura] = [caixa.width * zoom, caixa.height * zoom]
      const cobre =
        esquerda + largura > coberto.left &&
        esquerda < coberto.right &&
        cima + altura > coberto.top &&
        cima < coberto.bottom
      if (!cobre) return
      const doLado = coberto.left > FOLGA_DO_LADO
      const meioX = doLado ? coberto.left / 2 : window.innerWidth / 2
      const meioY = doLado ? cima + altura / 2 : coberto.top / 2
      void setViewport(
        { x: x + meioX - esquerda - largura / 2, y: y + meioY - cima - altura / 2, zoom },
        { duration: 300 },
      )
    },
    [editor, getViewport, setViewport],
  )

  /** Põe o balão no quadro e espera a API ter ele, para o comentário poder entrar. */
  const fixarComentario = async ({ x, y }: Ponto) => {
    // O balão que ficou de uma tentativa que falhou no meio serve.
    const antes = fixado.current
    const id =
      antes && editor.ver().conteudo.nos.has(antes)
        ? antes
        : editor.criar({ type: 'comment', x, y: y - TAMANHO_DO_BALAO })
    fixado.current = id
    return (await editor.gravado(id)) ? id : null
  }

  /** A foto escolhida na barra vira um card no meio do que está à vista. */
  const porFoto = async (arquivo: File) => {
    escolher('mover')
    setEnviandoFoto(true)
    const image = await subirFotoDoItem(arquivo)
    setEnviandoFoto(false)
    if (!image) return
    const meio = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
    const width = LARGURA_DA_FOTO
    const altura = (width * image.height) / image.width
    editor.criar({ type: 'card', x: meio.x - width / 2, y: meio.y - altura / 2, width, image })
  }

  const alternarTrava = async () => {
    setTravando(true)
    try {
      await mudar({ locked: !mapa.locked })
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    } finally {
      setTravando(false)
    }
  }

  return (
    <div className="mm-tela">
      <Quadro
        editor={editor}
        podeEditar={podeEditar}
        comentarios={quantosPorItem}
        ferramenta={naMao}
        pincel={pincel}
        ligandoDe={ligandoDe}
        aoTocarParaLigar={(id) => {
          if (!ligandoDe) return setLigandoDe(id)
          editor.ligar(ligandoDe, id)
          escolher('mover')
        }}
        aoCriar={() => setFerramenta('mover')}
        autores={autores}
        aoComentar={(onde) => {
          editor.selecionar([])
          setComRascunho(false)
          setNovoComentario(onde)
          fixado.current = null
        }}
        // Um texto já começado não se perde por um toque fora.
        aoTocarNoQuadro={() => !comRascunho && setNovoComentario(null)}
        aoAbrirSelo={abrirSelo}
        aoMoverPonteiro={mandarPonteiro}
        rotulo={`Mapa mental ${mapa.name}`}
      >
        <Ponteiros campanhaId={campanha.id} mapaId={mapa.id} />
      </Quadro>
      {(naMao === 'mover' || naMao === 'selecionar') && (
        <FerramentasDaSelecao
          // A cor aberta de um item não continua aberta no próximo.
          key={[...estado.selecionados, ...estado.ligacoesSelecionadas].join()}
          editor={editor}
          estado={estado}
          podeEditar={podeEditar}
          abrirPainel={(id, aba) => setPainel({ id, aba })}
          aoLigar={(id) => {
            setFerramenta('ligar')
            setLigandoDe(id)
          }}
        />
      )}
      {(novoComentario || balaoAberto) && (
        <BalaoDeComentario
          key={balaoAberto && !novoComentario ? `balao-${balaoAberto.id}` : 'balao-novo'}
          onde={novoComentario ?? { x: balaoAberto!.x, y: balaoAberto!.y + TAMANHO_DO_BALAO }}
          novo={!!novoComentario}
          podeEditar={podeEditar}
          aoFechar={() => {
            setNovoComentario(null)
            editor.selecionar([])
          }}
          aoApagar={balaoAberto ? () => editor.apagar(balaoAberto.id) : undefined}
          partes={{
            campanhaId: campanha.id,
            mapaId: mapa.id,
            mestre,
            podeComentar: podeEditar,
            comentarios: (!novoComentario && balaoAberto && porItem.get(balaoAberto.id)) || [],
            itemId: novoComentario ? () => fixarComentario(novoComentario) : balaoAberto!.id,
            aoEscrever: setComRascunho,
            aoComentar: () => setNovoComentario(null),
            aoApagar: (id) => {
              // Sem nenhum comentário, o balão não serve para mais nada.
              const sobrou = balaoAberto && porItem.get(balaoAberto.id)?.some((c) => c.id !== id)
              if (balaoAberto && !sobrou) editor.apagar(balaoAberto.id)
            },
          }}
        />
      )}
      {podeEditar && (
        <BarraDeFerramentas
          ferramenta={naMao}
          aoEscolher={escolher}
          pincel={pincel}
          aoMudarPincel={setPincel}
          enviandoFoto={enviandoFoto}
          aoEscolherFoto={(arquivo) => void porFoto(arquivo)}
        />
      )}
      <header className="mm-topo">
        <div className="mm-painel min-w-0">
          <Link
            to={voltarPara(campanha.id)}
            className="mm-botao"
            title={`Voltar para ${campanha.name}`}
          >
            <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.8} />
            <span className="sr-only">Voltar para {campanha.name}</span>
          </Link>
          <h1 className="mm-nome">
            {podeEditar ? (
              <button type="button" title="Renomear" onClick={() => setRenomeando(true)}>
                {mapa.name}
              </button>
            ) : (
              mapa.name
            )}
          </h1>
          <span className="mm-gravacao" role="status" title={gravacao.texto}>
            <gravacao.icone aria-hidden="true" size={17} strokeWidth={1.8} />
            <span className={gravacao === GRAVACAO['sem-conexao'] ? 'max-lg:sr-only' : 'sr-only'}>
              {gravacao.texto}
            </span>
          </span>
        </div>
        <Presentes campanha={campanha} mapaId={mapa.id} />
        {(mestre || comMusica) && (
          <div className="mm-painel flex-none">
            {/* A tela cheia cobre o menu do site, onde fica o controle da música da mesa. */}
            {comMusica && <BotaoDeSom cor="var(--tinta)" compacto />}
            {mestre && (
              <>
                <Botao
                  icone={mapa.locked ? Lock : LockOpen}
                  rotulo={
                    mapa.locked ? 'Deixar os jogadores editarem' : 'Travar: os jogadores só leem'
                  }
                  texto={mapa.locked ? 'Travado' : 'Travar'}
                  aria-pressed={mapa.locked}
                  disabled={travando}
                  onClick={() => void alternarTrava()}
                />
                <Botao icone={Trash2} rotulo="Excluir o mapa" onClick={() => setExcluindo(true)} />
              </>
            )}
          </div>
        )}
      </header>
      {!mestre && mapa.locked && (
        <p className="mm-aviso">
          <Lock aria-hidden="true" size={15} strokeWidth={1.8} />O mestre travou este mapa: por
          enquanto, só dá para ler.
        </p>
      )}
      {naMao === 'comentario' && (
        <p className="mm-aviso">
          Toque onde o comentário vai ficar.
          <button type="button" onClick={() => escolher('mover')}>
            Cancelar
          </button>
        </p>
      )}
      {naMao === 'ligar' && (
        <p className="mm-aviso">
          {ligandoDe ? 'Agora toque no outro item.' : 'Toque no item de onde a ligação sai.'}
          <button type="button" onClick={() => escolher('mover')}>
            Cancelar
          </button>
        </p>
      )}
      {podeEditar && vazio && naMao === 'mover' && !estado.selecionados.size && (
        <p className="mm-aviso">
          <span className="max-lg:hidden">Clique duas vezes no quadro para criar um card.</span>
          <span className="lg:hidden">Escolha uma ferramenta e toque no quadro.</span>
        </p>
      )}
      <div className="mm-pe" onPointerDown={(e) => e.preventDefault()}>
        <div className="mm-painel" role="toolbar" aria-label="Mudanças">
          {podeEditar && (
            <>
              <Botao
                icone={Undo2}
                rotulo="Desfazer (Ctrl+Z)"
                disabled={!estado.podeDesfazer}
                onClick={editor.desfazer}
              />
              <Botao
                icone={Redo2}
                rotulo="Refazer (Ctrl+Y)"
                disabled={!estado.podeRefazer}
                onClick={editor.refazer}
              />
            </>
          )}
          <Botao
            icone={History}
            rotulo="Histórico de versões"
            onClick={() => {
              setPainel(null)
              setHistorico(true)
            }}
          />
        </div>
        <div className="mm-painel ml-auto" role="toolbar" aria-label="Zoom">
          <Botao icone={Minus} rotulo="Diminuir" onClick={() => void zoomOut({ duration: 150 })} />
          <button
            type="button"
            className="mm-botao mm-zoom"
            title="Voltar para 100%"
            onClick={() => void zoomTo(1, { duration: 150 })}
          >
            {zoom}%
          </button>
          <Botao icone={Plus} rotulo="Aumentar" onClick={() => void zoomIn({ duration: 150 })} />
          <span className="mm-divisor" />
          <Botao
            icone={Maximize}
            rotulo="Ver o mapa inteiro"
            onClick={() => void fitView({ padding: FOLGA_DAS_BARRAS, maxZoom: 1, duration: 300 })}
          />
        </div>
      </div>
      {painel && noDoPainel && noDoPainel.type !== 'comment' && (
        <PainelDoItem
          editor={editor}
          no={noDoPainel}
          aba={painel.aba}
          aoMudarAba={(aba) => setPainel({ id: noDoPainel.id, aba })}
          onFechar={() => setPainel(null)}
          podeEditar={podeEditar}
          mestre={mestre}
          campanhaId={campanha.id}
          mapaId={mapa.id}
          comentarios={porItem.get(noDoPainel.id) ?? []}
          aoCobrir={tirarDeBaixo}
        />
      )}
      {historico && (
        <HistoricoDoMapa
          mapa={mapa}
          atual={estado.conteudo}
          podeEditar={podeEditar}
          aoVoltar={(mudanca) => editor.receber(mudanca)}
          onFechar={() => setHistorico(false)}
        />
      )}
      {renomeando && (
        <ModalDoMapaMental
          nomeAtual={mapa.name}
          aoSalvar={(name) => mudar({ name })}
          onFechar={() => setRenomeando(false)}
        />
      )}
      <ModalExcluirMapa
        aberto={excluindo}
        onFechar={() => setExcluindo(false)}
        nome={mapa.name}
        onConfirmar={() => apagarMapaMental(campanha.id, mapa.id)}
      />
    </div>
  )
}

/** `/campanhas/:id/mapas-mentais/:mapaId`: o mapa mental em tela cheia, ao vivo para a mesa. */
export function MapaMentalPage() {
  const { id: campanhaId = '', mapaId = '' } = useParams()
  const campanha = useCampanha(campanhaId)
  const mapa = useMapaMental(campanhaId, mapaId)
  useCampanhaAoVivo(campanhaId)

  const erro = mapa.error ?? campanha.error
  const queda = useErroDeQueda(erro)

  // Uma busca de novo que falhou não tira da tela o mapa que já está aberto.
  if (mapa.data && campanha.data)
    return (
      <>
        <ReactFlowProvider key={mapaId}>
          <Tela mapa={mapa.data} campanha={campanha.data} />
        </ReactFlowProvider>
        <MusicaDaMesa campanhaId={campanhaId} />
      </>
    )

  if (!erro || queda) return <PaginaEmEspera />
  const naoExiste = isApiError(erro) && erro.status === 404
  return (
    <Pagina>
      <EstadoVazio
        titulo={naoExiste ? 'Mapa mental não encontrado' : 'Não foi possível abrir o mapa mental'}
        texto={
          naoExiste
            ? 'Ele não existe mais ou você não participa desta campanha.'
            : 'Algo deu errado ao carregar. Tente de novo daqui a pouco.'
        }
        acoes={
          <Button asChild>
            <Link to={voltarPara(campanhaId)}>VOLTAR PARA A CAMPANHA</Link>
          </Button>
        }
      />
    </Pagina>
  )
}
