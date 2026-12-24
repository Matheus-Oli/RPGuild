import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, OrbitControls, useTexture } from '@react-three/drei'
import { CubicBezierCurve3, SRGBColorSpace, Vector3, type Mesh, type Group, TubeGeometry } from 'three'

export const PESSOAS = [
  { s: 'AN', n: 'São Paulo', c: '#2f6db0', lat: -23.5, lng: -46.6 },
  { s: 'PE', n: 'Lisboa', c: '#b3541e', lat: 38.7, lng: -9.1 },
  { s: 'MA', n: 'Recife', c: '#2f7d4a', lat: -8, lng: -34.9 },
  { s: 'CA', n: 'Toronto', c: '#7a4bb0', lat: 43.7, lng: -79.4 },
  { s: 'JU', n: 'Luanda', c: '#b03a78', lat: -8.8, lng: 13.2 },
]
const ponto = (lat: number, lng: number, r: number) => {
  const phi = ((90 - lat) * Math.PI) / 180
  const th = ((lng + 180) * Math.PI) / 180
  return new Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th))
}
const LIGA = [[0, 1], [0, 3], [2, 1], [2, 4], [1, 4], [3, 1], [0, 2]]

function Arco({ a, b, fase }: { a: Vector3; b: Vector3; fase: number }) {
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
      <mesh geometry={tubo}><meshBasicMaterial color="#7a1212" transparent opacity={0.75} /></mesh>
      <mesh ref={luz}><sphereGeometry args={[0.02, 12, 12]} /><meshBasicMaterial color="#7a1212" /></mesh>
    </>
  )
}

function Terra() {
  const globo = useRef<Mesh>(null)
  const grupo = useRef<Group>(null)
  const mapa = useTexture('/img/inicio/rascunho/globo.webp')
  mapa.colorSpace = SRGBColorSpace
  mapa.anisotropy = 8
  const pos = useMemo(() => PESSOAS.map((p) => ponto(p.lat, p.lng, 1.005)), [])
  return (
    <group ref={grupo}>
      <mesh ref={globo}><sphereGeometry args={[1, 64, 64]} /><meshStandardMaterial map={mapa} roughness={0.95} /></mesh>
      {LIGA.map(([a, b], i) => <Arco key={i} a={pos[a]} b={pos[b]} fase={i * 0.19} />)}
      {PESSOAS.map((p, i) => (
        <Html key={p.s} position={pos[i].clone().multiplyScalar(1.05)} center occlude={[globo as never]} zIndexRange={[20, 0]}>
          <div className="gv-av" style={{ background: p.c, animationDelay: `${i * 0.7}s` }}>{p.s}<span>{p.n}</span></div>
        </Html>
      ))}
    </group>
  )
}

export default function GloboDaVoz({ parado }: { parado?: boolean }) {
  const cam = ponto(12, -36, 3.3)
  return (
    <Canvas camera={{ position: cam.toArray(), fov: 42 }} dpr={[1, 2]} style={{ overflow: 'visible' }} gl={{ alpha: true, preserveDrawingBuffer: true }}>
      <ambientLight intensity={1.7} />
      <directionalLight position={[-1.6, 3, 2.6]} intensity={2.1} />
      <Terra />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate={!parado} autoRotateSpeed={0.5}
        minPolarAngle={1} maxPolarAngle={2} minAzimuthAngle={-3.1} />
    </Canvas>
  )
}
