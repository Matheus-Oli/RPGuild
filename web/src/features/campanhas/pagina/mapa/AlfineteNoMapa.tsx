import { useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import type { Alfinete } from '@/lib/api/mapa'
import { corPrincipal } from '@/lib/corDosDados'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'

/** A borda do alfinete quando o dono não escolheu cor dos dados. */
const COR_PADRAO = '#c62828'

/** Quanto o dedo ou o mouse precisa andar para virar arrasto (e não toque). */
const LIMIAR_DO_ARRASTO = 4

interface AlfineteNoMapaProps {
  alfinete: Alfinete
  /** O palco do mapa: a posição do arrasto é medida nele (já com o zoom). */
  palco: RefObject<HTMLDivElement | null>
  /** Acabou de ser colocado: anima o "espetar". */
  novo: boolean
  /** A dica (nome e dono) aberta pelo toque ou pelo clique. */
  aberto: boolean
  onAlternar: () => void
  /** Soltou depois de arrastar: a posição nova, de 0 a 1. */
  onSoltar: (x: number, y: number) => void
  onRemover: () => void
}

const entre0e1 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * Um alfinete espetado no mapa: a ponta da agulha fica exatamente no ponto (x, y). A cabeça é uma
 * esfera com o retrato (ou as iniciais) e a borda na cor dos dados do dono. Quem pode mover arrasta
 * com mouse ou toque; o nome aparece ao passar o mouse (PC) ou ao tocar (celular).
 */
export function AlfineteNoMapa({
  alfinete,
  palco,
  novo,
  aberto,
  onAlternar,
  onSoltar,
  onRemover,
}: AlfineteNoMapaProps) {
  const [arrasto, setArrasto] = useState<{ x: number; y: number } | null>(null)
  const inicio = useRef<{ x: number; y: number; arrastando: boolean } | null>(null)

  const posicao = (e: PointerEvent) => {
    const caixa = palco.current?.getBoundingClientRect()
    if (!caixa) return null
    return {
      x: entre0e1((e.clientX - caixa.left) / caixa.width),
      y: entre0e1((e.clientY - caixa.top) / caixa.height),
    }
  }

  const aoApertar = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    inicio.current = { x: e.clientX, y: e.clientY, arrastando: false }
    if (alfinete.canMove) e.currentTarget.setPointerCapture(e.pointerId)
  }

  const aoMover = (e: PointerEvent<HTMLButtonElement>) => {
    const comeco = inicio.current
    if (!comeco || !alfinete.canMove) return
    if (!comeco.arrastando) {
      if (Math.hypot(e.clientX - comeco.x, e.clientY - comeco.y) < LIMIAR_DO_ARRASTO) return
      comeco.arrastando = true
    }
    setArrasto(posicao(e))
  }

  const aoSoltar = (e: PointerEvent<HTMLButtonElement>) => {
    const comeco = inicio.current
    inicio.current = null
    if (!comeco) return
    if (!comeco.arrastando) {
      onAlternar()
      return
    }
    const final = posicao(e) ?? arrasto
    setArrasto(null)
    if (final) onSoltar(final.x, final.y)
  }

  const aoCancelar = () => {
    inicio.current = null
    setArrasto(null)
  }

  const { x, y } = arrasto ?? alfinete
  const { diceColor } = alfinete.owner
  const cor = diceColor ? corPrincipal(diceColor) : COR_PADRAO
  const estilo = {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    '--mp-cor': cor,
  } as CSSProperties
  const dono = alfinete.isNpc ? `NPC de ${alfinete.owner.name}` : alfinete.owner.name

  return (
    <div
      className={cn(
        'mp-pino',
        novo && 'novo',
        aberto && 'aberto',
        arrasto && 'arrastando',
        alfinete.canMove && 'movel',
      )}
      style={estilo}
    >
      <span className="mp-sombra" aria-hidden="true" />
      <button
        type="button"
        className="mp-corpo"
        aria-label={`${alfinete.characterName}, de ${dono}`}
        aria-expanded={aberto}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelar}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onAlternar()
          }
        }}
      >
        <span className="mp-agulha" aria-hidden="true" />
        <span className="mp-cabeca" aria-hidden="true">
          {alfinete.portraitUrl ? (
            <img src={alfinete.portraitUrl} alt="" draggable={false} />
          ) : (
            <span className="mp-iniciais">{iniciais(alfinete.characterName)}</span>
          )}
        </span>
      </button>
      <span className="mp-dica" role="tooltip">
        <b>{alfinete.characterName}</b>
        <span>{dono}</span>
        {alfinete.canMove && (
          <button type="button" className="mp-dica-remover" onClick={onRemover}>
            Remover alfinete
          </button>
        )}
      </span>
    </div>
  )
}
