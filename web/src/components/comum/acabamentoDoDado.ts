import {
  misturar,
  type CoresDoDado,
  type FonteDoDado,
  type MaterialDoDado,
  type TexturaDoDado,
} from '@/lib/corDosDados'
import {
  pintarBrasa,
  pintarCarvao,
  pintarEscovado,
  pintarOsso,
  pintarPedra,
  type Pintura,
} from './pinturaDoDado'

/*
 * Texturas e materiais dos dados 3D, por cima da @3d-dice/dice-box-threejs. A biblioteca só tem os
 * materiais básicos (plástico e madeira aqui); os outros são montados
 * neste arquivo sobre os dela.
 */

/** Uma textura na forma da biblioteca. */
interface TexturaDaBiblioteca {
  name: string
  /** Como a imagem entra sobre a cor do dado (`globalCompositeOperation`). */
  composite: string
  source?: string
  source_bump?: string
  material?: string
}

/** As partes do three.js (empacotado na biblioteca) que este arquivo usa. */
interface Textura {
  image: HTMLCanvasElement
  mapping: number
  encoding: number
  needsUpdate: boolean
  constructor: new (imagem: HTMLCanvasElement) => Textura
}
interface Cor {
  set(cor: string): void
}
interface Material {
  map: Textura
  color: Cor
  emissive: Cor
  emissiveMap: Textura | null
  emissiveIntensity: number
  alphaMap: Textura | null
  envMap: Textura | null
  envMapIntensity: number
  metalness: number
  metalnessMap: Textura | null
  roughness: number
  shininess: number
  specular: Cor
  combine: number
  reflectivity: number
  opacity: number
  side: number
  clone(): Material
}
interface Malha {
  geometry: unknown
  material: Material[]
  renderOrder: number
  add(filha: Malha): void
  constructor: new (geometria: unknown, material: Material[]) => Malha
}

interface TipoDeDado {
  type: string
  font: string
  shape: string
  /** Os números de cada material (0 são as arestas); no d4, uma lista por rotação. */
  labels: unknown[]
}
interface Fabrica {
  baseScale: number
  colordata: { name: string }
  dice_material: string
  dice_texture_rand: TexturaDaBiblioteca
  materials_cache: object
  applyColorSet(conjunto: object): void
  create(tipo: string): Malha | null
  createMaterials(
    tipo: TipoDeDado,
    tamanho: number,
    margem: number,
    cache?: boolean,
    rotacao?: number,
  ): Material[]
  createTextMaterial(
    tipo: TipoDeDado,
    textos: unknown[],
    indice: number,
    tamanho: number,
    margem: number,
    textura: TexturaDaBiblioteca,
    numeros: string,
    contorno: string,
    corpo: string,
    cache: boolean,
  ): { composite: Textura }
}
export interface CaixaComAcabamento {
  DiceFactory: Fabrica
  DiceColors: { getTexture(id: string): TexturaDaBiblioteca }
}

/** A textura na biblioteca: o arquivo em `public/dados/textures/`, o relevo e como entra na cor. */
const ARQUIVOS_DAS_TEXTURAS: Record<
  TexturaDoDado,
  { arquivo?: string; relevo?: string; composicao?: string }
> = {
  lisa: {},
  marble: { arquivo: 'marble' },
  wood: { arquivo: 'wood', relevo: 'wood' },
  ice: { arquivo: 'ice', relevo: 'ice', composicao: 'destination-in' },
  water: { arquivo: 'water', relevo: 'water', composicao: 'destination-in' },
  stainedglass: { arquivo: 'stainedglass', relevo: 'stainedglass-bump' },
  lizard: { arquivo: 'lizard', relevo: 'lizard' },
  tiger: { arquivo: 'tiger', relevo: 'tiger' },
  // feita para o site: as da biblioteca escurecem ou clareiam demais a cor do dado
  'glitter-rpguild': { arquivo: 'glitter-rpguild', composicao: 'source-over' },
  glitter: { arquivo: 'glitter', relevo: 'glitter-bump' },
  'glitter-alpha': { arquivo: 'glitter-alpha', composicao: 'destination-in' },
  stars: { arquivo: 'stars', relevo: 'stars' },
  astral: { arquivo: 'astral', relevo: 'stars' },
  clouds: { arquivo: 'cloudy.alt', relevo: 'cloudy.alt' },
  mist: { arquivo: 'cloudy', relevo: 'cloudy.alt', composicao: 'destination-in' },
  fire: { arquivo: 'fire', relevo: 'fire' },
  paper: { arquivo: 'paper', relevo: 'paper-bump' },
  speckles: { arquivo: 'speckles', relevo: 'speckles' },
  metal: { arquivo: 'metal', relevo: 'metal-bump' },
  leopard: { arquivo: 'leopard', relevo: 'leopard' },
  cheetah: { arquivo: 'cheetah', relevo: 'cheetah' },
  dragon: { arquivo: 'dragon', relevo: 'dragon-bump' },
  feather: { arquivo: 'feather', relevo: 'feather-bump' },
  skulls: { arquivo: 'skulls', relevo: 'skulls' },
}

