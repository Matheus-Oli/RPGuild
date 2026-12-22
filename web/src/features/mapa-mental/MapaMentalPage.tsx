import 'mind-elixir/style.css'
import { useQueryClient } from '@tanstack/react-query'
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
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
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
import { avisar } from '@/lib/avisos'
import {
  useCampanhaAoVivo,
  useEventoDaCampanha,
  useReconexaoDaCampanha,
} from '@/lib/tempo-real/campanha'
import { ModalConfirmar } from '../campanhas/pagina/ModalConfirmar'
import { ancoraDaSecao } from '../campanhas/pagina/secoes'
import { Botao } from './Botao'
import { EditorDoMapa, ESTADO_INICIAL } from './EditorDoMapa'
import { linkServe } from './extras'
import { FerramentasDoItem } from './FerramentasDoItem'
import { HistoricoDoMapa } from './HistoricoDoMapa'
import { ModalDoMapaMental } from './ModalDoMapaMental'
import { PainelDoItem, type AbaDoItem } from './PainelDoItem'

const voltarPara = (campanhaId: string) =>
  `/campanhas/${campanhaId}#${ancoraDaSecao('mapas-mentais')}`

const GRAVACAO = {
  salvo: { icone: CloudCheck, texto: 'Salvo' },
  salvando: { icone: CloudUpload, texto: 'Salvando…' },
  'sem-conexao': { icone: CloudOff, texto: 'Sem conexão. Tentando de novo…' },
  leitura: { icone: Eye, texto: 'Só leitura' },
} as const

function Tela({ mapa, campanha }: { mapa: MapaMental; campanha: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const lugar = useRef<HTMLDivElement>(null)
  const [editor, setEditor] = useState<EditorDoMapa | null>(null)
  const [estado, setEstado] = useState(ESTADO_INICIAL)
  const [renomeando, setRenomeando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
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
  const inicial = useRef({ mapa, podeEditar })
  useEffect(() => {
    const novo = new EditorDoMapa(
      lugar.current!,
      inicial.current.mapa,
      inicial.current.podeEditar,
      {
        aoMudar: (estado) => {
          setEstado(estado)
          // O painel aberto acompanha o item selecionado.
          const [id, ...outros] = estado.selecionados
          if (id && !outros.length) setPainel((p) => (p && p.id !== id ? { ...p, id } : p))
        },
        aoRecusar: (erro) => {
          avisar(mensagemDoErro(erro), 'erro')
          recarregar()
        },
        recarregar,
        aoAbrirSelo: (id, selo) => {
          const link = novo.link(id)
          if (selo !== 'link') setPainel({ id, aba: selo === 'nota' ? 'detalhes' : 'comentarios' })
          else if (link && linkServe(link)) window.open(link, '_blank', 'noopener')
        },
      },
    )
    setEditor(novo)
    const avisarAoSair = (e: BeforeUnloadEvent) => {
      if (novo.faltaGravar) e.preventDefault()
    }
    window.addEventListener('beforeunload', avisarAoSair)
    return () => {
      window.removeEventListener('beforeunload', avisarAoSair)
      setEditor(null)
      novo.destruir()
    }
  }, [recarregar])

  useEffect(() => editor?.receberInteiro(mapa), [editor, mapa])
  useEffect(() => editor?.permitirEditar(podeEditar), [editor, podeEditar])

  const comentarios = useComentarios(campanha.id, mapa.id).data
  const porItem = useMemo(() => {
    const itens = new Map<string, ComentarioDoMapaMental[]>()
    comentarios?.forEach((c) => itens.set(c.nodeId, [...(itens.get(c.nodeId) ?? []), c]))
    return itens
  }, [comentarios])
  useEffect(
    () => editor?.contarComentarios(new Map([...porItem].map(([id, c]) => [id, c.length]))),
    [editor, porItem],
  )

  useEventoDaCampanha('MindMapChanged', ({ mindMapId, action, change }) => {
    if (mindMapId !== mapa.id) return
    if (change) editor?.receber(change)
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
  const noDoPainel = painel && estado.conteudo.nos.get(painel.id)
  const selecionou = estado.selecionados.length > 0 || estado.ligacaoSelecionada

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
      <div ref={lugar} className="mm-mapa" aria-label={`Mapa mental ${mapa.name}`} />
      {editor && podeEditar && selecionou && !estado.ligando && (
        <FerramentasDoItem
          editor={editor}
          estado={estado}
          abrirPainel={(id, aba) => setPainel({ id, aba })}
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
        {(mestre || comMusica) && (
          <div className="mm-painel ml-auto flex-none">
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
      {estado.ligando && (
        <p className="mm-aviso">
          Clique no outro item para ligar os dois.
          <button type="button" onClick={() => editor?.ligar()}>
            Cancelar
          </button>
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
                onClick={() => editor?.desfazer()}
              />
              <Botao
                icone={Redo2}
                rotulo="Refazer (Ctrl+Y)"
                disabled={!estado.podeRefazer}
                onClick={() => editor?.refazer()}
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
          <Botao icone={Minus} rotulo="Diminuir" onClick={() => editor?.aproximar(-0.2)} />
          <button
            type="button"
            className="mm-botao mm-zoom"
            title="Voltar para 100%"
            onClick={() => editor?.tamanhoReal()}
          >
            {estado.zoom}%
          </button>
          <Botao icone={Plus} rotulo="Aumentar" onClick={() => editor?.aproximar(0.2)} />
          <span className="mm-divisor" />
          <Botao icone={Maximize} rotulo="Ver o mapa inteiro" onClick={() => editor?.ajustar()} />
        </div>
      </div>
      {editor && painel && noDoPainel && (
        <PainelDoItem
          editor={editor}
          no={noDoPainel}
          aba={painel.aba}
          aoMudarAba={(aba) => setPainel({ ...painel, aba })}
          onFechar={() => setPainel(null)}
          podeEditar={podeEditar}
          mestre={mestre}
          campanhaId={campanha.id}
          mapaId={mapa.id}
          comentarios={porItem.get(painel.id) ?? []}
        />
      )}
      {editor && historico && (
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
      <ModalConfirmar
        aberto={excluindo}
        onFechar={() => setExcluindo(false)}
        titulo="Excluir mapa mental"
        texto={
          <>
            O mapa <b>{mapa.name}</b> some para todos da mesa. Não dá para desfazer.
          </>
        }
        rotulo="EXCLUIR MAPA"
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

  // Uma busca de novo que falhou não tira da tela o mapa que já está aberto.
  if (mapa.data && campanha.data)
    return (
      <>
        <Tela key={mapaId} mapa={mapa.data} campanha={campanha.data} />
        <MusicaDaMesa campanhaId={campanhaId} />
      </>
    )

  const erro = mapa.error ?? campanha.error
  if (!erro) return <Pagina>{null}</Pagina>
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
