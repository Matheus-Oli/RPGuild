import { useEffect, useId, useImperativeHandle, useRef, type Ref } from 'react'
import type DiceBox from '@3d-dice/dice-box-threejs'
import type { ResultadoDaDiceBox } from '@3d-dice/dice-box-threejs'
import { cn } from '@/lib/utils'

export type ResultadoDosDados = ResultadoDaDiceBox

export interface Dados3DHandle {
  /**
   * Rola os dados já com o resultado definido, na notação da biblioteca:
   * `1d20@17`, `2d6@3,5`. Resolve quando os dados param.
   */
  rolar: (notacao: string) => Promise<ResultadoDosDados>
}

interface Dados3DProps {
  ref?: Ref<Dados3DHandle>
  className?: string
  /** Sons da própria biblioteca (batida dos dados e da mesa). */
  sons?: boolean
  /** Volume dos sons, de 0 a 100. */
  volume?: number
}

/** Tema da RPGuild: dado dourado como o do logo, números em marrom-escuro, mesa de feltro. */
const TEMA = {
  theme_surface: 'red-felt',
  theme_customColorset: {
    name: 'rpguild-ouro',
    foreground: '#3a1d06',
    background: '#d6a046',
    outline: '#f3e2b8',
    edge: '#b8842f',
    texture: 'none',
    material: 'none',
  },
  color_spotlight: 0xfff1dc,
  light_intensity: 0.85,
} as const

/**
 * Dados 3D (three.js + cannon-es, via @3d-dice/dice-box-threejs) que caem no resultado
 * que o servidor sorteou. A biblioteca só é baixada quando o componente aparece na tela
 * (ou na primeira rolagem). O canvas é transparente e ocupa o contêiner.
 */
export function Dados3D({ ref, className, sons = true, volume = 70 }: Dados3DProps) {
  const id = `dados-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contemRef = useRef<HTMLDivElement>(null)
  const caixaRef = useRef<Promise<DiceBox> | null>(null)
  const configRef = useRef({ sons, volume })
  const limparRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    configRef.current = { sons, volume }
  }, [sons, volume])

  const carregar = () => {
    caixaRef.current ??= (async () => {
      const { default: DiceBoxClass } = await import('@3d-dice/dice-box-threejs')
      const caixa = new DiceBoxClass(`#${id}`, {
        assetPath: '/dados/',
        sounds: configRef.current.sons,
        volume: configRef.current.volume,
        ...TEMA,
        theme_customColorset: { ...TEMA.theme_customColorset },
      })
      // A biblioteca registra um "resize" na janela sem como tirar depois: guardamos para soltar.
      const ouvintes: EventListenerOrEventListenerObject[] = []
      const original = window.addEventListener
      window.addEventListener = function (
        this: Window,
        tipo: string,
        ouvinte: EventListenerOrEventListenerObject,
        opcoes?: boolean | AddEventListenerOptions,
      ) {
        if (tipo === 'resize') ouvintes.push(ouvinte)
        return original.call(this, tipo, ouvinte, opcoes)
      } as typeof window.addEventListener
      let inicio: Promise<void>
      try {
        inicio = caixa.initialize()
      } finally {
        window.addEventListener = original
      }
      limparRef.current = () => {
        ouvintes.forEach((o) => window.removeEventListener('resize', o))
        const r = caixa.renderer
        if (r) {
          r.domElement.remove()
          r.dispose()
          r.forceContextLoss()
        }
      }
      await inicio
      return caixa
    })()
    return caixaRef.current
  }

  useImperativeHandle(ref, () => ({
    rolar: async (notacao) => {
      const caixa = await carregar()
      const resultado = await caixa.roll(notacao)
      if (!resultado) throw new Error(`Notação de dados inválida: ${notacao}`)
      return resultado
    },
  }))

  // Baixa a biblioteca só quando a área chega perto da tela.
  useEffect(() => {
    const el = contemRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return
        obs.disconnect()
        void carregar().catch(() => {})
      },
      { rootMargin: '200px' },
    )
    obs.observe(el)
    return () => {
      obs.disconnect()
      limparRef.current?.()
      limparRef.current = null
      caixaRef.current = null
    }
    // carregar só depende do id, que não muda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={contemRef}
      id={id}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 [&>canvas]:block', className)}
    />
  )
}
