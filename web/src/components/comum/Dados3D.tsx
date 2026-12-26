import {
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  type Ref,
  type RefObject,
} from 'react'
import type DiceBox from '@3d-dice/dice-box-threejs'
import type { ResultadoDaDiceBox } from '@3d-dice/dice-box-threejs'
import { coresDaEscolha, useCorDosDados, type CoresDoDado } from '@/lib/corDosDados'
import { cn } from '@/lib/utils'
import {
  carregarFonte,
  conjuntoDeCores,
  halo,
  prepararAcabamentos,
  type CaixaComAcabamento,
} from './acabamentoDoDado'
import { usarSom, type CaixaComSom } from './somDoDado'

export type ResultadoDosDados = ResultadoDaDiceBox

export interface Dados3DHandle {
  /**
   * Rola os dados já com o resultado definido, na notação da biblioteca:
   * `1d20@17`, `2d6@3,5`. Resolve quando os dados param.
   * Se os dados estiverem sendo segurados (`segurar`), são lançados de onde estão.
   * `forca` troca a força do arremesso só nesta rolagem. `escala` é o tamanho dos dados em relação
   * ao padrão da biblioteca (1); sem ela, vale a `escala` do componente. `sons` liga ou desliga o som
   * só nesta rolagem. `parados`: sem animação nem som, os dados já aparecem onde iam parar.
   */
  rolar: (
    notacao: string,
    opcoes?: {
      forca?: number
      escala?: number
      cores?: CoresDoDado
      sons?: boolean
      parados?: boolean
    },
  ) => Promise<ResultadoDosDados>
  /**
   * Mostra os dados (ex.: `2d20`) parados no centro, girando cada vez mais rápido,
   * enquanto a pessoa segura o clique. O resultado ainda não precisa existir.
   */
  segurar: (dados: string) => Promise<void>
  /** Larga os dados segurados sem lançar. */
  cancelar: () => void
  /** Onde cada dado parou, em frações do contêiner, na ordem da notação. */
  onde: () => { x: number; y: number }[]
  /** Os dados como estão agora, com o fundo transparente (data URL). Null antes da primeira rolagem. */
  foto: () => string | null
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
  /** Multiplica o tamanho de todos os dados: menor nas áreas em que cabe menos dado (a estrela). */
  reducao?: number
  /**
   * Largura do contêiner (px) em que os dados têm o tamanho da `escala`. Num contêiner mais largo,
   * a cena inteira amplia junto (dados, paredes e arremesso), na mesma proporção; num mais estreito,
   * nada muda. Sem ela, os dados têm sempre o mesmo tamanho em px.
   */
  larguraBase?: number
  /**
   * Contorno da área (ex.: o hexágono de uma bandeja), em frações de 0 a 1 do contêiner,
   * no sentido horário a partir do topo; pode ter reentrâncias. Os dados batem nessas paredes e o desenho é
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
interface VetorFisico extends Vetor3 {
  set(x: number, y: number, z: number): void
  constructor: new (x?: number, y?: number, z?: number) => VetorFisico
}
interface Rotacao {
  setFromVectors(de: Vetor3, para: Vetor3): void
  vmult(v: Vetor3, saida: Vetor3): Vetor3
}
interface CorpoFisico {
  position: VetorFisico
  quaternion: Rotacao
  shapes: { constructor: new () => unknown; vertices: Vetor3[]; boundingSphereRadius: number }[]
  material: unknown
  constructor: new (opcoes: object) => CorpoFisico
}
/** Um ponto de contato: a normal (`ni`) e o ponto em relação ao centro de cada corpo. */
interface Contato {
  ni: VetorFisico
  ri: VetorFisico
  rj: VetorFisico
}
/** A parte do cannon-es que acha os contatos entre dois corpos. */
interface Colisoes {
  result: Contato[]
  createContactEquation(...args: unknown[]): Contato
  planeConvex: (
    plano: unknown,
    dado: { vertices: Vetor3[] },
    posPlano: Vetor3,
    posDado: Vetor3,
    rotPlano: Rotacao,
    rotDado: Rotacao,
    corpoPlano: CorpoFisico,
    corpoDado: CorpoFisico,
    formaPlano: unknown,
    formaDado: unknown,
    soTestar?: boolean,
  ) => boolean | void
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
  velocity: Vetor3
}
interface DadoNaMesa extends Copiavel {
  body: CorpoFisico
  /** Os valores lidos no fim da simulação. */
  result: unknown[]
}
/** O que muda na malha do dado a cada quadro. */
interface Copiavel {
  position: { copy(v: Vetor3): void }
  quaternion: { copy(q: unknown): void }
}
interface CaixaInterna {
  scene: { add(m: Malha): void; remove(m: Malha): void }
  camera: unknown
  renderer: {
    domElement: HTMLCanvasElement
    render(cena: unknown, camera: unknown): void
    getPixelRatio(): number
    setPixelRatio(razao: number): void
  }
  DiceFactory: {
    create(tipo: string): Malha | null
    /** Tamanho dos dados (geometria e corpo físico); a geometria fica em cache por tipo. */
    baseScale: number
    geometries: Record<string, unknown>
  }
  strength: number
  /** Rolando (a simulação e a animação). */
  rolling?: boolean
  clearDice(): void
  world: {
    step(segundos: number): void
    addBody(c: CorpoFisico): void
    removeBody(c: CorpoFisico): void
    narrowphase: Colisoes
  }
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
  notationVectors?: { vectors: Vetor[] }
  diceList: DadoNaMesa[]
  /** Com `dado`, recoloca o mesmo dado no começo do arremesso. */
  spawnDice(vetor: Vetor, dado?: DadoNaMesa): void
  simulateThrow(): void
  /** Anima o arremesso já simulado e chama `aoParar` no fim. */
  animateThrow(rolagem: number, aoParar: (vetores: unknown) => void): void
  /** Se todos os dados pararam; também lê a face de cada um. */
  throwFinished(): boolean
  animstate: string
  framerate: number
  iteration: number
  running: number | false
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

interface Ponto {
  x: number
  y: number
}
/** Um lado do limite: de `a` a `b`, com a normal (`nx`, `ny`) apontando para dentro. */
interface Lado {
  a: Ponto
  b: Ponto
  nx: number
  ny: number
}

/** Os lados do polígono (em qualquer sentido), cada um `recuo` mais para dentro. */
function ladosParaDentro(pontos: Ponto[], recuo: number): Lado[] {
  const n = pontos.length
  const area = pontos.reduce((soma, p, i) => {
    const q = pontos[(i + 1) % n]
    return soma + p.x * q.y - q.x * p.y
  }, 0)
  const sentido = Math.sign(area)
  const retas = pontos.map((a, i) => {
    const b = pontos[(i + 1) % n]
    const tam = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const dx = (b.x - a.x) / tam
    const dy = (b.y - a.y) / tam
    const nx = -dy * sentido
    const ny = dx * sentido
    return { x: a.x + nx * recuo, y: a.y + ny * recuo, dx, dy, nx, ny }
  })
  // os cantos novos são onde cada reta cruza a anterior
  const cantos = retas.map((reta, i) => {
    const antes = retas[(i + n - 1) % n]
    const det = antes.dx * reta.dy - antes.dy * reta.dx
    if (Math.abs(det) < 1e-6) return { x: reta.x, y: reta.y }
    const t = ((reta.x - antes.x) * reta.dy - (reta.y - antes.y) * reta.dx) / det
    return { x: antes.x + antes.dx * t, y: antes.y + antes.dy * t }
  })
  return retas.map(({ nx, ny }, i) => ({ a: cantos[i], b: cantos[(i + 1) % n], nx, ny }))
}

function distanciaAoLado(x: number, y: number, { a, b }: Lado) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)
  const k = Math.min(1, Math.max(0, t))
  return Math.hypot(x - a.x - dx * k, y - a.y - dy * k)
}

