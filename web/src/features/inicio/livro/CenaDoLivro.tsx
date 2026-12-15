import { ContactShadows, useTexture } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import {
  Bone,
  BoxGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  PerspectiveCamera,
  Skeleton,
  SkinnedMesh,
  SRGBColorSpace,
  Uint16BufferAttribute,
  Vector3,
  type Group,
  type Texture,
} from 'three'
import { criarTexturasDasPaginas, IMAGENS_DO_LIVRO } from './paginas'

/** Medidas do livro (unidades da cena). Proporção 2:3, como a arte. */
const LARGURA = 2
const ALTURA = 3
const ESPESSURA_CAPA = 0.06
const ESPESSURA_FOLHA = 0.014
/** Bloco das páginas que não viram: deixa o livro grosso. */
const ESPESSURA_MIOLO = 0.34
const FOLGA = 0.004
const SEGMENTOS = 24
const OSSOS = 8

const COR_COURO = '#4a1010'
const COR_PAPEL = '#efe4cb'

/** Quanto cada folha curva ao virar: a capa é dura, o papel curva mais. */
const CURVA = [0.35, 1.1, 1.1]

interface FolhaProps {
  indice: number
  frente: Texture
  verso: Texture
  espessura: number
  corDaBorda: string
  /** Altura da folha na pilha da direita (fechada). */
  alturaNaPilha: number
  /** Altura da dobradiça: a quina de cima da lombada, onde todas as folhas estão presas. */
  dobradica: number
  /** Quanto a folha virada desce além do plano (rad), para deitar na mesa à esquerda. */
  caida: number
  virada: boolean
  reduz: boolean
}

/** Uma folha (ou a capa) com ossos ao longo da largura, para curvar ao virar. */
function Folha({
  indice,
  frente,
  verso,
  espessura,
  corDaBorda,
  alturaNaPilha,
  dobradica,
  caida,
  virada,
  reduz,
}: FolhaProps) {
  const progresso = useRef(virada ? 1 : 0)
  const giro = useRef<Group>(null)
  const invalidate = useThree((s) => s.invalidate)

  const { malha, ossos } = useMemo(() => {
    const geo = new BoxGeometry(LARGURA, ALTURA, espessura, SEGMENTOS, 2, 1)
    geo.translate(LARGURA / 2, 0, 0)
    const pos = geo.attributes.position
    const passo = LARGURA / (OSSOS - 1)
    const indices: number[] = []
    const pesos: number[] = []
    const v = new Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const x = Math.min(LARGURA - 1e-6, Math.max(0, v.x)) / passo
      const osso = Math.floor(x)
      const peso = x - osso
      indices.push(osso, Math.min(osso + 1, OSSOS - 1), 0, 0)
      pesos.push(1 - peso, peso, 0, 0)
    }
    geo.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new Float32BufferAttribute(pesos, 4))

    const lista: Bone[] = []
    for (let i = 0; i < OSSOS; i++) {
      const osso = new Bone()
      osso.position.x = i === 0 ? 0 : passo
      if (i > 0) lista[i - 1].add(osso)
      lista.push(osso)
    }

    const borda = new MeshStandardMaterial({ color: corDaBorda, roughness: 0.9 })
    const materiais = [
      borda,
      borda,
      borda,
      borda,
      new MeshStandardMaterial({ map: frente, roughness: 0.75 }),
      new MeshStandardMaterial({ map: verso, roughness: 0.85 }),
    ]
    const m = new SkinnedMesh(geo, materiais)
    m.add(lista[0])
    m.updateMatrixWorld(true)
    m.bind(new Skeleton(lista))
    m.frustumCulled = false
    m.position.z = alturaNaPilha - dobradica
    return { malha: m, ossos: lista }
  }, [frente, verso, espessura, corDaBorda, alturaNaPilha, dobradica])

  useEffect(
    () => () => {
      malha.geometry.dispose()
      const mats = malha.material as MeshStandardMaterial[]
      new Set(mats).forEach((mat) => mat.dispose())
      malha.skeleton.dispose()
    },
    [malha],
  )

  useEffect(() => invalidate(), [virada, invalidate])

  // A folha gira na quina de cima da lombada (o grupo) e curva pelos ossos no caminho.
  // Virada, ela passa um pouco do plano e desce até a mesa, do lado esquerdo.
  const ossosRef = useRef<Bone[]>([])
  const aplicar = (t: number) => {
    if (giro.current) giro.current.rotation.y = -(Math.PI + caida) * t
    const curva = Math.sin(Math.PI * t) * CURVA[indice]
    const lista = ossosRef.current
    for (let i = 1; i < lista.length; i++) lista[i].rotation.y = curva / OSSOS
  }

  useLayoutEffect(() => {
    ossosRef.current = ossos
    aplicar(progresso.current)
  })

  useFrame((estado, dt) => {
    const alvo = virada ? 1 : 0
    const atual = progresso.current
    if (atual === alvo) return
    const proximo = reduz
      ? alvo
      : Math.abs(alvo - atual) < 0.002
        ? alvo
        : MathUtils.damp(atual, alvo, 3.6 - indice * 0.3, Math.min(dt, 0.05))
    progresso.current = proximo
    aplicar(proximo)
    estado.invalidate()
  })

  return (
    <group ref={giro} position-z={dobradica}>
      <primitive object={malha} />
    </group>
  )
}

