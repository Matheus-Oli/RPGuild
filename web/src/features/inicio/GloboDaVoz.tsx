import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, OrbitControls, useTexture } from '@react-three/drei'
import { CubicBezierCurve3, SRGBColorSpace, Vector3, TubeGeometry, type Mesh } from 'three'

/** De onde cada um da mesa de exemplo joga. */
const PESSOAS = [
  { sigla: 'AN', cidade: 'São Paulo', cor: '#2f6db0', lat: -23.5, lng: -46.6 },
  { sigla: 'PE', cidade: 'Lisboa', cor: '#b3541e', lat: 38.7, lng: -9.1 },
  { sigla: 'MA', cidade: 'Recife', cor: '#2f7d4a', lat: -8, lng: -34.9 },
  { sigla: 'CA', cidade: 'Toronto', cor: '#7a4bb0', lat: 43.7, lng: -79.4 },
  { sigla: 'JU', cidade: 'Luanda', cor: '#b03a78', lat: -8.8, lng: 13.2 },
]

/** Latitude e longitude para um ponto na esfera de raio `r`. */
function ponto(lat: number, lng: number, r: number) {
  const phi = ((90 - lat) * Math.PI) / 180
  const th = ((lng + 180) * Math.PI) / 180
  return new Vector3(
    -r * Math.sin(phi) * Math.cos(th),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(th),
  )
}

/** Quem está ligado com quem (índices de PESSOAS). */
const LIGACOES = [
  [0, 1],
  [0, 3],
  [2, 1],
  [2, 4],
  [1, 4],
  [3, 1],
  [0, 2],
]

/** O arco entre duas pessoas, com um ponto de luz que corre por ele. */
function Arco({ a, b, fase, parado }: { a: Vector3; b: Vector3; fase: number; parado?: boolean }) {
  const luz = useRef<Mesh>(null)
  const { curva, tubo } = useMemo(() => {
    const alto = 1 + a.distanceTo(b) * 0.24
    const m1 = a.clone().lerp(b, 0.25).normalize().multiplyScalar(alto)
    const m2 = a.clone().lerp(b, 0.75).normalize().multiplyScalar(alto)
    const curva = new CubicBezierCurve3(a, m1, m2, b)
    return { curva, tubo: new TubeGeometry(curva, 48, 0.006, 8) }
  }, [a, b])
  useFrame(({ clock }) => {
    luz.current?.position.copy(curva.getPoint((clock.elapsedTime * 0.35 + fase) % 1))
  })
  return (
    <>
      <mesh geometry={tubo}>
        <meshBasicMaterial color="#7a1212" transparent opacity={0.75} />
      </mesh>
      <mesh ref={luz} visible={!parado}>
        <sphereGeometry args={[0.02, 12, 12]} />
        <meshBasicMaterial color="#7a1212" />
      </mesh>
    </>
  )
}

function Terra({ parado }: { parado?: boolean }) {
  const globo = useRef<Mesh>(null)
  const mapa = useTexture('/img/inicio/telas/globo.webp', (textura) => {
    textura.colorSpace = SRGBColorSpace
    textura.anisotropy = 8
    textura.needsUpdate = true
  })
  const pos = useMemo(() => PESSOAS.map((p) => ponto(p.lat, p.lng, 1.005)), [])
  return (
    <group>
      <mesh ref={globo}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial map={mapa} roughness={0.95} />
      </mesh>
      {LIGACOES.map(([a, b], i) => (
        <Arco key={i} a={pos[a]} b={pos[b]} fase={i * 0.19} parado={parado} />
      ))}
      {PESSOAS.map((p, i) => (
        <Html
          key={p.sigla}
          position={pos[i].clone().multiplyScalar(1.05)}
          center
          occlude={[globo as never]}
          zIndexRange={[20, 0]}
        >
          <div
            className="globo-pessoa"
            style={{ background: p.cor, animationDelay: `${i * 0.7}s` }}
          >
            {p.sigla}
            <span>{p.cidade}</span>
          </div>
        </Html>
      ))}
    </group>
  )
}

const CAMERA = ponto(12, -36, 3.3).toArray()

/** O globo. Só desenha enquanto está à vista; `parado` = a pessoa pediu menos movimento. */
export default function GloboDaVoz({ parado }: { parado?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [aVista, setAVista] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver((e) => setAVista(e[e.length - 1].isIntersecting))
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return (
    <Canvas
      ref={ref}
      frameloop={aVista ? 'always' : 'never'}
      camera={{ position: CAMERA, fov: 42 }}
      dpr={[1, 2]}
      style={{ overflow: 'visible' }}
      gl={{ alpha: true }}
    >
      <ambientLight intensity={1.7} />
      <directionalLight position={[-1.6, 3, 2.6]} intensity={2.1} />
      <Terra parado={parado} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={!parado}
        autoRotateSpeed={0.5}
        minPolarAngle={1}
        maxPolarAngle={2}
        minAzimuthAngle={-3.1}
      />
    </Canvas>
  )
}