/** Em que parede está cada corpo do limite. */
type Paredes = Map<CorpoFisico, { lado: Lado; lados: Lado[]; cantos: Ponto[] }>

/**
 * Acrescenta uma parede (plano do cannon-es) em cada lado do polígono. No mundo da biblioteca,
 * o contêiner vai de -largura a +largura em x e de +altura (topo) a -altura em y.
 */
function paredesDoLimite(
  caixa: CaixaInterna,
  limite: [number, number][],
  folga: number,
  paredes: Paredes,
) {
  paredes.forEach((_, corpo) => caixa.world.removeBody(corpo))
  paredes.clear()
  const molde = caixa.box_body.leftWall
  if (!molde || limite.length < 3) return
  const Vec3 = molde.position.constructor
  const Plano = molde.shapes[0].constructor
  const Corpo = molde.constructor
  // a parede anda para dentro; o contêiner mede 2W × 2H no mundo
  const recuo = folga * (caixa.display.containerWidth + caixa.display.containerHeight)
  const lados = ladosParaDentro(limiteNoMundo(caixa, limite), recuo)
  const cantos = lados.map((l) => l.a)
  lados.forEach((lado) => {
    const corpo = new Corpo({ mass: 0, shape: new Plano(), material: molde.material })
    corpo.quaternion.setFromVectors(new Vec3(0, 0, 1), new Vec3(lado.nx, lado.ny, 0))
    corpo.position.set(lado.a.x, lado.a.y, 0)
    caixa.world.addBody(corpo)
    paredes.set(corpo, { lado, lados, cantos })
  })
}

