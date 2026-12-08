import { Check } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

/** Tempo segurando até concluir, e a volta ao soltar antes. */
const SEGURAR_MS = 2000
const SOLTAR_MS = 200
/** Espera depois de encher, para o "EXCLUÍDA" (ou "REMOVIDO") aparecer antes da ação. */
const DEPOIS_MS = 450

interface BotaoDeSegurarProps {
  rotulo: ReactNode
  rotuloFeito: ReactNode
  /** Texto para leitor de tela (ex.: "Segure para excluir a conta"). */
  descricao: string
  disabled?: boolean
  onConcluir: () => void
}

interface Progresso {
  p: number
  fase: 'parado' | 'segurando' | 'soltando' | 'feito'
  raf: number
}

/**
 * O botão de segurar do protótipo (Zona de perigo do Perfil, remover amigo na Taberna): segurar (mouse, toque, Espaço ou Enter) enche o botão
 * em 2 s e dispara a ação; soltar antes esvazia. Para recomeçar depois de um erro, o pai troca a `key`.
 */
export function BotaoDeSegurar({
  rotulo,
  rotuloFeito,
  descricao,
  disabled,
  onConcluir,
}: BotaoDeSegurarProps) {
  const botao = useRef<HTMLButtonElement>(null)
  const estado = useRef<Progresso>({ p: 0, fase: 'parado', raf: 0 })
  const concluir = useRef(onConcluir)
  const espera = useRef(0)

  useEffect(() => {
    concluir.current = onConcluir
  }, [onConcluir])

  useEffect(
    () => () => {
      cancelAnimationFrame(estado.current.raf)
      window.clearTimeout(espera.current)
    },
    [],
  )

  const pintar = (el: HTMLButtonElement, p: number) => el.style.setProperty('--hb-p', p.toFixed(4))

  const iniciar = () => {
    const el = botao.current
    const h = estado.current
    if (!el || disabled || h.fase === 'feito' || h.fase === 'segurando') return
    cancelAnimationFrame(h.raf)
    h.fase = 'segurando'
    el.setAttribute('data-fase', 'holding')
    const t0 = performance.now() - h.p * SEGURAR_MS
    const passo = (t: number) => {
      h.p = Math.min(1, (t - t0) / SEGURAR_MS)
      pintar(el, h.p)
      if (h.p >= 1) {
        h.fase = 'feito'
        el.setAttribute('data-fase', 'done')
        espera.current = window.setTimeout(() => concluir.current(), DEPOIS_MS)
        return
      }
      h.raf = requestAnimationFrame(passo)
    }
    h.raf = requestAnimationFrame(passo)
  }

  const soltar = () => {
    const el = botao.current
    const h = estado.current
    if (!el || h.fase !== 'segurando') return
    cancelAnimationFrame(h.raf)
    h.fase = 'soltando'
    el.removeAttribute('data-fase')
    const p0 = h.p
    const t0 = performance.now()
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / SOLTAR_MS)
      h.p = p0 * (1 - k) ** 3
      pintar(el, h.p)
      if (k < 1) h.raf = requestAnimationFrame(passo)
      else h.fase = 'parado'
    }
    h.raf = requestAnimationFrame(passo)
  }

  const apertar = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // sem captura, o pointerleave solta
    }
    iniciar()
  }

  const tecla = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Escape') return soltar()
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) iniciar()
  }

  const soltarTecla = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') soltar()
  }

  return (
    <button
      ref={botao}
      type="button"
      className="hb flex-none"
      aria-label={descricao}
      disabled={disabled}
      onPointerDown={apertar}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onPointerLeave={soltar}
      onLostPointerCapture={soltar}
      onKeyDown={tecla}
      onKeyUp={soltarTecla}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hb-base">
        <span className="hb-txt">{rotulo}</span>
        <span className="hb-feito">{rotuloFeito}</span>
      </span>
      <span className="hb-fill" aria-hidden="true">
        <span className="hb-txt">{rotulo}</span>
        <span className="hb-feito">
          <Check size={16} strokeWidth={2.4} />
          {rotuloFeito}
        </span>
      </span>
      <span className="hb-onda" aria-hidden="true" />
    </button>
  )
}
