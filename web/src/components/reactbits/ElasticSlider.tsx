'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { reduzMovimento } from '@/lib/movimento'

/*
 * Elastic Slider do React Bits (https://reactbits.dev/components/elastic-slider), enxuto: só na
 * horizontal, controlado e sem os ícones, os rótulos e as marcas. As cores estão em `musica.css`.
 */

interface ElasticSliderProps {
  value: number
  maxValue?: number
  stepSize?: number
  /** Cada valor novo enquanto a pessoa arrasta ou usa o teclado. */
  onChange: (value: number) => void
  /** Ao soltar (o ponteiro ou a tecla). */
  onChangeEnd?: (value: number) => void
  ariaLabel: string
  ariaValueText?: string
  /** Quanto a barra estica além da ponta (px). */
  maxStretch?: number
}

/** Grossura da barra parada e com o mouse, o dedo ou o foco nela (px). */
const FINA = 4
const GROSSA = 10
const TAU = Math.PI * 2

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
/** Quanto mais longe a pessoa puxa, menos a barra cede. */
const borracha = (distancia: number, limite: number) =>
  2 * (1 / (1 + Math.exp(-distancia / limite)) - 0.5) * limite

export default function ElasticSlider({
  value,
  maxValue = 100,
  stepSize = 1,
  onChange,
  onChangeEnd,
  ariaLabel,
  ariaValueText,
  maxStretch = 18,
}: ElasticSliderProps) {
  const areaRef = useRef<HTMLDivElement>(null)
  const trilhoRef = useRef<HTMLDivElement>(null)
  const cheioRef = useRef<HTMLDivElement>(null)
  const atual = clamp(value, 0, maxValue)
  const valorRef = useRef(atual)
  /** p: parte cheia; s: esticada (px); a: 0 parada, 1 grossa. Cada uma com a sua velocidade. */
  const m = useRef({
    p: atual / maxValue,
    vp: 0,
    alvo: atual / maxValue,
    s: 0,
    vs: 0,
    lado: 1,
    presa: false,
    a: 0,
    va: 0,
    ponteiro: null as number | null,
    emCima: false,
    foco: false,
    tecla: false,
    largura: 1,
    raf: 0,
    antes: 0,
  }).current

  const pintar = () => {
    const trilho = trilhoRef.current
    const cheio = cheioRef.current
    if (!trilho || !cheio) return
    const alta = FINA + (GROSSA - FINA) * m.a
    trilho.style.height = `${alta.toFixed(2)}px`
    trilho.style.transformOrigin = m.lado > 0 ? '0% 50%' : '100% 50%'
    trilho.style.transform = `scale(${(1 + m.s / m.largura).toFixed(4)}, ${(1 - 0.22 * clamp(m.s / maxStretch, -1, 1)).toFixed(4)})`
    cheio.style.clipPath = `inset(0 ${((1 - clamp(m.p, 0, 1)) * 100).toFixed(3)}% 0 0 round ${(alta / 2).toFixed(2)}px)`
  }

  const passo = (agora: number) => {
    const dt = clamp((agora - m.antes) / 1000, 0, 1 / 20)
    m.antes = agora
    const meta = m.emCima || m.foco || m.ponteiro !== null ? 1 : 0
    if (reduzMovimento()) {
      Object.assign(m, { p: m.alvo, vp: 0, s: 0, vs: 0, a: meta, va: 0 })
    } else {
      const vezes = Math.max(1, Math.ceil(dt * 240))
      const h = dt / vezes
      const arrastando = m.ponteiro !== null
      const wp = TAU / (arrastando ? 0.09 : 0.3)
      const zp = arrastando ? 1 : 0.86
      const ws = TAU / 0.42
      const wa = TAU / 0.32
      for (let i = 0; i < vezes; i++) {
        m.vp += (-wp * wp * (m.p - m.alvo) - 2 * zp * wp * m.vp) * h
        m.p += m.vp * h
        if (!m.presa) {
          m.vs += (-ws * ws * m.s - 2 * 0.55 * ws * m.vs) * h
          m.s += m.vs * h
        }
        m.va += (-wa * wa * (m.a - meta) - 1.8 * wa * m.va) * h
        m.a += m.va * h
      }
    }
    const parou =
      Math.abs(m.p - m.alvo) < 0.0004 &&
      Math.abs(m.vp) < 0.002 &&
      (m.presa || (Math.abs(m.s) < 0.05 && Math.abs(m.vs) < 0.5)) &&
      Math.abs(m.a - meta) < 0.002 &&
      Math.abs(m.va) < 0.005
    if (parou) {
      Object.assign(m, { p: m.alvo, vp: 0, a: meta, va: 0 })
      if (!m.presa) Object.assign(m, { s: 0, vs: 0 })
    }
    pintar()
    m.raf = parou ? 0 : requestAnimationFrame(passo)
  }

  const animar = () => {
    if (m.raf) return
    m.antes = performance.now()
    m.raf = requestAnimationFrame(passo)
  }

  useLayoutEffect(() => {
    valorRef.current = atual
    m.alvo = atual / maxValue
    animar()
    // `animar` só mexe no ref: não precisa entrar aqui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual, maxValue])

  useLayoutEffect(() => {
    const area = areaRef.current
    if (!area) return
    const medir = () => {
      m.largura = Math.max(1, area.clientWidth)
      pintar()
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(area)
    return () => observador.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(
    () => () => {
      cancelAnimationFrame(m.raf)
      m.raf = 0
    },
    [m],
  )

  const mudar = (novo: number) => {
    const valor = clamp(Math.round(novo / stepSize) * stepSize, 0, maxValue)
    m.alvo = valor / maxValue
    animar()
    if (valor === valorRef.current) return
    valorRef.current = valor
    onChange(valor)
  }

  const seguir = (e: ReactPointerEvent<HTMLDivElement>) => {
    const caixa = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - caixa.left
    const alem = x < 0 ? -x : Math.max(0, x - caixa.width)
    m.presa = alem > 0 && !reduzMovimento()
    if (m.presa) {
      m.lado = x < 0 ? -1 : 1
      m.s = borracha(alem, maxStretch)
      m.vs = 0
    }
    mudar((clamp(x, 0, caixa.width) / Math.max(1, caixa.width)) * maxValue)
  }

  const soltar = () => {
    if (m.ponteiro === null) return
    m.ponteiro = null
    m.presa = false
    animar()
    onChangeEnd?.(valorRef.current)
  }

  const aoTeclar = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const agora = valorRef.current
    const grande = Math.max(stepSize, maxValue / 10)
    const teclas: Record<string, number> = {
      ArrowRight: agora + stepSize,
      ArrowUp: agora + stepSize,
      ArrowLeft: agora - stepSize,
      ArrowDown: agora - stepSize,
      PageUp: agora + grande,
      PageDown: agora - grande,
      Home: 0,
      End: maxValue,
    }
    if (!(e.key in teclas)) return
    e.preventDefault()
    const novo = teclas[e.key]
    m.tecla = true
    if (novo < 0 || novo > maxValue) {
      // Já está na ponta: a barra dá um tranco para aquele lado.
      if (Math.abs(m.vs) < 40 && Math.abs(m.s) < 2) {
        m.lado = novo < 0 ? -1 : 1
        m.vs = maxStretch * 5.5
      }
    }
    mudar(novo)
  }

  const soltarTecla = () => {
    if (!m.tecla) return
    m.tecla = false
    onChangeEnd?.(valorRef.current)
  }

  return (
    <div
      ref={areaRef}
      className="elastico"
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={maxValue}
      aria-valuenow={atual}
      aria-valuetext={ariaValueText}
      onPointerEnter={(e) => {
        // No toque não há "em cima": a barra engrossa só enquanto o dedo está nela.
        m.emCima = e.pointerType === 'mouse'
        animar()
      }}
      onPointerLeave={() => {
        m.emCima = false
        animar()
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        m.ponteiro = e.pointerId
        seguir(e)
      }}
      onPointerMove={(e) => {
        if (m.ponteiro === e.pointerId) seguir(e)
      }}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onLostPointerCapture={soltar}
      onKeyDown={aoTeclar}
      onKeyUp={soltarTecla}
      onFocus={(e) => {
        m.foco = e.currentTarget.matches(':focus-visible')
        animar()
      }}
      onBlur={() => {
        m.foco = false
        animar()
        soltarTecla()
      }}
    >
      <div ref={trilhoRef} className="elastico-trilho">
        <div ref={cheioRef} className="elastico-cheio" />
      </div>
    </div>
  )
}