/**
 * Um plano não tem fim: num contorno com reentrâncias (a estrela), a continuação de cada lado
 * cortaria a bandeja e os dados bateriam no nada. Aqui a parede só segura a ponta do dado que saiu
 * do contorno por aquele lado, então vale para qualquer formato.
 */
function pararNoContorno(colisoes: Colisoes, paredes: Paredes) {
  const original = colisoes.planeConvex.bind(colisoes)
  colisoes.planeConvex = (...args) => {
    const [
      plano,
      dado,
      ,
      posDado,
      ,
      rotDado,
      corpoPlano,
      corpoDado,
      formaPlano,
      formaDado,
      soTestar,
    ] = args
    const parede = paredes.get(corpoPlano)
    if (!parede) return original(...args)
    const { lado, lados, cantos } = parede
    const Vec3 = corpoPlano.position.constructor
    const ponta = new Vec3()
    for (const vertice of dado.vertices) {
      rotDado.vmult(vertice, ponta)
      const x = ponta.x + posDado.x
      const y = ponta.y + posDado.y
      const z = ponta.z + posDado.z
      const fundo = (x - lado.a.x) * lado.nx + (y - lado.a.y) * lado.ny
      if (fundo > 0 || dentro(x, y, cantos)) continue
      const distancia = distanciaAoLado(x, y, lado)
      if (lados.some((outro) => distanciaAoLado(x, y, outro) < distancia - 1e-3)) continue
      if (soTestar) return true
      const contato = colisoes.createContactEquation(
        corpoPlano,
        corpoDado,
        plano,
        dado,
        formaPlano,
        formaDado,
      )
      contato.ni.set(lado.nx, lado.ny, 0)
      contato.ri.set(
        x - fundo * lado.nx - corpoPlano.position.x,
        y - fundo * lado.ny - corpoPlano.position.y,
        z - corpoPlano.position.z,
      )
      contato.rj.set(x - corpoDado.position.x, y - corpoDado.position.y, z - corpoDado.position.z)
      // sem atrito na parede: o dado escorrega até o feltro em vez de parar encostado nela
      colisoes.result.push(contato)
    }
  }
}

/** Quantas vezes o arremesso é sorteado de novo, e por quanto tempo, para os dados pararem no feltro. */
const MAXIMO_DE_SORTEIOS = 12
const TEMPO_DOS_SORTEIOS_MS = 120

/** Quantos dados pararam inclinados ou em cima de outro (sem uma face apoiada no feltro). */
function malApoiados(dados: DadoNaMesa[]) {
  const ponta = { x: 0, y: 0, z: 0 }
  return dados.filter(({ body }) => {
    const forma = body.shapes[0]
    const noChao = forma.vertices.filter((v) => {
      body.quaternion.vmult(v, ponta)
      return ponta.z + body.position.z < forma.boundingSphereRadius * 0.12
    })
    return noChao.length < 3
  }).length
}

/**
 * A biblioteca simula o arremesso antes de mostrar. Numa área apertada (a ponta da estrela) sobra
 * dado inclinado ou empilhado, difícil de ler: aí o arremesso muda um pouco e é simulado de novo, e
 * fica o melhor. O resultado não muda: quem define os valores é a notação.
 */
