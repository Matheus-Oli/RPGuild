import type { KeyboardEvent, PointerEvent } from 'react'

const PASSO_DO_TECLADO = 24

/**
 * A alça entre duas partes: arrastar (ou as setas) muda o tamanho da vizinha, e dois cliques voltam ao
 * tamanho de fábrica.
 */
export function Divisoria({
  nome,
  muda,
  deitada = false,
  minimo,
  maximo,
  aoMudar,
  aoRestaurar,
}: {
  /** O nome da parte que muda de tamanho. */
  nome: string
  /** Qual vizinha muda: a de antes da alça (esquerda, ou em cima) ou a de depois. */
  muda: 'anterior' | 'proxima'
  /** Entre uma parte em cima e outra embaixo. */
  deitada?: boolean
  minimo: number
  maximo: number
  aoMudar: (tamanho: number) => void
  aoRestaurar: () => void
}) {
  const sentido = muda === 'anterior' ? 1 : -1
  // O tamanho de verdade na tela: numa janela pequena, ele pode ser menor que o guardado.
  const tamanhoDa = (alca: Element) => {
    const caixa = (
      muda === 'anterior' ? alca.previousElementSibling : alca.nextElementSibling
    )?.getBoundingClientRect()
    return (deitada ? caixa?.height : caixa?.width) ?? 0
  }
  const limitar = (v: number) => Math.round(Math.min(maximo, Math.max(minimo, v)))

  const apertar = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const alca = e.currentTarget
    const inicio = tamanhoDa(alca)
    const de = deitada ? e.clientY : e.clientX
    e.preventDefault()
    alca.setPointerCapture(e.pointerId)
    alca.focus({ preventScroll: true })
    const mover = (m: globalThis.PointerEvent) =>
      aoMudar(limitar(inicio + ((deitada ? m.clientY : m.clientX) - de) * sentido))
    const soltar = () => {
      alca.removeEventListener('pointermove', mover)
      alca.removeEventListener('lostpointercapture', soltar)
    }
    alca.addEventListener('pointermove', mover)
    alca.addEventListener('lostpointercapture', soltar)
  }

  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    const [menos, mais] = deitada ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    if (e.key !== menos && e.key !== mais) return
    e.preventDefault()
    const passo = (e.key === mais ? 1 : -1) * sentido * PASSO_DO_TECLADO
    aoMudar(limitar(tamanhoDa(e.currentTarget) + passo))
  }

  return (
    <div
      role="separator"
      aria-orientation={deitada ? 'horizontal' : 'vertical'}
      aria-label={`Mudar o tamanho: ${nome}`}
      title="Arraste para mudar o tamanho. Dois cliques voltam ao normal."
      tabIndex={0}
      className={deitada ? 'ss-divisoria deitada' : 'ss-divisoria'}
      onPointerDown={apertar}
      onDoubleClick={aoRestaurar}
      onKeyDown={tecla}
    />
  )
}