const SEM_TEXTURA: TexturaDaBiblioteca = {
  name: 'none',
  composite: 'source-over',
  material: 'none',
}

const arquivo = (nome?: string) => (nome ? `textures/${nome}.webp` : '')

function texturaDaBiblioteca(id: string): TexturaDaBiblioteca {
  const t = ARQUIVOS_DAS_TEXTURAS[id as TexturaDoDado]
  // Sempre um objeto novo: a biblioteca escreve nele.
  if (!t?.arquivo) return { ...SEM_TEXTURA }
  return {
    name: id,
    composite: t.composicao ?? 'multiply',
    source: arquivo(t.arquivo),
    source_bump: arquivo(t.relevo),
    material: 'none',
  }
}

/** O material da biblioteca em que cada um se apoia ('none' é o plástico dela). */
const BASE: Record<MaterialDoDado, string> = {
  plastico: 'none',
  madeira: 'wood',
  metal: 'metal',
  translucido: 'none',
  neon: 'none',
  perolado: 'metal',
  fosco: 'metal',
  porcelana: 'metal',
  vidro: 'none',
  pedra: 'metal',
  osso: 'metal',
  escovado: 'metal',
  holografico: 'metal',
  brasa: 'metal',
}

/**
 * O conjunto de cores na forma da biblioteca. Ela guarda cada conjunto pelo nome, então o nome leva
 * tudo: outra cor, textura, fonte ou material é outro conjunto. O material vai no fim do nome, e não em
 * `material`, porque com ele a biblioteca pede os sons daquele material (o site só tem os do plástico).
 */
export const conjuntoDeCores = (cores: CoresDoDado) => {
  const { background, foreground, outline, edge } = cores
  const { textura = 'lisa', material = 'plastico', fonte = 'original' } = cores
  return {
    name: ['rpguild', background, foreground, outline, edge, textura, fonte, material].join('|'),
    background,
    foreground,
    outline,
    edge,
    texture: textura,
    material: 'none' as const,
  }
}

const materialDaFabrica = (fabrica: Fabrica) =>
  fabrica.colordata.name.split('|').pop() as MaterialDoDado

/** Quanto esperar uma fonte: a rolagem não pode travar por causa dela. */
const ESPERA_DA_FONTE_MS = 3000

const familia = (fonte: string) => `rpguild-dado-${fonte}`
const fontes = new Map<FonteDoDado, Promise<unknown>>()
const prontas = new Set<string>()

/**
 * Baixa a fonte dos números. Chamar antes de aplicar as cores: a biblioteca desenha os números num
 * canvas, que não espera a fonte. Se ela falhar ou demorar, os números saem na original.
 */
export async function carregarFonte({ fonte = 'original' }: CoresDoDado) {
  if (fonte === 'original') return
  let baixando = fontes.get(fonte)
  if (!baixando) {
    baixando = new FontFace(familia(fonte), `url(/dados/fontes/${fonte}.woff2)`)
      .load()
      .then((pronta) => {
        document.fonts.add(pronta)
        prontas.add(familia(fonte))
      })
      .catch(() => fontes.delete(fonte))
    fontes.set(fonte, baixando)
  }
  await Promise.race([baixando, new Promise((ok) => setTimeout(ok, ESPERA_DA_FONTE_MS))])
}