function assentarDados(caixa: CaixaInterna) {
  const simular = caixa.simulateThrow.bind(caixa)
  caixa.simulateThrow = () => {
    simular()
    const vetores = caixa.notationVectors?.vectors
    const dados = caixa.diceList
    if (!vetores || vetores.length !== dados.length) return
    const guardar = () => ({
      erros: malApoiados(dados),
      velocidades: vetores.map((v) => ({ ...v.velocity })),
      valores: dados.map((d) => d.result),
    })
    let melhor = guardar()
    const originais = melhor.velocidades
    const inicio = performance.now()
    for (let i = 1; i < MAXIMO_DE_SORTEIOS && melhor.erros; i++) {
      if (performance.now() - inicio > TEMPO_DOS_SORTEIOS_MS) break
      vetores.forEach((v, k) => {
        const angulo = (Math.random() - 0.5) * 1.6
        const forca = 0.7 + Math.random() * 0.6
        const { x, y } = originais[k]
        v.velocity.x = (x * Math.cos(angulo) - y * Math.sin(angulo)) * forca
        v.velocity.y = (x * Math.sin(angulo) + y * Math.cos(angulo)) * forca
        dados[k].result = []
        caixa.spawnDice(v, dados[k])
      })
      simular()
      const tentativa = guardar()
      if (tentativa.erros < melhor.erros) melhor = tentativa
    }
    // a biblioteca recomeça a partir dos vetores: a animação repete a simulação escolhida
    vetores.forEach((v, k) => {
      Object.assign(v.velocity, melhor.velocidades[k])
      dados[k].result = melhor.valores[k]
    })
  }
}

/**
 * Com `pular` verdadeiro, o arremesso é calculado de uma vez, sem os quadros do meio: a cena vai
 * direto para os dados parados. Não depende da aba estar à vista.
 */
function pularAnimacao(caixa: CaixaInterna, pular: RefObject<boolean>) {
  const animar = caixa.animateThrow.bind(caixa)
  caixa.animateThrow = (rolagem, aoParar) => {
    if (!pular.current) return animar(rolagem, aoParar)
    // como na simulação, as batidas não tocam som
    caixa.animstate = 'simulate'
    while (!caixa.throwFinished()) {
      caixa.iteration++
      caixa.world.step(caixa.framerate)
    }
    caixa.diceList.forEach((dado) => {
      dado.position.copy(dado.body.position)
      dado.quaternion.copy(dado.body.quaternion)
    })
    caixa.renderer.render(caixa.scene, caixa.camera)
    caixa.animstate = 'afterthrow'
    caixa.running = false
    caixa.rolling = false
    aoParar(caixa.notationVectors)
  }
}

/** Tema da RPGuild: mesa de feltro e luz quente; a cor do dado é a escolhida pela pessoa. */
const TEMA = {
  theme_surface: 'red-felt',
  color_spotlight: 0xfff1dc,
  light_intensity: 0.85,
} as const

const trocarSom = (caixa: DiceBox, cores: RefObject<CoresDoDado>) =>
  usarSom(caixa as unknown as CaixaComSom, () => cores.current.som ?? 'plastico')

/** Pixels da tela por px do desenho, no máximo: acima disso só pesa. */
const MAXIMO_DE_PIXELS = 2

