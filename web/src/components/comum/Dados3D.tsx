import { useEffect, useId, useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import type DiceBox from '@3d-dice/dice-box-threejs'
import type { ResultadoDaDiceBox } from '@3d-dice/dice-box-threejs'
import { coresDaEscolha, useCorDosDados, type CoresDoDado } from '@/lib/corDosDados'
import { cn } from '@/lib/utils'

export type ResultadoDosDados = ResultadoDaDiceBox

export interface Dados3DHandle {
  /**
   * Rola os dados já com o resultado definido, na notação da biblioteca:
   * `1d20@17`, `2d6@3,5`. Resolve quando os dados param.
   * Se os dados estiverem sendo segurados (`segurar`), são lançados de onde estão.
   * `forca` troca a força do arremesso só nesta rolagem. `escala` é o tamanho dos dados em relação
   * ao padrão da biblioteca (1); sem ela, vale a `escala` do componente.
   */
  rolar: (
    notacao: string,
    opcoes?: { forca?: number; escala?: number; cores?: CoresDoDado },
  ) => Promise<ResultadoDosDados>
  /**
   * Mostra os dados (ex.: `2d20`) parados no centro, girando cada vez mais rápido,
   * enquanto a pessoa segura o clique. O resultado ainda não precisa existir.
   */
  segurar: (dados: string) => Promise<void>
  /** Larga os dados segurados sem lançar. */
  cancelar: () => void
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
  /** Tamanho dos dados (1 = padrão da biblioteca); cada rolagem pode trocar (`rolar`). */
  escala?: number
  /**
   * Largura do contêiner (px) em que os dados têm o tamanho da `escala`. Num contêiner mais largo,
   * a cena inteira amplia junto (dados, paredes e arremesso), na mesma proporção; num mais estreito,
   * nada muda. Sem ela, os dados têm sempre o mesmo tamanho em px.
   */
  larguraBase?: number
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
interface Malha {
  position: Vetor3 & { set(x: number, y: number, z: number): void }
  rotation: Vetor3
  quaternion: Vetor3 & { w: number }
  geometry: { boundingSphere: { radius: number } | null; computeBoundingSphere(): void }
}
interface Vetor {
  pos: Vetor3
  axis: Vetor3 & { a: number }
}
interface CaixaInterna {
  scene: { add(m: Malha): void; remove(m: Malha): void }
  camera: unknown
  renderer: { render(cena: unknown, camera: unknown): void }
  DiceFactory: {
    create(tipo: string): Malha | null
    /** Tamanho dos dados (geometria e corpo físico); a geometria fica em cache por tipo. */
    baseScale: number
    geometries: Record<string, unknown>
  }
  strength: number
  clearDice(): void
  world: { addBody(c: CorpoFisico): void; removeBody(c: CorpoFisico): void }
  box_body: { leftWall?: CorpoFisico }
  container: HTMLElement
  display: {
    /** Tamanho do mundo. */
    containerWidth: number
    containerHeight: number
    /** Metade do contêiner na tela: a biblioteca desenha e calcula a força do arremesso com ela. */
    currentWidth: number
    currentHeight: number
  }
  makeWorldBox(): void
  setDimensions(mundo?: { x: number; y: number }): void
  getNotationVectors(...args: unknown[]): { vectors: Vetor[] } | null
}

/** "2d20+1d6" → ["d20", "d20", "d6"] */
function tiposDosDados(dados: string) {
  const tipos: string[] = []
  for (const [, n, lados] of dados.toLowerCase().matchAll(/(\d*)d(\d+)/g))
    for (let i = 0; i < (Number(n) || 1); i++) tipos.push(`d${lados}`)
  return tipos
}

interface DadoSeguro {
  x: number
  y: number
  z: number
  q: Vetor3 & { w: number }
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

/** Tema da RPGuild: mesa de feltro e luz quente; a cor do dado é a escolhida pela pessoa. */
const TEMA = {
  theme_surface: 'red-felt',
  color_spotlight: 0xfff1dc,
  light_intensity: 0.85,
} as const

/**
 * O conjunto de cores na forma da biblioteca. Ela guarda cada conjunto pelo nome, então o nome
 * leva as cores: outra cor é outro conjunto.
 */
const conjuntoDeCores = (cores: CoresDoDado) => ({
  name: `rpguild-${cores.background}-${cores.foreground}-${cores.outline}-${cores.edge}`,
  ...cores,
  texture: 'none',
  material: 'none' as const,
})

/**
 * Dados 3D (three.js + cannon-es, via @3d-dice/dice-box-threejs) que caem no resultado
 * que o servidor sorteou. A biblioteca só é baixada quando o componente aparece na tela
 * (ou na primeira rolagem). O canvas é transparente e ocupa o contêiner.
 */
export function Dados3D({
  ref,
  className,
  sons = true,
  volume = 90,
  forca = 1,
  limite,
  folga = 0.07,
  escala = 1,
  larguraBase,
}: Dados3DProps) {
  const id = `dados-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contemRef = useRef<HTMLDivElement>(null)
  const caixaRef = useRef<Promise<DiceBox> | null>(null)
  const configRef = useRef({ sons, volume, forca, limite, folga, escala, larguraBase })
  /** O `baseScale` da biblioteca ao iniciar: a `escala` multiplica ele. */
  const baseRef = useRef<number | null>(null)
  const limparRef = useRef<(() => void) | null>(null)
  /** Dados girando enquanto a pessoa segura. */
  const seguroRef = useRef<{ malhas: Malha[]; raf: number; caixa: CaixaInterna } | null>(null)
  /** Onde os dados segurados estavam ao soltar: a próxima rolagem sai dali. */
  const lancamentoRef = useRef<DadoSeguro[] | null>(null)
  const pedidoRef = useRef(0)

  useEffect(() => {
    configRef.current = { sons, volume, forca, limite, folga, escala, larguraBase }
    // Ligar e desligar o som depois de iniciada: a biblioteca não toca com volume 0.
    void caixaRef.current
      ?.then((caixa) => {
        ;(caixa as unknown as { volume: number }).volume = sons ? volume : 0
      })
      .catch(() => {})
  }, [sons, volume, forca, limite, folga, escala, larguraBase])

  // A cor escolhida pela pessoa (Perfil ou bandeja) é a padrão: vale para o que não traz cor própria
  // (a Início e os dados segurados). Cada rolagem pode trazer a cor de quem rolou (`rolar`). A cor
  // troca na hora, sem recriar a caixa nem baixar a biblioteca de novo.
  const { escolha } = useCorDosDados()
  const padrao = useMemo(() => coresDaEscolha(escolha), [escolha])
  const padraoRef = useRef(padrao)
  /** As cores que a caixa está usando agora. */
  const coresRef = useRef(padrao)
  const aplicarCores = async (caixa: DiceBox, cores: CoresDoDado) => {
    if (conjuntoDeCores(cores).name === conjuntoDeCores(coresRef.current).name) return
    coresRef.current = cores
    await (caixa as unknown as { updateConfig(c: object): Promise<void> }).updateConfig({
      theme_customColorset: conjuntoDeCores(cores),
    })
  }
  useEffect(() => {
    padraoRef.current = padrao
    void caixaRef.current?.then((caixa) => aplicarCores(caixa, padrao)).catch(() => {})
  }, [padrao])

  /**
   * Troca o tamanho dos dados: a biblioteca cria a geometria (e o corpo físico) de cada tipo com o
   * `baseScale` e guarda em cache, então o cache é limpo quando o tamanho muda.
   */
  const ajustarTamanho = (caixa: CaixaInterna, fator: number) => {
    const fabrica = caixa.DiceFactory
    baseRef.current ??= fabrica.baseScale
    const novo = baseRef.current * fator
    if (Math.abs(fabrica.baseScale - novo) < 0.5) return
    fabrica.baseScale = novo
    fabrica.geometries = {}
  }

  const carregar = () => {
    caixaRef.current ??= (async () => {
      const { default: DiceBoxClass } = await import('@3d-dice/dice-box-threejs')
      // Os sons sempre carregam: desligar é volume 0, para dar para ligar de novo depois.
      const caixa = new DiceBoxClass(`#${id}`, {
        assetPath: '/dados/',
        sounds: true,
        volume: configRef.current.sons ? configRef.current.volume : 0,
        strength: configRef.current.forca,
        ...TEMA,
        theme_customColorset: conjuntoDeCores(coresRef.current),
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
      // Com `larguraBase`, o mundo para de crescer nela e a câmera amplia o desenho: os dados na
      // mesa, os que estão rolando e os próximos acompanham o contêiner, com a mesma física.
      const medir = interna.setDimensions.bind(interna)
      interna.setDimensions = () => {
        const { clientWidth: w, clientHeight: h } = interna.container
        const base = configRef.current.larguraBase
        const ampliacao = base ? Math.max(1, w / base) : 1
        medir({ x: w / ampliacao, y: h / ampliacao })
        // o arremesso usa estas medidas: no tamanho do mundo, a força não cresce com o desenho
        interna.display.currentWidth /= ampliacao
        interna.display.currentHeight /= ampliacao
      }
      // A biblioteca lança os dados dos cantos do retângulo; com limite, eles nascem dentro dele
      // (aproximados do centro até caberem, com folga), para não começarem atrás de uma parede.
      const vetores = interna.getNotationVectors.bind(interna)
      interna.getNotationVectors = (...args: unknown[]) => {
        const res = vetores(...args)
        const lancamento = lancamentoRef.current
        lancamentoRef.current = null
        if (res && lancamento) {
          // sai de onde os dados estavam girando, com a mesma orientação
          res.vectors.forEach((v, i) => {
            const d = lancamento[i % lancamento.length]
            v.pos.x = d.x
            v.pos.y = d.y
            v.pos.z = d.z
            const ang = 2 * Math.acos(Math.min(1, Math.max(-1, d.q.w)))
            const s = Math.sin(ang / 2)
            if (s > 1e-4) {
              v.axis.x = d.q.x / s
              v.axis.y = d.q.y / s
              v.axis.z = d.q.z / s
              v.axis.a = ang / (Math.PI * 2)
            }
          })
          return res
        }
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
        // Sem forceContextLoss: forçar a perda do contexto deste renderer derruba o de outra caixa
        // aberta na página (o pote fechando quebrava os dados da tela).
        if (r) {
          r.domElement.remove()
          r.dispose()
        }
      }
      await inicio
      return caixa
    })()
    return caixaRef.current
  }

  /** Para o giro e tira os dados segurados da cena; devolve onde cada um estava. */
  const largar = (): DadoSeguro[] | null => {
    pedidoRef.current++
    const seguro = seguroRef.current
    if (!seguro) return null
    seguroRef.current = null
    cancelAnimationFrame(seguro.raf)
    const onde = seguro.malhas.map((m) => ({
      x: m.position.x,
      y: m.position.y,
      z: m.position.z,
      q: { x: m.quaternion.x, y: m.quaternion.y, z: m.quaternion.z, w: m.quaternion.w },
    }))
    seguro.malhas.forEach((m) => seguro.caixa.scene.remove(m))
    seguro.caixa.renderer.render(seguro.caixa.scene, seguro.caixa.camera)
    return onde
  }

  useImperativeHandle(ref, () => ({
    rolar: async (notacao, opcoes) => {
      const caixa = await carregar()
      await aplicarCores(caixa, opcoes?.cores ?? padraoRef.current)
      const onde = largar()
      if (onde?.length) lancamentoRef.current = onde
      const interna = caixa as unknown as CaixaInterna
      interna.strength = opcoes?.forca ?? configRef.current.forca
      ajustarTamanho(interna, opcoes?.escala ?? configRef.current.escala)
      const resultado = await caixa.roll(notacao)
      if (!resultado) throw new Error(`Notação de dados inválida: ${notacao}`)
      return resultado
    },
    segurar: async (dados) => {
      largar()
      const pedido = pedidoRef.current
      const caixa = (await carregar()) as unknown as CaixaInterna
      if (pedido !== pedidoRef.current) return // soltou antes de carregar
      caixa.clearDice()
      ajustarTamanho(caixa, configRef.current.escala)
      const malhas = tiposDosDados(dados)
        .map((t) => caixa.DiceFactory.create(t))
        .filter((m): m is Malha => !!m)
      if (!malhas.length) return
      malhas[0].geometry.computeBoundingSphere()
      const raio = malhas[0].geometry.boundingSphere?.radius ?? 60
      const passo = raio * 2.3
      malhas.forEach((m, i) => {
        m.position.set((i - (malhas.length - 1) / 2) * passo, 0, raio * 2.2)
        m.rotation.x = Math.random() * Math.PI * 2
        m.rotation.y = Math.random() * Math.PI * 2
        caixa.scene.add(m)
      })
      const inicio = performance.now()
      let antes = inicio
      const girar = (agora: number) => {
        const dt = Math.min(0.05, (agora - antes) / 1000)
        antes = agora
        // gira mais rápido quanto mais tempo a pessoa segura (chega no máximo em 1,5 s)
        const carga = Math.min(1, (agora - inicio) / 1500)
        const velocidade = 4 + 14 * carga
        malhas.forEach((m, i) => {
          m.rotation.x += velocidade * dt * (i % 2 ? 0.8 : 1)
          m.rotation.y += velocidade * dt * (i % 2 ? 1 : 0.7)
          m.position.z = raio * 2.2 + Math.sin(agora / 90 + i) * raio * 0.12 * (0.4 + carga)
        })
        caixa.renderer.render(caixa.scene, caixa.camera)
        if (seguroRef.current) seguroRef.current.raf = requestAnimationFrame(girar)
      }
      seguroRef.current = { malhas, raf: requestAnimationFrame(girar), caixa }
    },
    cancelar: () => {
      largar()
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
      if (seguroRef.current) cancelAnimationFrame(seguroRef.current.raf)
      seguroRef.current = null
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