/** O brilho em volta do dado Neon, um `filter` de CSS; os outros não têm. */
export const halo = (cores: CoresDoDado) =>
  cores.material === 'neon' ? `drop-shadow(0 0 10px ${cores.foreground})` : undefined

/* Constantes do three.js. */
const COSTAS = 1
const REFLEXO_EM_VOLTA = 303
const SRGB = 3001
const SOMAR = 2

/** Um cenário desenhado num canvas, para o dado refletir. */
function cenario(Classe: Textura['constructor'], pintar: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const c = canvas.getContext('2d')
  if (c) pintar(c)
  const textura = new Classe(canvas)
  textura.mapping = REFLEXO_EM_VOLTA
  textura.encoding = SRGB
  textura.needsUpdate = true
  return textura
}

function pintarFaixas(
  c: CanvasRenderingContext2D,
  [x, y]: [number, number],
  faixas: [number, string][],
) {
  const g = c.createLinearGradient(0, 0, x, y)
  faixas.forEach(([onde, cor]) => g.addColorStop(onde, cor))
  c.fillStyle = g
  c.fillRect(0, 0, 1024, 512)
}

/** Estúdio com luzes altas: o reflexo do metal. */
function pintarEstudio(c: CanvasRenderingContext2D) {
  pintarFaixas(
    c,
    [0, 512],
    [
      [0, '#ffffff'],
      [0.2, '#cfd6e0'],
      [0.42, '#77808e'],
      [0.5, '#23262c'],
      [0.7, '#8d8478'],
      [1, '#4a443d'],
    ],
  )
  c.fillStyle = '#ffffff'
  for (const x of [60, 300, 560, 830]) c.fillRect(x, 60, 90, 230)
}

/** Tons claros que mudam de lado a lado: o brilho da pérola. */
function pintarPerola(c: CanvasRenderingContext2D) {
  const tons = [
    '#ffd9ea',
    '#d9f3ff',
    '#e9ffe0',
    '#fff3cf',
    '#e6d8ff',
    '#cfeaff',
    '#ffd6e6',
    '#dcffe9',
  ]
  pintarFaixas(
    c,
    [1024, 512],
    [...tons, tons[0]].map((cor, i) => [i / tons.length, cor]),
  )
  pintarFaixas(
    c,
    [0, 512],
    [
      [0, 'rgba(255,255,255,.7)'],
      [0.5, 'rgba(255,255,255,0)'],
      [1, 'rgba(60,40,80,.55)'],
    ],
  )
}

/** O arco-íris que o Holográfico reflete. */
function pintarArcoIris(c: CanvasRenderingContext2D) {
  const tons = [
    '#ff4fa0',
    '#ffb34f',
    '#f6ff5e',
    '#4fffa0',
    '#4fd8ff',
    '#7a5cff',
    '#ff4fd8',
    '#ffb34f',
    '#5effb0',
    '#4f9dff',
  ]
  pintarFaixas(
    c,
    [1024, 512],
    [...tons, tons[0]].map((cor, i) => [i / tons.length, cor]),
  )
  pintarFaixas(
    c,
    [0, 512],
    [
      [0, 'rgba(255,255,255,.55)'],
      [0.45, 'rgba(255,255,255,0)'],
      [1, 'rgba(20,10,50,.45)'],
    ],
  )
}

/** Os materiais opacos sobre o "metal" da biblioteca: o quanto refletem, e o quê. */
const OPACOS: Partial<
  Record<
    MaterialDoDado,
    {
      metalness: number
      roughness: number
      reflexo?: { pintar: (c: CanvasRenderingContext2D) => void; forca: number }
      pintura?: Pintura
    }
  >
> = {
  metal: { metalness: 1, roughness: 0.16, reflexo: { pintar: pintarEstudio, forca: 1.5 } },
  perolado: { metalness: 0.55, roughness: 0.28, reflexo: { pintar: pintarPerola, forca: 1.15 } },
  fosco: { metalness: 0, roughness: 1 },
  porcelana: { metalness: 0, roughness: 0.06, reflexo: { pintar: pintarEstudio, forca: 0.55 } },
  pedra: { metalness: 0, roughness: 1, pintura: pintarPedra },
  osso: { metalness: 0, roughness: 0.55, pintura: pintarOsso },
  escovado: {
    metalness: 1,
    roughness: 0.42,
    reflexo: { pintar: pintarEstudio, forca: 1.7 },
    pintura: pintarEscovado,
  },
  holografico: {
    metalness: 1,
    roughness: 0.12,
    reflexo: { pintar: pintarArcoIris, forca: 1.9 },
  },
  brasa: { metalness: 0, roughness: 0.95, pintura: pintarCarvao },
}