/** Quanto a rolagem espera os sons de um material que aparece pela primeira vez. */
const ESPERA_DOS_SONS_MS = 800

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
  reducao = 1,
  larguraBase,
}: Dados3DProps) {
  const id = `dados-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contemRef = useRef<HTMLDivElement>(null)
  const caixaRef = useRef<Promise<DiceBox> | null>(null)
  const configRef = useRef({ sons, volume, forca, limite, folga, escala, reducao, larguraBase })
  /** O `baseScale` da biblioteca ao iniciar: a `escala` multiplica ele. */
  const baseRef = useRef<number | null>(null)
  const limparRef = useRef<(() => void) | null>(null)
  /** Dados girando enquanto a pessoa segura. */
  const seguroRef = useRef<{ malhas: Malha[]; raf: number; caixa: CaixaInterna } | null>(null)
  /** Onde os dados segurados estavam ao soltar: a próxima rolagem sai dali. */
  const lancamentoRef = useRef<DadoSeguro[] | null>(null)
  const pedidoRef = useRef(0)
  /** A caixa que rolou por último: é nela que `onde` procura os dados. */
  const internaRef = useRef<CaixaInterna | null>(null)
  /** A última rolagem: trocar as paredes no meio dela mudaria o resultado que os dados mostram. */
  const rolandoRef = useRef<Promise<unknown> | undefined>(undefined)
  const limiteRef = useRef(limite)
  /** A rolagem de agora vai direto para os dados parados. */
  const paradosRef = useRef(false)

  useEffect(() => {
    configRef.current = { sons, volume, forca, limite, folga, escala, reducao, larguraBase }
    // Ligar e desligar o som depois de iniciada: a biblioteca não toca com volume 0.
    void caixaRef.current
      ?.then((caixa) => {
        ;(caixa as unknown as { volume: number }).volume = sons ? volume : 0
      })
      .catch(() => {})
  }, [sons, volume, forca, limite, folga, escala, reducao, larguraBase])

  // Outro formato de bandeja: quando os dados pararem, saem da mesa e a caixa é medida e montada de novo.
  useEffect(() => {
    if (limiteRef.current === limite) return
    limiteRef.current = limite
    const remontar = async () => {
      const caixa = (await caixaRef.current) as unknown as CaixaInterna | null
      let ultima: Promise<unknown> | undefined
      while (ultima !== rolandoRef.current) {
        ultima = rolandoRef.current
        await ultima?.catch(() => {})
      }
      if (!caixa || limiteRef.current !== limite) return
      caixa.clearDice()
      caixa.setDimensions()
    }
    void remontar().catch(() => {})
  }, [limite])

  // A cor escolhida pela pessoa (Perfil ou bandeja) é a padrão: vale para o que não traz cor própria
  // (a Início e os dados segurados). Cada rolagem pode trazer a cor de quem rolou (`rolar`). A cor
  // troca na hora, sem recriar a caixa nem baixar a biblioteca de novo.
  const { escolha } = useCorDosDados()
  const padrao = useMemo(() => coresDaEscolha(escolha), [escolha])
  const padraoRef = useRef(padrao)
  /** As cores que a caixa está usando agora. */
  const coresRef = useRef(padrao)
  const aplicarCores = async (caixa: DiceBox, cores: CoresDoDado) => {
    await carregarFonte(cores)
    const mesmoVisual = conjuntoDeCores(cores).name === conjuntoDeCores(coresRef.current).name
    coresRef.current = cores
    if (mesmoVisual) {
      void trocarSom(caixa, coresRef)
      return
    }
    if (caixa.renderer) caixa.renderer.domElement.style.filter = halo(cores) ?? ''
    await (caixa as unknown as { updateConfig(c: object): Promise<void> }).updateConfig({
      theme_customColorset: conjuntoDeCores(cores),
    })
    void trocarSom(caixa, coresRef)
  }
  useEffect(() => {
    padraoRef.current = padrao
    void caixaRef.current?.then((caixa) => aplicarCores(caixa, padrao)).catch(() => {})
  }, [padrao])

  /**
   * Troca o tamanho dos dados: a biblioteca cria a geometria (e o corpo físico) de cada tipo com o
   * `baseScale` e guarda em cache, então o cache é limpo quando o tamanho muda.
   */
  const ajustarTamanho = (caixa: CaixaInterna, escala: number) => {
    const fabrica = caixa.DiceFactory
    baseRef.current ??= fabrica.baseScale
    const novo = baseRef.current * escala * configRef.current.reducao
    if (Math.abs(fabrica.baseScale - novo) < 0.5) return
    fabrica.baseScale = novo
    fabrica.geometries = {}
  }

  const carregar = () => {
    caixaRef.current ??= (async () => {
      const [{ default: DiceBoxClass }] = await Promise.all([
        import('@3d-dice/dice-box-threejs'),
        carregarFonte(coresRef.current),
      ])
      // Os sons sempre carregam: desligar é volume 0, para dar para ligar de novo depois.
      const caixa = new DiceBoxClass(`#${id}`, {
        assetPath: '/dados/',
        sounds: true,
        volume: configRef.current.sons ? configRef.current.volume : 0,
        strength: configRef.current.forca,
        ...TEMA,
        theme_customColorset: conjuntoDeCores(coresRef.current),
      })
      prepararAcabamentos(caixa as unknown as CaixaComAcabamento)
      // Paredes do limite: refeitas toda vez que a biblioteca remonta a caixa (ao redimensionar).
      const interna = caixa as unknown as CaixaInterna
      const montarCaixa = interna.makeWorldBox.bind(interna)
      const paredes: Paredes = new Map()
      pararNoContorno(interna.world.narrowphase, paredes)
      assentarDados(interna)
      pularAnimacao(interna, paradosRef)
      // Se o mundo não mudou (só o desenho foi ampliado), as paredes ficam: trocá-las no meio de uma
      // rolagem mudaria o resultado que os dados mostram.
      let montado: { w: number; h: number; limite?: [number, number][]; folga: number } | null =
        null
      interna.makeWorldBox = () => {
        const { containerWidth: w, containerHeight: h } = interna.display
        const { limite: contorno, folga: margem } = configRef.current
        if (
          montado &&
          montado.limite === contorno &&
          montado.folga === margem &&
          Math.abs(montado.w - w) < 1 &&
          Math.abs(montado.h - h) < 1
        )
          return
        montado = { w, h, limite: contorno, folga: margem }
        montarCaixa()
        const lim = configRef.current.limite
        if (lim) paredesDoLimite(interna, lim, configRef.current.folga, paredes)
      }
      // Com `larguraBase`, o mundo para de crescer nela e a câmera amplia o desenho: os dados na
      // mesa, os que estão rolando e os próximos acompanham o contêiner, com a mesma física.
      const medir = interna.setDimensions.bind(interna)
      let medido = ''
      interna.setDimensions = () => {
        const { clientWidth: w, clientHeight: h } = interna.container
        if (!w || !h) return
        // o formato trocou no meio de uma rolagem: a caixa muda quando os dados pararem
        if (interna.rolling && montado && montado.limite !== configRef.current.limite) return
        const razao = Math.min(MAXIMO_DE_PIXELS, window.devicePixelRatio || 1)
        // Nada mudou: a biblioteca pede a medida a cada `resize` da janela (no celular, também quando a
        // barra do navegador some), porque compara o canvas em pixels da tela com o contêiner em px.
        if (
          medido === `${w}x${h}` &&
          razao === interna.renderer.getPixelRatio() &&
          montado?.limite === configRef.current.limite
        )
          return
        medido = `${w}x${h}`
        // A biblioteca desenha 1 pixel por px, e numa tela de celular (2 ou 3 por px) sai desfocado.
        interna.renderer.setPixelRatio(razao)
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
      // A biblioteca só mede de novo quando a janela muda; a área também muda sozinha (ampliar a bandeja).
      const observador = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = interna.container
        if (medido && medido !== `${w}x${h}`) interna.setDimensions()
      })
      observador.observe(interna.container)
      limparRef.current = () => {
        observador.disconnect()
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
      void trocarSom(caixa, coresRef)
      if (caixa.renderer) caixa.renderer.domElement.style.filter = halo(coresRef.current) ?? ''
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
      const comSom = !opcoes?.parados && (opcoes?.sons ?? configRef.current.sons)
      ;(caixa as unknown as { volume: number }).volume = comSom ? configRef.current.volume : 0
      if (comSom)
        await Promise.race([
          trocarSom(caixa, coresRef),
          new Promise((ok) => window.setTimeout(ok, ESPERA_DOS_SONS_MS)),
        ])
      const onde = largar()
      if (onde?.length) lancamentoRef.current = onde
      const interna = caixa as unknown as CaixaInterna
      internaRef.current = interna
      interna.strength = opcoes?.forca ?? configRef.current.forca
      ajustarTamanho(interna, opcoes?.escala ?? configRef.current.escala)
      // O contêiner pode ter acabado de mudar de lugar e de tamanho, antes de o observador ver.
      if (interna.renderer.domElement.clientWidth !== interna.container.clientWidth)
        interna.setDimensions()
      paradosRef.current = opcoes?.parados ?? false
      const rolagem = caixa.roll(notacao)
      rolandoRef.current = rolagem
      const resultado = await rolagem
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
    onde: () => {
      const caixa = internaRef.current
      if (!caixa) return []
      const { containerWidth: W, containerHeight: H } = caixa.display
      return caixa.diceList.map(({ body }) => ({
        x: (body.position.x / W + 1) / 2,
        y: (1 - body.position.y / H) / 2,
      }))
    },
    foto: () => {
      const caixa = internaRef.current
      if (!caixa) return null
      // o navegador apaga o canvas depois de mostrar: desenha de novo e copia na mesma hora
      caixa.renderer.render(caixa.scene, caixa.camera)
      return caixa.renderer.domElement.toDataURL('image/webp', 0.9)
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
      internaRef.current = null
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
