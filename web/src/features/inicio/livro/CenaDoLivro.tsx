import { ContactShadows, useTexture } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  Bone,
  BoxGeometry,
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
const ESPESSURA_CAPA = 0.05
const ESPESSURA_FOLHA = 0.014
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
  /** Eixo do giro: o meio da pilha, para a folha virada ocupar a mesma altura à esquerda. */
  pivo: number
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
  pivo,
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
    m.position.z = alturaNaPilha - pivo
    return { malha: m, ossos: lista }
  }, [frente, verso, espessura, corDaBorda, alturaNaPilha, pivo])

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

  // A folha gira em torno do meio da pilha (o grupo) e curva pelos ossos no caminho.
  const ossosRef = useRef<Bone[]>([])
  const aplicar = (t: number) => {
    if (giro.current) giro.current.rotation.y = -Math.PI * t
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
    <group ref={giro} position-z={pivo}>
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

function Livro({ aberta, reduz }: { aberta: number; reduz: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  const [capa, contracapa, lombada] = useTexturaSrgb([
    IMAGENS_DO_LIVRO.capa,
    IMAGENS_DO_LIVRO.contracapa,
    IMAGENS_DO_LIVRO.lombada,
  ])
  const paginas = useMemo(() => criarTexturasDasPaginas(invalidate), [invalidate])
  useEffect(() => () => paginas.descartar(), [paginas])
  const [versoDaCapa, p1, p2, p3, p4, contracapaInterna] = paginas.texturas

  // Pilha da direita, de baixo para cima: folha 2, folha 1, capa (a contracapa fica embaixo de tudo).
  const z2 = FOLGA + ESPESSURA_FOLHA / 2
  const z1 = z2 + ESPESSURA_FOLHA + FOLGA
  const zCapa = z1 + ESPESSURA_FOLHA / 2 + FOLGA + ESPESSURA_CAPA / 2
  const pivo = (zCapa + ESPESSURA_CAPA / 2) / 2

  const folhas = [
    { frente: capa, verso: versoDaCapa, espessura: ESPESSURA_CAPA, cor: COR_COURO, z: zCapa },
    { frente: p1, verso: p2, espessura: ESPESSURA_FOLHA, cor: COR_PAPEL, z: z1 },
    { frente: p3, verso: p4, espessura: ESPESSURA_FOLHA, cor: COR_PAPEL, z: z2 },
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

  const totalDaPilha = zCapa + ESPESSURA_CAPA / 2 + ESPESSURA_CAPA

  return (
    <group ref={grupo} rotation-x={-Math.PI / 2} position-y={ESPESSURA_CAPA}>
      {/* Contracapa (fixa) */}
      <mesh position={[LARGURA / 2, 0, -ESPESSURA_CAPA / 2]}>
        <boxGeometry args={[LARGURA, ALTURA, ESPESSURA_CAPA]} />
        <meshStandardMaterial attach="material-0" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-1" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-2" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-3" color={COR_COURO} roughness={0.9} />
        <meshStandardMaterial attach="material-4" map={contracapaInterna} roughness={0.85} />
        <meshStandardMaterial attach="material-5" map={contracapa} roughness={0.75} />
      </mesh>

      {/* Lombada, do lado de fora da dobra */}
      <mesh position={[-0.002, 0, totalDaPilha / 2 - ESPESSURA_CAPA]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[totalDaPilha, ALTURA]} />
        <meshStandardMaterial map={lombada} roughness={0.75} />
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
          pivo={pivo}
          virada={aberta > i}
          reduz={reduz}
        />
      ))}
    </group>
  )
}

/** Afasta a câmera em telas estreitas para o livro aberto (duas páginas) caber. */
function Enquadramento() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const largura = useThree((s) => s.size.width)
  const altura = useThree((s) => s.size.height)
  useLayoutEffect(() => {
    const aspecto = largura / Math.max(1, altura)
    const visivel = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2))
    const distancia = Math.max(7.6, (2 * LARGURA + 1.8) / (visivel * aspecto))
    const direcao = new Vector3(-0.12, 1, 0.78).normalize()
    camera.position.copy(direcao.multiplyScalar(distancia))
    camera.lookAt(0, 0, 0.15)
    camera.updateProjectionMatrix()
  }, [camera, largura, altura])
  return null
}

export interface CenaDoLivroProps {
  aberta: number
  reduz: boolean
  fallback: React.ReactNode
}

/** Livro 3D (React Three Fiber). Só desenha quadros quando algo muda (frameloop "demand"). */
export default function CenaDoLivro({ aberta, reduz, fallback }: CenaDoLivroProps) {
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 32, near: 0.1, far: 50, position: [0, 6, 5] }}
      gl={{ alpha: true, antialias: true }}
      fallback={fallback}
      aria-hidden="true"
    >
      <Enquadramento />
      <ambientLight intensity={1.15} />
      <directionalLight position={[2.5, 6, 3.5]} intensity={1.5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.35} />
      <Livro aberta={aberta} reduz={reduz} />
      <ContactShadows
        position={[0, -0.001, 0]}
        scale={[LARGURA * 2.6, ALTURA * 1.4]}
        opacity={0.45}
        blur={2.4}
        far={1.2}
        color="#2a1608"
      />
    </Canvas>
  )
}