function useTexturaSrgb(urls: string[]) {
  const texturas = useTexture(urls)
  useLayoutEffect(() => {
    texturas.forEach((t) => {
      t.colorSpace = SRGBColorSpace
      t.anisotropy = 4
      t.needsUpdate = true
    })
  }, [texturas])
  return texturas
}

/** Borda das páginas: listras finas, como folhas empilhadas. `deitada` gira as listras 90°. */
function criarTexturaDoMiolo() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#efe4cb'
    ctx.fillRect(0, 0, c.width, c.height)
    for (let x = 0; x < c.width; x += 2) {
      const tom = 200 + (Math.round(Math.sin(x * 12.9898) * 43758.5453) % 30)
      ctx.fillStyle = `rgba(${tom - 60}, ${tom - 80}, ${tom - 120}, ${0.18 + ((x * 7) % 5) * 0.03})`
      ctx.fillRect(x, 0, 1, c.height)
    }
  }
  const emPe = new CanvasTexture(c)
  emPe.colorSpace = SRGBColorSpace
  const deitada = emPe.clone()
  deitada.center.set(0.5, 0.5)
  deitada.rotation = Math.PI / 2
  deitada.needsUpdate = true
  return { emPe, deitada }
}

/** Medidas da pilha: contracapa embaixo, miolo, folha 2, folha 1 e a capa no topo. */
const Z_MIOLO = ESPESSURA_MIOLO / 2
const Z_FOLHA_2 = ESPESSURA_MIOLO + FOLGA + ESPESSURA_FOLHA / 2
const Z_FOLHA_1 = Z_FOLHA_2 + ESPESSURA_FOLHA + FOLGA
const Z_CAPA = Z_FOLHA_1 + ESPESSURA_FOLHA / 2 + FOLGA + ESPESSURA_CAPA / 2
const TOPO = Z_CAPA + ESPESSURA_CAPA / 2
/** Altura do livro deitado e o centro dele (eixo do giro ao arrastar). */
const ALTURA_DO_LIVRO = TOPO + ESPESSURA_CAPA
const CENTRO_Y = ALTURA_DO_LIVRO / 2

