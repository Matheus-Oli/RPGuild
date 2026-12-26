import type { CoresDoDado } from '@/lib/corDosDados'
import {
  carregarFonte,
  conjuntoDeCores,
  prepararAcabamentos,
  type CaixaComAcabamento,
} from './acabamentoDoDado'

/** Lado da foto, em pixels. */
const LADO = 384
/** A face 20 na geometria do d20 da biblioteca. */
const FACE_DO_20 = 21
/** O número é desenhado torto na textura do d20: isto o põe em pé. */
const TORTO = (7.5 * Math.PI) / 180
/** Onde o dado fica e de onde a câmera olha. */
const ALTURA = 140
const CAMERA = 900

/* As partes do three.js (empacotado na biblioteca) usadas aqui. */
interface Vetor {
  set(x: number, y: number, z: number): void
  x: number
  y: number
  fromBufferAttribute(a: Atributo, i: number): Vetor
  applyQuaternion(q: Rotacao): Vetor
  clone(): Vetor
  sub(v: Vetor): Vetor
  add(v: Vetor): Vetor
  multiplyScalar(n: number): Vetor
  constructor: new (x?: number, y?: number, z?: number) => Vetor
}
interface Rotacao {
  setFromUnitVectors(de: Vetor, para: Vetor): void
  setFromAxisAngle(eixo: Vetor, angulo: number): Rotacao
  premultiply(q: Rotacao): void
  constructor: new () => Rotacao
}
interface Atributo {
  array: ArrayLike<number>
  getX(i: number): number
  getY(i: number): number
}
interface Descartavel {
  dispose(): void
}
interface Material extends Descartavel {
  map: Descartavel | null
  bumpMap: Descartavel | null
  alphaMap: Descartavel | null
  emissiveMap: Descartavel | null
  metalnessMap: Descartavel | null
}
interface Malha {
  material: Material[]
  children: Malha[]
  position: Vetor
  quaternion: Rotacao
  geometry: {
    groups: { materialIndex: number; start: number }[]
    attributes: { normal: Atributo; position: Atributo; uv: Atributo }
  }
}
interface Camera {
  position: Vetor
  fov: number
  aspect: number
  clone(): Camera
  lookAt(x: number, y: number, z: number): void
  updateProjectionMatrix(): void
}
interface Estudio {
  initialize(): Promise<void>
  updateConfig(config: object): Promise<void>
  DiceFactory: { create(tipo: string): Malha | null }
  scene: { add(m: Malha): void; remove(m: Malha): void }
  desk?: { visible: boolean }
  camera: Camera
  renderer: {
    domElement: HTMLCanvasElement
    setPixelRatio(n: number): void
    setSize(l: number, a: number): void
    render(cena: unknown, camera: Camera): void
  }
}

/** Vira o d20 com a face 20 para a câmera, o número em pé e um pouco de lado. */
function posar(dado: Malha) {
  const { groups, attributes } = dado.geometry
  const { normal, position, uv } = attributes
  const inicio = groups.find((g) => g.materialIndex === FACE_DO_20)?.start ?? 0
  const V = dado.position.constructor
  const Q = dado.quaternion.constructor
  const n = normal.array
  dado.quaternion.setFromUnitVectors(
    new V(n[inicio * 3], n[inicio * 3 + 1], n[inicio * 3 + 2]),
    new V(0, 0, 1),
  )
  // para que lado aponta o "em cima" da textura desta face, pelas coordenadas dela
  const [a, b, c] = [0, 1, 2].map((j) => ({
    ponto: new V().fromBufferAttribute(position, inicio + j).applyQuaternion(dado.quaternion),
    u: uv.getX(inicio + j),
    v: uv.getY(inicio + j),
  }))
  const [u1, v1, u2, v2] = [b.u - a.u, b.v - a.v, c.u - a.u, c.v - a.v]
  const area = u1 * v2 - v1 * u2
  const cima = b.ponto
    .clone()
    .sub(a.ponto)
    .multiplyScalar(-u2 / area)
    .add(
      c.ponto
        .clone()
        .sub(a.ponto)
        .multiplyScalar(u1 / area),
    )
  const girar = (eixo: Vetor, angulo: number) =>
    dado.quaternion.premultiply(new Q().setFromAxisAngle(eixo, angulo))
  girar(new V(0, 0, 1), Math.PI / 2 - Math.atan2(cima.y, cima.x) + TORTO)
  girar(new V(1, 0, 0), -0.22)
  girar(new V(0, 1, 0), 0.26)
  dado.position.set(0, 0, ALTURA)
}

