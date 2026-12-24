import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  useInternalNode,
  type ConnectionLineComponentProps,
  type EdgeProps,
  type InternalNode,
} from '@xyflow/react'
import { memo, useEffect, useRef, useState } from 'react'
import { TEXTO_MAXIMO } from '@/lib/api/mapasMentais'
import { reduzMovimento } from '@/lib/movimento'
import { useQuadro } from './contexto'
import { ladosDaLigacao, pontoDoLado, type Caixa, type Lado } from './geometria'
import type { ItemNaTela, LigacaoNaTela } from './montar'

const POSICAO: Record<Lado, Position> = {
  esquerda: Position.Left,
  direita: Position.Right,
  cima: Position.Top,
  baixo: Position.Bottom,
}

const caixaDoItem = (n: InternalNode<ItemNaTela>): Caixa => ({
  ...n.internals.positionAbsolute,
  width: n.measured.width ?? n.width ?? 0,
  height: n.measured.height ?? n.height ?? 0,
})

/** A linha sai do lado que olha para o outro item, e muda de lado quando um deles é arrastado. */
function caminho(de: InternalNode<ItemNaTela>, para: InternalNode<ItemNaTela>) {
  const [a, b] = [caixaDoItem(de), caixaDoItem(para)]
  const [saida, chegada] = ladosDaLigacao(a, b)
  const inicio = pontoDoLado(a, saida, de.data.no.shape)
  const fim = pontoDoLado(b, chegada, para.data.no.shape)
  return getBezierPath({
    sourceX: inicio.x,
    sourceY: inicio.y,
    sourcePosition: POSICAO[saida],
    targetX: fim.x,
    targetY: fim.y,
    targetPosition: POSICAO[chegada],
  })
}

function CaixaDoNome({ id, texto }: { id: string; texto: string }) {
  const { editor } = useQuadro()
  const [rascunho, setRascunho] = useState(texto)
  return (
    <input
      className="mm-escrever-nome nokey"
      aria-label="Nome da ligação"
      autoFocus
      maxLength={TEXTO_MAXIMO}
      placeholder="Nome da ligação"
      value={rascunho}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setRascunho(e.target.value)}
      onBlur={() => editor.terminarDeEscrever(id, rascunho)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter' || e.key === 'Escape') editor.terminarDeEscrever(id, rascunho)
      }}
    />
  )
}

/** O rastro do pulso, do pedaço mais comprido e largo ao núcleo claro da ponta. */
const RASTRO = [0.36, 0.22, 0.11, 0.04]
const DURACAO_DO_PULSO = 900

/**
 * O pulso que corre pela linha, do item clicado até o outro. Vem do Agent Relay do React Bits
 * (https://reactbits.dev/micro/agent-relay), com as linhas do quadro no lugar das dele.
 */
function Pulso({ d, cor }: { d: string; cor: string }) {
  const grupo = useRef<SVGGElement>(null)
  useEffect(() => {
    if (!grupo.current || reduzMovimento()) return
    const animacoes = [...grupo.current.children].map((pedaco, i) => {
      const len = RASTRO[i]
      return pedaco.animate(
        [
          { strokeDashoffset: String(0.08 + len), opacity: 0 },
          { strokeDashoffset: String(len - 0.31), opacity: 1, offset: 0.26 },
          { strokeDashoffset: String(len - 0.94), opacity: 1, offset: 0.72 },
          { strokeDashoffset: String(len - 1.42), opacity: 0 },
        ],
        { duration: DURACAO_DO_PULSO, easing: 'cubic-bezier(.36,0,.26,1)' },
      )
    })
    return () => animacoes.forEach((a) => a.cancel())
  }, [])
  return (
    <g ref={grupo} className="mm-pulso" aria-hidden="true">
      {RASTRO.map((len, i) => (
        <path
          key={len}
          d={d}
          pathLength={1}
          stroke={i === RASTRO.length - 1 ? 'var(--papiro)' : cor}
          strokeOpacity={i === RASTRO.length - 1 ? 0.9 : 0.34 + i * 0.25}
          strokeWidth={9 - i * 1.8}
          strokeDasharray={`${len} 2`}
          opacity={0}
        />
      ))}
    </g>
  )
}

const Ligacao = memo(function Ligacao({
  id,
  source,
  target,
  data,
  style,
  markerStart,
  markerEnd,
  interactionWidth,
}: EdgeProps<LigacaoNaTela>) {
  const { editor } = useQuadro()
  const de = useInternalNode<ItemNaTela>(source)
  const para = useInternalNode<ItemNaTela>(target)
  if (!de || !para || !data) return null
  const [d, x, y] = caminho(de, para)
  const { ligacao, escrevendo, aceso } = data
  return (
    <>
      <BaseEdge
        path={d}
        style={style}
        markerStart={markerStart}
        markerEnd={markerEnd}
        interactionWidth={interactionWidth}
      />
      {aceso && (
        // O pulso sai sempre do item clicado, mesmo quando a ligação foi feita no outro sentido.
        <Pulso key={aceso.id} d={aceso.id === source ? d : caminho(para, de)[0]} cor={aceso.cor} />
      )}
      {(ligacao.label || escrevendo) && (
        <EdgeLabelRenderer>
          <div
            className="mm-nome-da-ligacao nodrag nopan"
            style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
            onClick={() => editor.selecionar([], [id])}
            onDoubleClick={(e) => {
              e.stopPropagation()
              editor.escrever(id)
            }}
          >
            {escrevendo ? <CaixaDoNome id={id} texto={ligacao.label} /> : ligacao.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
})

export const TIPOS_DE_LIGACAO = { ligacao: Ligacao }

/** A linha enquanto a pessoa puxa a ponta de um item. */
export function LinhaSendoPuxada({
  fromX,
  fromY,
  toX,
  toY,
  fromPosition,
  toPosition,
}: ConnectionLineComponentProps<ItemNaTela>) {
  const [d] = getBezierPath({
    sourceX: fromX,
    sourceY: fromY,
    sourcePosition: fromPosition,
    targetX: toX,
    targetY: toY,
    targetPosition: toPosition,
  })
  return <path d={d} className="mm-puxando" />
}
