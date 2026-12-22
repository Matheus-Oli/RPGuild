import 'mind-elixir/style.css'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CornerDownRight,
  ListPlus,
  Lock,
  LockOpen,
  Maximize,
  Minus,
  Pencil,
  Plus,
  Redo2,
  Spline,
  Trash2,
  Type,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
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
  editarMapaMental,
  useMapaMental,
  type MapaMental,
} from '@/lib/api/mapasMentais'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import {
  useCampanhaAoVivo,
  useEventoDaCampanha,
  useReconexaoDaCampanha,
} from '@/lib/tempo-real/campanha'
import { cn } from '@/lib/utils'
import { ModalConfirmar } from '../campanhas/pagina/ModalConfirmar'
import { ancoraDaSecao } from '../campanhas/pagina/secoes'
import { CORES } from './cores'
import { EditorDoMapa, ESTADO_INICIAL, type EstadoDoEditor } from './EditorDoMapa'
import { ModalDoMapaMental } from './ModalDoMapaMental'

const voltarPara = (campanhaId: string) =>
  `/campanhas/${campanhaId}#${ancoraDaSecao('mapas-mentais')}`

const TEXTO_DA_GRAVACAO: Record<EstadoDoEditor['gravacao'], string> = {
  salvo: 'Salvo',
  salvando: 'Salvando…',
  'sem-conexao': 'Sem conexão. Tentando de novo…',
}

function Botao({
  icone: Icone,
  rotulo,
  texto,
  ...props
}: {
  icone: LucideIcon
  /** O que o botão faz (dica e leitor de tela). */
  rotulo: string
  /** Aparece ao lado do ícone, no PC. */
  texto?: string
  onClick: () => void
  disabled?: boolean
  'aria-pressed'?: boolean
}) {
  return (
    <button type="button" className="mm-botao" title={rotulo} aria-label={rotulo} {...props}>
      <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
      {texto && <span className="max-lg:hidden">{texto}</span>}
    </button>
  )
}

/** A barra de baixo: o que dá para fazer com o item selecionado, desfazer e o zoom. */
function Barra({
  comEditor,
  estado,
  podeEditar,
}: {
  comEditor: (fazer: (editor: EditorDoMapa) => void) => void
  estado: EstadoDoEditor
  podeEditar: boolean
}) {
  const nenhum = !estado.selecionados.length
  const varios = estado.selecionados.length > 1
  return (
    <div className="mm-barra" role="toolbar" aria-label="Ferramentas do mapa mental">
      {podeEditar && (
        <>
          <Botao
            icone={CornerDownRight}
            rotulo="Adicionar dentro (Tab)"
            texto="Dentro"
            disabled={nenhum || varios}
            onClick={() => comEditor((e) => e.adicionarDentro())}
          />
          <Botao
            icone={ListPlus}
            rotulo="Adicionar ao lado (Enter)"
            texto="Ao lado"
            disabled={nenhum || varios || estado.soRaiz}
            onClick={() => comEditor((e) => e.adicionarAoLado())}
          />
          <Botao
            icone={Type}
            rotulo="Escrever (F2)"
            disabled={(nenhum || varios) && !estado.ligacaoSelecionada}
            onClick={() => comEditor((e) => e.escrever())}
          />
          <Botao
            icone={Spline}
            rotulo={estado.ligando ? 'Cancelar a ligação' : 'Ligar a outro item'}
            aria-pressed={estado.ligando}
            disabled={(nenhum || varios) && !estado.ligando}
            onClick={() => comEditor((e) => e.ligar())}
          />
          <Botao
            icone={Trash2}
            rotulo="Apagar (Delete)"
            disabled={(nenhum || estado.soRaiz) && !estado.ligacaoSelecionada}
            onClick={() => comEditor((e) => e.apagar())}
          />
          <span className="mm-divisor" />
          <div role="group" aria-label="Cor do item" className="mm-cores">
            {[{ chave: null, nome: 'Sem cor' }, ...CORES].map((c) => (
              <button
                key={c.nome}
                type="button"
                className={cn('mm-cor', !c.chave && 'sem')}
                style={c.chave ? { background: `var(--mm-${c.chave})` } : undefined}
                title={c.nome}
                aria-label={c.nome}
                aria-pressed={!nenhum && estado.cor === c.chave}
                disabled={nenhum}
                onClick={() => comEditor((e) => e.pintar(c.chave))}
              />
            ))}
          </div>
          <span className="mm-divisor" />
          <Botao
            icone={Undo2}
            rotulo="Desfazer (Ctrl+Z)"
            disabled={!estado.podeDesfazer}
            onClick={() => comEditor((e) => e.desfazer())}
          />
          <Botao
            icone={Redo2}
            rotulo="Refazer (Ctrl+Y)"
            disabled={!estado.podeRefazer}
            onClick={() => comEditor((e) => e.refazer())}
          />
          <span className="mm-divisor" />
        </>
      )}
      <Botao icone={Minus} rotulo="Diminuir" onClick={() => comEditor((e) => e.aproximar(-0.2))} />
      <Botao icone={Plus} rotulo="Aumentar" onClick={() => comEditor((e) => e.aproximar(0.2))} />
      <Botao
        icone={Maximize}
        rotulo="Ver o mapa inteiro"
        onClick={() => comEditor((e) => e.ajustar())}
      />
    </div>
  )
}

