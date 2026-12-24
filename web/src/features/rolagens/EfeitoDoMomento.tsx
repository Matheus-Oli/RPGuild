import { useEffect, useRef } from 'react'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'
import type { Momento } from './resultado'

/** Quanto o efeito dura, do dado parado até sumir. */
export const DURACAO_DO_MOMENTO_MS = 1700

const OURO = ['#f0d69c', '#e0c48f', '#c9a15a', '#b07a1a']
const OURO_ESCURO = '#5c3d0a'
const RACHADURA = '#120d08'
const BRASA = '#e58a7a'

/** O crítico passa da área dos dados, por cima da borda da bandeja; a rachadura fica no feltro. */
const SOBRA = { critico: 0.3, falha: 0 }

interface Ponto {
  x: number
  y: number
}

const entre = (a: number, b: number) => a + Math.random() * (b - a)
const desacelerar = (t: number) => 1 - (1 - t) ** 3

/** Um pedaço de ouro que salta do dado. */
interface Lasca {
  angulo: number
  alcance: number
  tamanho: number
  giro: number
  voltas: number
  cor: string
}

const criarLascas = (): Lasca[] =>
  Array.from({ length: 34 }, (_, i) => ({
    angulo: ((i + Math.random()) / 34) * Math.PI * 2,
    alcance: entre(55, 135),
    tamanho: entre(4, 9),
    giro: entre(0, Math.PI * 2),
    voltas: entre(-5, 5),
    cor: OURO[i % OURO.length],
  }))

function desenharCritico(c: CanvasRenderingContext2D, lascas: Lasca[], t: number) {
  const some = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45
  // o contorno de um d20 que abre a partir do dado
  for (const atraso of [0, 0.12]) {
    const k = (t - atraso) / 0.5
    if (k <= 0 || k >= 1) continue
    const raio = 24 + desacelerar(k) * 96
    c.globalAlpha = 1 - k
    c.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2
      c.lineTo(Math.cos(a) * raio, Math.sin(a) * raio)
    }
    c.closePath()
    c.lineWidth = 5
    c.strokeStyle = OURO_ESCURO
    c.stroke()
    c.lineWidth = 3
    c.strokeStyle = OURO[0]
    c.stroke()
  }
  c.globalAlpha = some
  for (const l of lascas) {
    const d = 14 + desacelerar(Math.min(1, t * 1.5)) * l.alcance
    c.save()
    c.translate(Math.cos(l.angulo) * d, Math.sin(l.angulo) * d + 46 * t * t)
    c.rotate(l.giro + l.voltas * t)
    c.beginPath()
    c.moveTo(0, -l.tamanho)
    c.lineTo(l.tamanho * 0.87, l.tamanho / 2)
    c.lineTo(-l.tamanho * 0.87, l.tamanho / 2)
    c.closePath()
    c.fillStyle = l.cor
    c.fill()
    c.lineWidth = 1
    c.strokeStyle = OURO_ESCURO
    c.stroke()
    c.restore()
  }
}

/** Uma linha quebrada que sai do dado; `inicio` é quando ela começa a abrir. */
interface Fenda {
  pontos: Ponto[]
  largura: number
  inicio: number
}

function criarFendas(): Fenda[] {
  const fendas: Fenda[] = []
  const abrir = (de: Ponto, angulo: number, passos: number, largura: number, inicio: number) => {
    const pontos = [de]
    let { x, y } = de
    for (let i = 0; i < passos; i++) {
      const a = angulo + entre(-0.55, 0.55)
      const passo = entre(13, 24)
      x += Math.cos(a) * passo
      y += Math.sin(a) * passo
      pontos.push({ x, y })
      if (largura > 2.5 && i > 0 && Math.random() < 0.5)
        abrir({ x, y }, a + entre(0.5, 1) * (Math.random() < 0.5 ? -1 : 1), 3, 2, inicio + i * 0.03)
    }
    fendas.push({ pontos, largura, inicio })
  }
  for (let i = 0; i < 7; i++)
    abrir({ x: 0, y: 0 }, ((i + entre(-0.25, 0.25)) / 7) * Math.PI * 2, 6, entre(3, 5), 0)
  return fendas
}

function desenharFalha(c: CanvasRenderingContext2D, fendas: Fenda[], t: number) {
  c.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3
  c.lineCap = 'round'
  // uma borda clara por baixo, para a rachadura aparecer também no feltro escuro
  for (const [cor, extra] of [
    [BRASA, 2.5],
    [RACHADURA, 0],
  ] as const) {
    c.strokeStyle = cor
    for (const { pontos, largura, inicio } of fendas) {
      const aberto = Math.min(1, Math.max(0, (t - inicio) / 0.16)) * (pontos.length - 1)
      for (let i = 0; i < aberto; i++) {
        const [a, b] = [pontos[i], pontos[i + 1]]
        const k = Math.min(1, aberto - i)
        c.lineWidth = largura * (1 - i / pontos.length) + extra
        c.beginPath()
        c.moveTo(a.x, a.y)
        c.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)
        c.stroke()
      }
    }
  }
}

interface EfeitoDoMomentoProps {
  momento: Momento
  /** Os dados de onde o efeito sai, em frações da área deles. Outra lista toca o efeito de novo. */
  origens: Ponto[]
  className?: string
  /** O contorno do feltro, para a rachadura não passar da bandeja. */
  limite?: [number, number][]
}

/**
 * O efeito do crítico (lascas de ouro que saltam do dado) e da falha crítica (o feltro racha embaixo
 * dele). Toca uma vez ao montar: use `key` com o id da rolagem. Com o movimento reduzido, nada: o
 * resultado já está escrito.
 */
export function EfeitoDoMomento({ momento, origens, className, limite }: EfeitoDoMomentoProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const sobra = SOBRA[momento]

  useEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!canvas || !c || reduzMovimento()) return
    const { clientWidth: largura, clientHeight: altura } = canvas
    const densidade = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = largura * densidade
    canvas.height = altura * densidade
    // medidas pensadas para a bandeja de uns 300 px; na tela inteira, um pouco maiores
    const escala = Math.min(1.8, Math.max(0.7, Math.min(largura, altura) / 320))
    const focos = origens.map((o) => ({ ...o, lascas: criarLascas(), fendas: criarFendas() }))
    const inicio = performance.now()
    let raf = 0
    const quadro = (agora: number) => {
      const t = Math.max(0, agora - inicio) / DURACAO_DO_MOMENTO_MS
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, canvas.width, canvas.height)
      if (t >= 1) return
      const zoom = densidade * escala
      const lado = 1 + 2 * sobra
      for (const { x, y, lascas, fendas } of focos) {
        const meioX = ((x + sobra) / lado) * canvas.width
        const meioY = ((y + sobra) / lado) * canvas.height
        c.setTransform(zoom, 0, 0, zoom, meioX, meioY)
        if (momento === 'critico') desenharCritico(c, lascas, t)
        else desenharFalha(c, fendas, t)
      }
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [momento, origens, sobra])

  return (
    <div
      aria-hidden="true"
      className={cn('ef-momento', className)}
      style={
        limite && momento === 'falha'
          ? {
              clipPath: `polygon(${limite.map(([a, b]) => `${a * 100}% ${b * 100}%`).join(', ')})`,
            }
          : undefined
      }
    >
      <canvas
        ref={ref}
        style={{
          left: `${-sobra * 100}%`,
          top: `${-sobra * 100}%`,
          width: `${(1 + 2 * sobra) * 100}%`,
          height: `${(1 + 2 * sobra) * 100}%`,
        }}
      />
    </div>
  )
}