/** Uma caixa de dados fora da tela, só para tirar as fotos: a mesma para o site inteiro. */
let estudio: Promise<{ caixa: Estudio; camera: Camera }> | undefined

async function abrirEstudio() {
  const { default: DiceBoxClass } = await import('@3d-dice/dice-box-threejs')
  const area = document.createElement('div')
  area.id = 'estudio-dos-dados'
  area.setAttribute('aria-hidden', 'true')
  area.style.cssText = `position:fixed;left:-9999px;top:0;width:${LADO}px;height:${LADO}px;visibility:hidden`
  document.body.append(area)
  const caixa = new DiceBoxClass(`#${area.id}`, {
    assetPath: '/dados/',
    sounds: false,
    theme_surface: 'red-felt',
    color_spotlight: 0xfff1dc,
    light_intensity: 0.85,
  }) as unknown as Estudio
  prepararAcabamentos(caixa as unknown as CaixaComAcabamento)
  await caixa.initialize()
  if (caixa.desk) caixa.desk.visible = false
  const camera = caixa.camera.clone()
  camera.position.set(0, 0, CAMERA)
  camera.fov = 13.4
  camera.aspect = 1
  camera.lookAt(0, 0, ALTURA)
  camera.updateProjectionMatrix()
  caixa.renderer.setPixelRatio(1)
  caixa.renderer.setSize(LADO, LADO)
  return { caixa, camera }
}

/** Arrastar o seletor de cor pede muitas fotos: só as últimas ficam. */
const FOTOS_GUARDADAS = 60
const fotos = new Map<string, Promise<string>>()
/** As fotos saem uma por vez: a cor vale para a caixa inteira. */
let fila: Promise<unknown> = Promise.resolve()

/** Solta da placa de vídeo o que só esta foto usou. */
function descartar({ material, children }: Malha) {
  for (const m of material) {
    for (const t of [m.map, m.bumpMap, m.alphaMap, m.emissiveMap, m.metalnessMap]) t?.dispose()
    m.dispose()
  }
  children.forEach(descartar)
}

/** Um d20 na pose da foto. O `desenhar` devolve o canvas do estúdio, que o próximo desenho apaga. */
async function montar(conjunto: ReturnType<typeof conjuntoDeCores>) {
  const { caixa, camera } = await (estudio ??= abrirEstudio())
  await caixa.updateConfig({ theme_customColorset: conjunto })
  const dado = caixa.DiceFactory.create('d20')
  if (!dado) throw new Error('A biblioteca não montou o d20.')
  posar(dado)
  const V = dado.position.constructor
  const Q = dado.quaternion.constructor
  return {
    desenhar() {
      caixa.scene.add(dado)
      caixa.renderer.render(caixa.scene, camera)
      caixa.scene.remove(dado)
      return caixa.renderer.domElement
    },
    /** Gira a partir de como está, em radianos: para o lado e para baixo. */
    girar(lado: number, baixo: number) {
      dado.quaternion.premultiply(new Q().setFromAxisAngle(new V(0, 1, 0), lado))
      dado.quaternion.premultiply(new Q().setFromAxisAngle(new V(1, 0, 0), baixo))
    },
    descartar: () => descartar(dado),
  }
}

export type DadoMontado = Awaited<ReturnType<typeof montar>>

async function tirar(conjunto: ReturnType<typeof conjuntoDeCores>) {
  const dado = await montar(conjunto)
  const foto = dado.desenhar().toDataURL('image/webp', 0.9)
  dado.descartar()
  return foto
}

/** Um d20 para girar na tela (`DadoGirando`), na mesma fila das fotos. Quem pede descarta. */
export function montarDado(cores: CoresDoDado): Promise<DadoMontado> {
  const dado = fila.then(() => carregarFonte(cores)).then(() => montar(conjuntoDeCores(cores)))
  fila = dado.catch(() => {})
  return dado
}

/**
 * A foto de um d20 com qualquer cor, textura, material e fonte, igual ao que rola na mesa (data URL). Baixa
 * a biblioteca na primeira vez; rejeita se o navegador não tiver WebGL.
 */
export function fotografarDado(cores: CoresDoDado): Promise<string> {
  const conjunto = conjuntoDeCores(cores)
  const pronta = fotos.get(conjunto.name)
  if (pronta) return pronta
  const foto = fila.then(() => carregarFonte(cores)).then(() => tirar(conjunto))
  fila = foto.catch(() => fotos.delete(conjunto.name))
  fotos.set(conjunto.name, foto)
  if (fotos.size > FOTOS_GUARDADAS) fotos.delete(fotos.keys().next().value ?? '')
  return foto
}