function Tela({ mapa, campanha }: { mapa: MapaMental; campanha: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const lugar = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorDoMapa | null>(null)
  const [estado, setEstado] = useState(ESTADO_INICIAL)
  const [renomeando, setRenomeando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [travando, setTravando] = useState(false)
  const mestre = campanha.role === 'gm'
  const podeEditar = mestre || !mapa.locked
  const comMusica = useMesaNaTela((s) => mesaNoMenu(s.mesa))

  const comEditor = (fazer: (e: EditorDoMapa) => void) => {
    if (editor.current) fazer(editor.current)
  }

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
        aoMudar: setEstado,
        aoRecusar: (erro) => {
          avisar(mensagemDoErro(erro), 'erro')
          recarregar()
        },
        recarregar,
      },
    )
    editor.current = novo
    const avisarAoSair = (e: BeforeUnloadEvent) => {
      if (novo.faltaGravar) e.preventDefault()
    }
    window.addEventListener('beforeunload', avisarAoSair)
    return () => {
      window.removeEventListener('beforeunload', avisarAoSair)
      editor.current = null
      novo.destruir()
    }
  }, [recarregar])

  useEffect(() => editor.current?.receberInteiro(mapa), [mapa])
  useEffect(() => editor.current?.permitirEditar(podeEditar), [podeEditar])

  useEventoDaCampanha('MindMapChanged', ({ mindMapId, action, change }) => {
    if (mindMapId !== mapa.id) return
    if (change) editor.current?.receber(change)
    else if (action === 'deleted') {
      if (!mestre) avisar(`O mestre excluiu o mapa mental ${mapa.name}.`)
      void navigate(voltarPara(campanha.id))
    } else recarregar()
  })
  useReconexaoDaCampanha(recarregar)

  const mudar = async (mudanca: { name?: string; locked?: boolean }) => {
    await editarMapaMental(campanha.id, mapa.id, mudanca)
    recarregar()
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
      <header className="mm-topo">
        <Link
          to={voltarPara(campanha.id)}
          className="mm-botao"
          title={`Voltar para ${campanha.name}`}
        >
          <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.8} />
          <span className="max-lg:hidden">Voltar</span>
          <span className="sr-only">para {campanha.name}</span>
        </Link>
        <h1 className="mm-nome">{mapa.name}</h1>
        <span className="mm-gravacao" role="status">
          {podeEditar ? TEXTO_DA_GRAVACAO[estado.gravacao] : 'Só leitura'}
        </span>
        <div className="ml-auto flex flex-none gap-1">
          {/* A tela cheia cobre o menu do site, onde fica o controle da música da mesa. */}
          {comMusica && <BotaoDeSom cor="var(--tinta)" compacto />}
          {podeEditar && (
            <Botao icone={Pencil} rotulo="Renomear" onClick={() => setRenomeando(true)} />
          )}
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
      </header>
      <div className="mm-quadro">
        <div ref={lugar} className="mm-mapa" aria-label={`Mapa mental ${mapa.name}`} />
        {!mestre && mapa.locked && (
          <p className="mm-aviso">
            <Lock aria-hidden="true" size={15} strokeWidth={1.8} />O mestre travou este mapa: por
            enquanto, só dá para ler.
          </p>
        )}
        {estado.ligando && <p className="mm-aviso">Clique no outro item para ligar os dois.</p>}
      </div>
      {/* O toque na barra não pode tirar o foco (e a seleção) do mapa. */}
      <div className="mm-pe" onPointerDown={(e) => e.preventDefault()}>
        <Barra comEditor={comEditor} estado={estado} podeEditar={podeEditar} />
      </div>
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
