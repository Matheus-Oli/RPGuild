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
  /** Força do arremesso (1 = padrão da biblioteca; mais alto, os dados rolam mais). */
  forca?: number
  /**
   * Contorno da área (ex.: o hexágono de uma bandeja), em frações de 0 a 1 do contêiner,
   * no sentido horário a partir do topo. Os dados batem nessas paredes e o desenho é
   * recortado nele (clip-path), então nada passa da borda.
   */
  limite?: [number, number][]
  /**
   * Quanto as paredes do limite ficam para dentro da borda, em fração do contêiner.
   * Um dado encostado na parede é desenhado um pouco além dela (tamanho e perspectiva);
   * a folga faz ele parar antes da borda, em vez de sumir sob ela.
   */
  folga?: number
}

/* Partes internas da biblioteca (cannon-es empacotado) usadas para criar as paredes do limite. */
interface Vetor3 {
  x: number
  y: number
  z: number
}
interface CorpoFisico {
  position: Vetor3 & {
    set(x: number, y: number, z: number): void
    constructor: new (x?: number, y?: number, z?: number) => Vetor3
  }
  quaternion: { setFromVectors(de: Vetor3, para: Vetor3): void }
  shapes: { constructor: new () => unknown }[]
  material: unknown
  constructor: new (opcoes: object) => CorpoFisico
}
interface CaixaInterna {
  world: { addBody(c: CorpoFisico): void; removeBody(c: CorpoFisico): void }
  box_body: { leftWall?: CorpoFisico }
  display: { containerWidth: number; containerHeight: number }
  makeWorldBox(): void
  getNotationVectors(...args: unknown[]): { vectors: { pos: Vetor3 }[] } | null
}

/** Ponto dentro do polígono (ray casting). */
function dentro(x: number, y: number, pontos: { x: number; y: number }[]) {
  let sim = false
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
    const a = pontos[i]
    const b = pontos[j]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) sim = !sim
  }
  return sim
}

/** O limite em coordenadas do mundo da biblioteca. */
function limiteNoMundo(caixa: CaixaInterna, limite: [number, number][]) {
  const { containerWidth: W, containerHeight: H } = caixa.display
  return limite.map(([fx, fy]) => ({ x: (2 * fx - 1) * W, y: (1 - 2 * fy) * H }))
}

/**
 * Acrescenta uma parede (plano do cannon-es) em cada lado do polígono. No mundo da biblioteca,
 * o contêiner vai de -largura a +largura em x e de +altura (topo) a -altura em y.
 */
function paredesDoLimite(
  caixa: CaixaInterna,
  limite: [number, number][],
  folga: number,
  antigas: CorpoFisico[],
) {
  antigas.splice(0).forEach((p) => caixa.world.removeBody(p))
  const molde = caixa.box_body.leftWall
  if (!molde || limite.length < 3) return
  const Vec3 = molde.position.constructor
  const Plano = molde.shapes[0].constructor
  const Corpo = molde.constructor
  const pontos = limiteNoMundo(caixa, limite)
  const centro = pontos.reduce(
    (s, p) => ({ x: s.x + p.x / pontos.length, y: s.y + p.y / pontos.length }),
    { x: 0, y: 0 },
  )
  pontos.forEach((a, i) => {
    const b = pontos[(i + 1) % pontos.length]
    let nx = -(b.y - a.y)
    let ny = b.x - a.x
    const tam = Math.hypot(nx, ny) || 1
    nx /= tam
    ny /= tam
    // a normal aponta para dentro da área
    if (nx * (centro.x - a.x) + ny * (centro.y - a.y) < 0) {
      nx = -nx
      ny = -ny
    }
    const parede = new Corpo({ mass: 0, shape: new Plano(), material: molde.material })
    parede.quaternion.setFromVectors(new Vec3(0, 0, 1), new Vec3(nx, ny, 0))
    // a parede anda para dentro; o contêiner mede 2W × 2H no mundo
    const recuo = folga * (caixa.display.containerWidth + caixa.display.containerHeight)
    parede.position.set(a.x + nx * recuo, a.y + ny * recuo, 0)
    caixa.world.addBody(parede)
    antigas.push(parede)
  })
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
export function Dados3D({
  ref,
  className,
  sons = true,
  volume = 70,
  forca = 1,
  limite,
  folga = 0.07,
}: Dados3DProps) {
  const id = `dados-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contemRef = useRef<HTMLDivElement>(null)
  const caixaRef = useRef<Promise<DiceBox> | null>(null)
  const configRef = useRef({ sons, volume, forca, limite, folga })
  const limparRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    configRef.current = { sons, volume, forca, limite, folga }
  }, [sons, volume, forca, limite, folga])

  const carregar = () => {
    caixaRef.current ??= (async () => {
      const { default: DiceBoxClass } = await import('@3d-dice/dice-box-threejs')
      const caixa = new DiceBoxClass(`#${id}`, {
        assetPath: '/dados/',
        sounds: configRef.current.sons,
        volume: configRef.current.volume,
        strength: configRef.current.forca,
        ...TEMA,
        theme_customColorset: { ...TEMA.theme_customColorset },
      })
      // Paredes do limite: refeitas toda vez que a biblioteca remonta a caixa (ao redimensionar).
      const interna = caixa as unknown as CaixaInterna
      const montarCaixa = interna.makeWorldBox.bind(interna)
      const paredes: CorpoFisico[] = []
      interna.makeWorldBox = () => {
        montarCaixa()
        const lim = configRef.current.limite
        if (lim) paredesDoLimite(interna, lim, configRef.current.folga, paredes)
      }
      // A biblioteca lança os dados dos cantos do retângulo; com limite, eles nascem dentro dele
      // (aproximados do centro até caberem, com folga), para não começarem atrás de uma parede.
      const vetores = interna.getNotationVectors.bind(interna)
      interna.getNotationVectors = (...args: unknown[]) => {
        const res = vetores(...args)
        const lim = configRef.current.limite
        if (res && lim) {
          const pontos = limiteNoMundo(interna, lim)
          res.vectors.forEach(({ pos }) => {
            let k = 1
            while (k > 0.1 && !dentro(pos.x * k * 1.35, pos.y * k * 1.35, pontos)) k -= 0.05
            pos.x *= k
            pos.y *= k
          })
        }
        return res
      }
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
      style={
        limite
          ? {
              clipPath: `polygon(${limite.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(', ')})`,
            }
          : undefined
      }
    />
  )
}