/**
 * Quantos conjuntos de cores a caixa guarda prontos. Cada face é um canvas de 512 px: sem limite,
 * uma mesa cheia (ou trocar muito de cor) comeria a memória do celular.
 */
const CONJUNTOS_GUARDADOS = 6

/**
 * Ensina a caixa a usar as texturas e os materiais do site (`conjuntoDeCores`). Chamar logo depois
 * de criar a caixa, antes de iniciar.
 */
export function prepararAcabamentos(caixa: CaixaComAcabamento) {
  const fabrica = caixa.DiceFactory
  caixa.DiceColors.getTexture = texturaDaBiblioteca

  // A biblioteca guarda cada face pelo tipo do dado e pelas cores: a fonte entra no tipo.
  const escrever = fabrica.createTextMaterial.bind(fabrica)
  fabrica.createTextMaterial = (tipo, ...resto) => {
    const nome = familia(fabrica.colordata.name.split('|')[6])
    return escrever(
      prontas.has(nome) ? { ...tipo, type: tipo.type + nome, font: `${nome}, ${tipo.font}` } : tipo,
      ...resto,
    )
  }

  /** As faces extras (máscaras e lado de trás), que a biblioteca não guarda. */
  const extras = new Map<string, Textura>()
  const guardados = new Set<string>()

  const aplicar = fabrica.applyColorSet.bind(fabrica)
  fabrica.applyColorSet = (conjunto) => {
    aplicar(conjunto)
    if (guardados.size >= CONJUNTOS_GUARDADOS && !guardados.has(fabrica.colordata.name)) {
      guardados.clear()
      extras.clear()
      fabrica.materials_cache = {}
    }
    guardados.add(fabrica.colordata.name)
    fabrica.dice_material = BASE[materialDaFabrica(fabrica)] ?? 'none'
  }

  const cenarios = new Map<unknown, Textura>()
  const refletir = (Classe: Textura['constructor'], pintar: Parameters<typeof cenario>[1]) => {
    const pronto = cenarios.get(pintar) ?? cenario(Classe, pintar)
    cenarios.set(pintar, pronto)
    return pronto
  }
  /** As faces de trás de cada lista de materiais translúcidos. */
  const costas = new WeakMap<Material[], Material[]>()

  const criar = fabrica.createMaterials.bind(fabrica)
  fabrica.createMaterials = (tipo, tamanho, margem, cache = true, rotacao = 0) => {
    const faces = criar(tipo, tamanho, margem, cache, rotacao)
    const material = materialDaFabrica(fabrica)
    if (material === 'plastico' || material === 'madeira') return faces

    const { 1: corpo, 2: numeros, 3: contorno } = fabrica.colordata.name.split('|')
    const d4 = tipo.shape === 'd4'
    const textos = d4 ? (tipo.labels[rotacao] as unknown[]) : tipo.labels
    /** A mesma face da biblioteca, com outras cores (para máscaras e para o lado de trás). */
    const face = (
      i: number,
      corDosNumeros: string,
      corDoContorno: string,
      corDoCorpo: string,
      textura = SEM_TEXTURA,
    ) => {
      const chave = [
        fabrica.colordata.name,
        d4 ? JSON.stringify(textos[i]) : tipo.shape + String(textos[i]) + i,
        corDosNumeros,
        corDoCorpo,
        textura.name,
      ].join()
      let pronta = extras.get(chave)
      if (!pronta) {
        pronta = fabrica.createTextMaterial(
          tipo,
          textos,
          i,
          d4 ? fabrica.baseScale / 2 : tamanho,
          d4 ? fabrica.baseScale * 2 : margem,
          textura,
          corDosNumeros,
          corDoContorno,
          corDoCorpo,
          false,
        ).composite
        extras.set(chave, pronta)
      }
      return pronta
    }

    /** Uma cópia da face com um desenho por cima (a original é a mesma para todos os dados). */
    const pintada = (base: Textura, i: number, nome: string, pintar: Pintura) => {
      const chave = [
        fabrica.colordata.name,
        d4 ? JSON.stringify(textos[i]) : tipo.shape + String(textos[i]) + i,
        nome,
      ].join()
      let pronta = extras.get(chave)
      if (!pronta) {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = base.image.width
        const c = canvas.getContext('2d')
        c?.drawImage(base.image, 0, 0)
        if (c) pintar(c, canvas.width, i)
        pronta = new base.constructor(canvas)
        pronta.encoding = base.encoding
        pronta.needsUpdate = true
        extras.set(chave, pronta)
      }
      return pronta
    }

    const opaco = OPACOS[material]
    if (opaco) {
      const { metalness, roughness, reflexo, pintura } = opaco
      faces.forEach((m, i) => {
        m.metalness = metalness
        m.roughness = roughness
        m.color.set('#ffffff')
        m.envMap = reflexo ? refletir(faces[0].map.constructor, reflexo.pintar) : null
        if (reflexo) m.envMapIntensity = reflexo.forca
        if (i && pintura) m.map = pintada(m.map, i, 'pintura', pintura)
        // os números não refletem, para continuarem legíveis
        if (i && metalness === 1) m.metalnessMap = face(i, '#000000', '#000000', '#ffffff')
        if (material !== 'brasa') return
        m.emissive.set(i ? '#ffffff' : corpo)
        m.emissiveIntensity = i ? 1.5 : 0.55
        if (i)
          m.emissiveMap = pintada(
            face(i, numeros, '#000000', '#000000'),
            i,
            'brasa',
            pintarBrasa(corpo),
          )
      })
      return faces
    }

    if (material === 'neon') {
      faces.forEach((m, i) => {
        m.emissive.set(i ? '#ffffff' : numeros)
        m.emissiveIntensity = i ? 1.6 : 1.5
        if (i) m.emissiveMap = face(i, numeros, '#000000', '#000000')
      })
      return faces
    }

    // Translúcido e Vidro: a face da frente deixa passar parte da luz (menos nos números) e a de trás é
    // outra malha, desenhada antes, com os números apagados.
    const tras = faces.map((m, i) => {
      const t = m.clone()
      t.side = COSTAS
      t.opacity = 0.95
      const textura = i ? fabrica.dice_texture_rand : SEM_TEXTURA
      t.map = face(i, misturar(corpo, numeros, 0.3), misturar(corpo, contorno, 0.3), corpo, textura)
      t.emissive.set(corpo)
      t.emissiveIntensity = 0.35
      return t
    })
    faces.forEach((m, i) => {
      m.alphaMap = face(i, '#ffffff', '#ffffff', i ? '#b8b8b8' : '#808080')
      m.shininess = 140
      // brilho fraco: com branco, a face de cima (a do resultado) estoura e o número some
      m.specular.set('#333333')
      m.emissive.set('#ffffff')
      m.emissiveMap = m.map
      m.emissiveIntensity = 0.45
      if (material !== 'vidro') return
      // mais claro por dentro e com o estúdio refletido
      m.alphaMap = face(i, '#ffffff', '#ffffff', i ? '#606060' : '#a0a0a0')
      m.emissiveIntensity = 0.3
      m.envMap = refletir(faces[0].map.constructor, pintarEstudio)
      m.combine = SOMAR
      m.reflectivity = 0.35
    })
    costas.set(faces, tras)
    return faces
  }

  const montar = fabrica.create.bind(fabrica)
  fabrica.create = (tipo) => {
    const dado = montar(tipo)
    if (!dado || !costas.has(dado.material)) return dado
    const tras = new dado.constructor(dado.geometry, dado.material)
    // A biblioteca troca a geometria (e, no d4, os materiais) do dado para ele mostrar o resultado
    // sorteado: o lado de trás acompanha.
    Object.defineProperties(tras, {
      geometry: { get: () => dado.geometry },
      material: { get: () => costas.get(dado.material) ?? dado.material },
    })
    tras.renderOrder = 1
    dado.renderOrder = 2
    dado.add(tras)
    return dado
  }
}
