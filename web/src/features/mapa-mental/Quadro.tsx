import '@xyflow/react/dist/base.css'
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ReactFlow,
  SelectionMode,
  useReactFlow,
  useViewportStore,
  ViewportPortal,
  type FitViewOptions,
} from '@xyflow/react'
import {
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { ContextoDoQuadro, type Autores, type Selo } from './contexto'
import { estiloDaCor } from './cores'
import type { EditorDoQuadro } from './EditorDoQuadro'
import { DesenhoDaForma, TIPOS_DE_ITEM } from './itens'
import { formaDe } from './formas'
import { curva, FOLGA_DAS_BARRAS, TRACOS, type Ponto } from './geometria'
import { LinhaSendoPuxada, TIPOS_DE_LIGACAO } from './LigacaoDoQuadro'
import { criarMontador, type ItemNaTela, type LigacaoNaTela } from './montar'
import {
  cria,
  useCriarNoQuadro,
  type EmCurso,
  type Ferramenta,
  type Pincel,
} from './useCriarNoQuadro'

const ZOOM_MINIMO = 0.1
const ZOOM_MAXIMO = 3
const PASSO_DA_GRADE = 28

/** Um quadro grande abre legível, no meio, em vez de inteiro e minúsculo. */
const AO_ABRIR: FitViewOptions = { padding: FOLGA_DAS_BARRAS, minZoom: 0.6, maxZoom: 1 }

const SEM_COMENTARIOS: ReadonlyMap<string, number> = new Map()

function DesenhoEmCurso({
  emCurso,
  ferramenta,
  pincel,
}: {
  emCurso: EmCurso
  ferramenta: Ferramenta
  pincel: Pincel
}) {
  return (
    <ViewportPortal>
      {emCurso.tipo === 'traco' ? (
        <svg className="mm-traco em-curso" style={estiloDaCor(pincel.cor)} width={1} height={1}>
          <path d={curva(emCurso.pontos)} strokeWidth={TRACOS[pincel.grossura]} />
        </svg>
      ) : (
        <div
          className="mm-em-curso"
          style={{
            width: emCurso.caixa.width,
            height: emCurso.caixa.height,
            transform: `translate(${emCurso.caixa.x}px, ${emCurso.caixa.y}px)`,
          }}
        >
          {ferramenta === 'forma' && <DesenhoDaForma forma={formaDe(pincel.forma)} />}
        </div>
      )}
    </ViewportPortal>
  )
}

/** O quadro livre: os itens, as ligações e os gestos. As barras ficam por conta de quem usa. */
export function Quadro({
  editor,
  podeEditar = false,
  comentarios = SEM_COMENTARIOS,
  autores,
  ferramenta = 'mover',
  pincel,
  ligandoDe = null,
  aoTocarParaLigar,
  aoCriar,
  aoComentar,
  aoTocarNoQuadro,
  aoAbrirSelo,
  aoMoverPonteiro,
  rotulo,
  children,
}: {
  editor: EditorDoQuadro
  podeEditar?: boolean
  comentarios?: ReadonlyMap<string, number>
  autores?: Autores
  ferramenta?: Ferramenta
  pincel?: Pincel
  ligandoDe?: string | null
  /** Com a ferramenta `ligar`: o item tocado. */
  aoTocarParaLigar?: (id: string) => void
  /** Um item nasceu: a ferramenta já pode voltar para `mover`. */
  aoCriar?: () => void
  /** Com a ferramenta `comentario`: onde a pessoa tocou. */
  aoComentar?: (onde: Ponto) => void
  /** Tocou no fundo do quadro ou num item. */
  aoTocarNoQuadro?: () => void
  aoAbrirSelo?: (id: string, selo: Selo) => void
  aoMoverPonteiro?: (ponto: Ponto | null) => void
  rotulo: string
  children?: ReactNode
}) {
  const estado = useSyncExternalStore(editor.assinar, editor.ver)
  const { screenToFlowPosition } = useReactFlow()
  const [montador] = useState(criarMontador)
  const nos = useMemo(() => montador.nos(estado, comentarios), [montador, estado, comentarios])
  const ligacoes = useMemo(() => montador.ligacoes(estado), [montador, estado])
  // As pontas de ligar não encolhem junto com o quadro: continuam do tamanho do dedo.
  const contraZoom = useViewportStore((v) =>
    Math.min(3, Math.max(1, 1 / v.transform[2])).toFixed(2),
  )
  const quadro = useMemo(
    () => ({ editor, podeEditar, autores, aoAbrirSelo }),
    [editor, podeEditar, autores, aoAbrirSelo],
  )
  const usado = pincel ?? { forma: 'retangulo' as const, cor: null, grossura: 0 }
  const { emCurso, comecar } = useCriarNoQuadro({
    editor,
    ferramenta,
    pincel: usado,
    aoCriar: () => aoCriar?.(),
    aoComentar: (onde) => aoComentar?.(onde),
  })
  const livre = !cria(ferramenta) && ferramenta !== 'ligar'

  const mandarPonteiro = (e: PointerEvent) =>
    aoMoverPonteiro?.(screenToFlowPosition({ x: e.clientX, y: e.clientY }))

  return (
    <ContextoDoQuadro value={quadro}>
      <div
        className="mm-mapa"
        data-ferramenta={ferramenta}
        data-edita={podeEditar || undefined}
        style={{ '--mm-contra-zoom': contraZoom } as CSSProperties}
        onPointerDownCapture={podeEditar ? comecar : undefined}
        // Com o dedo, o React Flow andaria com o quadro enquanto a ferramenta desenha ou seleciona.
        // O segundo dedo passa: a pinça continua dando zoom.
        onTouchStartCapture={(e) => {
          const noItem = (e.target as Element).closest('.react-flow__node')
          const soDaFerramenta = cria(ferramenta) || (ferramenta === 'selecionar' && !noItem)
          if (soDaFerramenta && e.touches.length === 1) e.stopPropagation()
        }}
        onPointerMove={mandarPonteiro}
        onPointerLeave={() => aoMoverPonteiro?.(null)}
        onDoubleClick={(e) => {
          if (!podeEditar || !livre) return
          if (!(e.target as Element).classList.contains('react-flow__pane')) return
          const { x, y } = screenToFlowPosition({ x: e.clientX, y: e.clientY })
          editor.criar({ type: 'card', x: x - 100, y: y - 22 }, { escrever: true })
        }}
      >
        <ReactFlow<ItemNaTela, LigacaoNaTela>
          aria-label={rotulo}
          nodes={nos}
          edges={ligacoes}
          nodeTypes={TIPOS_DE_ITEM}
          edgeTypes={TIPOS_DE_LIGACAO}
          onNodesChange={(m) => editor.mudarNaTela(m.toArray())}
          onEdgesChange={(m) =>
            editor.mudarSelecaoDasLigacoes(m.toArray().filter((c) => c.type === 'select'))
          }
          onPaneClick={aoTocarNoQuadro}
          onNodeClick={(_, no) => {
            aoTocarNoQuadro?.()
            if (ferramenta === 'ligar' && no.type !== 'comment') aoTocarParaLigar?.(no.id)
          }}
          onNodeDoubleClick={(_, no) => podeEditar && livre && editor.escrever(no.id)}
          onEdgeDoubleClick={(_, linha) => podeEditar && livre && editor.escrever(linha.id)}
          connectionMode={ConnectionMode.Loose}
          connectionLineComponent={LinhaSendoPuxada}
          connectOnClick={false}
          connectionDragThreshold={6}
          onConnectEnd={(e, { fromNode }) => {
            if (!fromNode || !podeEditar) return
            const { clientX: x, clientY: y } = 'changedTouches' in e ? e.changedTouches[0] : e
            // Vale soltar em qualquer parte do item, e não só na ponta dele.
            const alvo = document
              .elementsFromPoint(x, y)
              .map((el) => el.closest<HTMLElement>('.react-flow__node')?.dataset.id)
              .find((id) => id !== undefined)
            if (alvo) return editor.ligar(fromNode.id, alvo)
            const p = screenToFlowPosition({ x, y })
            editor.criar(
              { type: 'card', x: p.x - 100, y: p.y - 22 },
              { escrever: true, ligadoA: fromNode.id },
            )
          }}
          nodesDraggable={podeEditar && livre}
          nodesConnectable={podeEditar && livre}
          elementsSelectable={livre}
          edgesReconnectable={false}
          panOnDrag={ferramenta === 'mover' || ferramenta === 'ligar' ? true : [1, 2]}
          selectionOnDrag={ferramenta === 'selecionar'}
          selectionMode={SelectionMode.Partial}
          elevateNodesOnSelect={false}
          elevateEdgesOnSelect={false}
          zoomOnDoubleClick={false}
          // O teclado é da página (`useTeclasDoQuadro`): apagar entra no desfazer.
          deleteKeyCode={null}
          minZoom={ZOOM_MINIMO}
          maxZoom={ZOOM_MAXIMO}
          fitView
          fitViewOptions={AO_ABRIR}
          attributionPosition="bottom-center"
        >
          {/* A grade: linhas finas, com uma mais forte a cada cinco, para dar noção de lugar e de zoom. */}
          <Background
            id="grade"
            variant={BackgroundVariant.Lines}
            gap={PASSO_DA_GRADE}
            color="var(--mm-malha)"
            bgColor="var(--papiro)"
          />
          <Background
            id="grade-forte"
            variant={BackgroundVariant.Lines}
            gap={PASSO_DA_GRADE * 5}
            color="var(--mm-malha-forte)"
            bgColor="transparent"
          />
          {emCurso && <DesenhoEmCurso emCurso={emCurso} ferramenta={ferramenta} pincel={usado} />}
          {ligandoDe && <Marcado id={ligandoDe} editor={editor} />}
          {children}
        </ReactFlow>
      </div>
    </ContextoDoQuadro>
  )
}

/** O item de onde a ligação vai sair, esperando o segundo toque. */
function Marcado({ id, editor }: { id: string; editor: EditorDoQuadro }) {
  const c = editor.caixa(id)
  if (!c) return null
  return (
    <ViewportPortal>
      <div
        className="mm-marcado"
        style={{ width: c.width, height: c.height, transform: `translate(${c.x}px, ${c.y}px)` }}
      />
    </ViewportPortal>
  )
}