function Livro({ aberta, reduz }: { aberta: number; reduz: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  const [capa, contracapa, lombada] = useTexturaSrgb([
    IMAGENS_DO_LIVRO.capa,
    IMAGENS_DO_LIVRO.contracapa,
    IMAGENS_DO_LIVRO.lombada,
  ])
  const paginas = useMemo(() => criarTexturasDasPaginas(invalidate), [invalidate])
  useEffect(() => () => paginas.descartar(), [paginas])
  const miolo = useMemo(() => criarTexturaDoMiolo(), [])
  useEffect(
    () => () => {
      miolo.emPe.dispose()
      miolo.deitada.dispose()
    },
    [miolo],
  )
  const [versoDaCapa, p1, p2, p3, p4, ultimaPagina] = paginas.texturas

  // Todas as folhas (e a capa) ficam presas na quina de cima da lombada. Viradas, descem
  // em leque até a mesa: a capa por baixo, as páginas por cima dela.
  const dobradica = TOPO
  const caidaDaCapa = Math.asin(Math.min(0.9, (TOPO + ESPESSURA_CAPA) / LARGURA))
  const caidas = [caidaDaCapa, caidaDaCapa * 0.94, caidaDaCapa * 0.9]

  const folhas = [
    { frente: capa, verso: versoDaCapa, espessura: ESPESSURA_CAPA, cor: COR_COURO, z: Z_CAPA },
    { frente: p1, verso: p2, espessura: ESPESSURA_FOLHA, cor: COR_PAPEL, z: Z_FOLHA_1 },
    { frente: p3, verso: p4, espessura: ESPESSURA_FOLHA, cor: COR_PAPEL, z: Z_FOLHA_2 },
  ]

  // Fechado, o livro fica centralizado; aberto, a lombada vai para o meio.
  const grupo = useRef<Group>(null)
  const deslocamento = useRef(aberta > 0 ? 0 : -LARGURA / 2)
  useEffect(() => invalidate(), [aberta, invalidate])
  useFrame((estado, dt) => {
    const alvo = aberta > 0 ? 0 : -LARGURA / 2
    const atual = deslocamento.current
    if (grupo.current) grupo.current.position.x = atual
    if (atual === alvo) return
    deslocamento.current =
      reduz || Math.abs(alvo - atual) < 0.001
        ? alvo
        : MathUtils.damp(atual, alvo, 4, Math.min(dt, 0.05))
    if (grupo.current) grupo.current.position.x = deslocamento.current
    estado.invalidate()
  })

  return (
    <group ref={grupo} rotation-x={-Math.PI / 2} position-y={ESPESSURA_CAPA}>
      {/* Contracapa (fixa) */}
      <mesh position={[LARGURA / 2, 0, -ESPESSURA_CAPA / 2]}>
        <boxGeometry args={[LARGURA, ALTURA, ESPESSURA_CAPA]} />
        <meshStandardMaterial attach="material-0" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-1" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-2" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-3" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-4" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-5" map={contracapa} roughness={0.75} />
      </mesh>

      {/* Miolo: o bloco das páginas que não viram (dá a grossura do livro) */}
      <mesh position={[LARGURA / 2 + 0.01, 0, Z_MIOLO]}>
        <boxGeometry args={[LARGURA - 0.04, ALTURA - 0.06, ESPESSURA_MIOLO]} />
        <meshStandardMaterial attach="material-0" map={miolo.emPe} roughness={0.95} />
        <meshStandardMaterial attach="material-1" color={COR_PAPEL} roughness={0.95} />
        <meshStandardMaterial attach="material-2" map={miolo.deitada} roughness={0.95} />
        <meshStandardMaterial attach="material-3" map={miolo.deitada} roughness={0.95} />
        <meshStandardMaterial attach="material-4" map={ultimaPagina} roughness={0.85} />
        <meshStandardMaterial attach="material-5" color={COR_PAPEL} roughness={0.95} />
      </mesh>

      {/* Lombada: um bloco em pé (couro dos dois lados), da contracapa até a dobradiça */}
      <mesh position={[-ESPESSURA_CAPA / 2, 0, (TOPO - ESPESSURA_CAPA) / 2]}>
        <boxGeometry args={[ESPESSURA_CAPA, ALTURA, ALTURA_DO_LIVRO]} />
        <meshStandardMaterial attach="material-0" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-1" map={lombada} roughness={0.75} />
        <meshStandardMaterial attach="material-2" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-3" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-4" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-5" color={COR_COURO} roughness={0.9} />
      </mesh>

      {folhas.map((f, i) => (
        <Folha
          key={i}
          indice={i}
          frente={f.frente}
          verso={f.verso}
          espessura={f.espessura}
          corDaBorda={f.cor}
          alturaNaPilha={f.z}
          dobradica={dobradica}
          caida={caidas[i]}
          virada={aberta > i}
          reduz={reduz}
        />
      ))}
    </group>
  )
}

interface GiroProps {
  aberta: number
  reduz: boolean
  /** Marca que o último gesto foi um arraste, para o clique não virar a página. */
  arrastouRef: RefObject<boolean>
  children: ReactNode
}

/**
 * Arrastar gira o livro: na horizontal em torno do próprio eixo (mostra lombada e bordas),
 * na vertical tomba (mostra a contracapa). Solto, ele desliza um pouco e para. Ao virar
 * uma página, ele volta de frente. No toque, só o giro na horizontal (a vertical rola a página).
 */
function Giro({ aberta, reduz, arrastouRef, children }: GiroProps) {
  const tombo = useRef<Group>(null)
  const volta = useRef<Group>(null)
  const elemento = useThree((s) => s.gl.domElement)
  const invalidate = useThree((s) => s.invalidate)
  const estado = useRef({
    giro: 0,
    tombo: 0,
    vGiro: 0,
    vTombo: 0,
    arrastando: false,
    endireitar: false,
    x: 0,
    y: 0,
    inicioX: 0,
    inicioY: 0,
    ultimoMovimento: 0,
  })

  useEffect(() => {
    const e = estado.current
    const baixo = (ev: PointerEvent) => {
      e.arrastando = true
      e.endireitar = false
      e.x = e.inicioX = ev.clientX
      e.y = e.inicioY = ev.clientY
      e.vGiro = e.vTombo = 0
      arrastouRef.current = false
    }
    const mover = (ev: PointerEvent) => {
      if (!e.arrastando) return
      const dx = ev.clientX - e.x
      const dy = ev.pointerType === 'mouse' ? ev.clientY - e.y : 0
      e.x = ev.clientX
      e.y = ev.clientY
      if (Math.hypot(ev.clientX - e.inicioX, ev.clientY - e.inicioY) > 6) {
        if (!arrastouRef.current) elemento.setPointerCapture?.(ev.pointerId)
        arrastouRef.current = true
      }
      if (!arrastouRef.current) return
      e.ultimoMovimento = performance.now()
      e.vGiro = dx * 0.01
      e.vTombo = dy * 0.01
      e.giro += e.vGiro
      e.tombo += e.vTombo
      invalidate()
    }
    const cima = () => {
      e.arrastando = false
      // Parou antes de soltar, ou pediu menos movimento: sem deslizar.
      if (reduz || performance.now() - e.ultimoMovimento > 80) e.vGiro = e.vTombo = 0
      invalidate()
    }
    elemento.addEventListener('pointerdown', baixo)
    elemento.addEventListener('pointermove', mover)
    elemento.addEventListener('pointerup', cima)
    elemento.addEventListener('pointercancel', cima)
    return () => {
      elemento.removeEventListener('pointerdown', baixo)
      elemento.removeEventListener('pointermove', mover)
      elemento.removeEventListener('pointerup', cima)
      elemento.removeEventListener('pointercancel', cima)
    }
  }, [elemento, invalidate, arrastouRef, reduz])

  // Virou a página: o livro volta de frente (para a volta inteira mais próxima).
  useEffect(() => {
    estado.current.endireitar = true
    invalidate()
  }, [aberta, invalidate])

  useFrame((s, dt) => {
    const e = estado.current
    let mexeu = false
    if (e.endireitar && !e.arrastando) {
      const volta = Math.PI * 2
      const alvoGiro = Math.round(e.giro / volta) * volta
      const alvoTombo = Math.round(e.tombo / volta) * volta
      const passo = Math.min(dt, 0.05)
      e.giro = reduz ? alvoGiro : MathUtils.damp(e.giro, alvoGiro, 5, passo)
      e.tombo = reduz ? alvoTombo : MathUtils.damp(e.tombo, alvoTombo, 5, passo)
      e.vGiro = e.vTombo = 0
      if (Math.abs(e.giro - alvoGiro) < 0.001 && Math.abs(e.tombo - alvoTombo) < 0.001) {
        e.giro = alvoGiro
        e.tombo = alvoTombo
        e.endireitar = false
      }
      mexeu = true
    } else if (!e.arrastando && (Math.abs(e.vGiro) > 0.0005 || Math.abs(e.vTombo) > 0.0005)) {
      e.giro += e.vGiro
      e.tombo += e.vTombo
      e.vGiro *= 0.9
      e.vTombo *= 0.9
      mexeu = true
    }
    if (tombo.current) tombo.current.rotation.x = e.tombo
    if (volta.current) volta.current.rotation.y = e.giro
    if (mexeu || e.arrastando) s.invalidate()
  })

  return (
    <group ref={tombo} position-y={CENTRO_Y}>
      <group ref={volta}>
        <group position-y={-CENTRO_Y}>{children}</group>
      </group>
    </group>
  )
}

/**
 * Enquadramento: perto quando o livro está fechado, mais longe aberto (duas páginas),
 * e mais longe ainda em telas estreitas.
 */
function Enquadramento({ aberta, reduz }: { aberta: number; reduz: boolean }) {
  const fov = useThree((s) => (s.camera as PerspectiveCamera).fov)
  const largura = useThree((s) => s.size.width)
  const altura = useThree((s) => s.size.height)
  const invalidate = useThree((s) => s.invalidate)
  const distancia = useRef(0)
  const direcao = useMemo(() => new Vector3(-0.22, 1, 0.82).normalize(), [])

  const alvo = useMemo(() => {
    const aspecto = largura / Math.max(1, altura)
    const visivel = 2 * Math.tan(MathUtils.degToRad(fov / 2))
    const fechado = Math.max(6.6, (LARGURA + 2.2) / (visivel * aspecto))
    const aberto = Math.max(6.8, (2 * LARGURA + 1.2) / (visivel * aspecto))
    return aberta > 0 ? aberto : fechado
  }, [fov, largura, altura, aberta])

  useEffect(() => invalidate(), [alvo, invalidate])

  useFrame((s, dt) => {
    const atual = distancia.current
    if (atual === alvo) return
    distancia.current =
      reduz || atual === 0 || Math.abs(atual - alvo) < 0.002
        ? alvo
        : MathUtils.damp(atual, alvo, 3, Math.min(dt, 0.05))
    const camera = s.camera
    camera.position.copy(direcao).multiplyScalar(distancia.current)
    camera.position.y += CENTRO_Y
    camera.lookAt(0, CENTRO_Y, 0.1)
    camera.updateProjectionMatrix()
    s.invalidate()
  })
  return null
}

export interface CenaDoLivroProps {
  aberta: number
  reduz: boolean
  arrastouRef: RefObject<boolean>
  fallback: ReactNode
}

/** Livro 3D (React Three Fiber). Só desenha quadros quando algo muda (frameloop "demand"). */
export default function CenaDoLivro({ aberta, reduz, arrastouRef, fallback }: CenaDoLivroProps) {
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 32, near: 0.1, far: 60, position: [0, 6, 5] }}
      gl={{ alpha: true, antialias: true }}
      fallback={fallback}
      aria-hidden="true"
    >
      <Enquadramento aberta={aberta} reduz={reduz} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[2.5, 6, 3.5]} intensity={1.5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.45} />
      <directionalLight position={[0, -4, 1]} intensity={0.35} />
      <Giro aberta={aberta} reduz={reduz} arrastouRef={arrastouRef}>
        <Livro aberta={aberta} reduz={reduz} />
      </Giro>
      <ContactShadows
        position={[0, -1.6, 0]}
        scale={[LARGURA * 3.4, ALTURA * 2.2]}
        opacity={0.32}
        blur={2.8}
        far={3.4}
        color="#2a1608"
      />
    </Canvas>
  )
}
