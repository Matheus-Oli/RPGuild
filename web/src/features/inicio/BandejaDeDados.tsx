import { useEffect, useRef } from 'react'
import { reduzMovimento } from '@/lib/movimento'

type Vec3 = [number, number, number]
type Quat = [number, number, number, number]

interface Face {
  v: [number, number, number]
  n: Vec3
  num: number
}

interface Dado {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  q: Quat
  w: Vec3
  res: number
  fase: 'parado' | 'rolando' | 'assentando' | 'fim'
  t1: number
  qIni: Quat | null
  qFim: Quat | null
  ox: number
  bateu: boolean
}

// Icosaedro (d20): vértices, faces e a numeração com faces opostas somando 21.
const PHI = (1 + Math.sqrt(5)) / 2
const V: Vec3[] = (
  [
    [-1, PHI, 0],
    [1, PHI, 0],
    [-1, -PHI, 0],
    [1, -PHI, 0],
    [0, -1, PHI],
    [0, 1, PHI],
    [0, -1, -PHI],
    [0, 1, -PHI],
    [PHI, 0, -1],
    [PHI, 0, 1],
    [-PHI, 0, -1],
    [-PHI, 0, 1],
  ] as Vec3[]
).map((v) => {
  const l = Math.hypot(v[0], v[1], v[2])
  return [v[0] / l, v[1] / l, v[2] / l]
})

const F: Face[] = (() => {
  const faces: Face[] = []
  const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const aresta = dist(V[0], V[1])
  const igual = (a: number, b: number) => Math.abs(dist(V[a], V[b]) - aresta) < 1e-3
  for (let a = 0; a < 12; a++)
    for (let b = a + 1; b < 12; b++)
      for (let c = b + 1; c < 12; c++) {
        if (igual(a, b) && igual(a, c) && igual(b, c)) {
          const cx = (V[a][0] + V[b][0] + V[c][0]) / 3
          const cy = (V[a][1] + V[b][1] + V[c][1]) / 3
          const cz = (V[a][2] + V[b][2] + V[c][2]) / 3
          const l = Math.hypot(cx, cy, cz)
          faces.push({ v: [a, b, c], n: [cx / l, cy / l, cz / l], num: 0 })
        }
      }
  let prox = 1
  faces.forEach((f) => {
    if (f.num) return
    const op = faces.find(
      (g) =>
        !g.num &&
        g !== f &&
        Math.abs(g.n[0] + f.n[0]) + Math.abs(g.n[1] + f.n[1]) + Math.abs(g.n[2] + f.n[2]) < 1e-3,
    )
    f.num = prox
    if (op) op.num = 21 - prox
    prox++
  })
  return faces
})()

const qMul = (a: Quat, b: Quat): Quat => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
]
const qNorm = (q: Quat): Quat => {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]
}
const qRot = (q: Quat, v: Vec3): Vec3 => {
  const r = qMul(qMul(q, [0, v[0], v[1], v[2]]), [q[0], -q[1], -q[2], -q[3]])
  return [r[1], r[2], r[3]]
}
const qDe = (a: Vec3, b: Vec3): Quat => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  if (d > 0.99999) return [1, 0, 0, 0]
  if (d < -0.99999) return [0, 1, 0, 0]
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  return qNorm([1 + d, c[0], c[1], c[2]])
}
const slerp = (a: Quat, b: Quat, t: number): Quat => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
  let bb = b
  if (d < 0) {
    bb = b.map((x) => -x) as Quat
    d = -d
  }
  if (d > 0.9995) return qNorm(a.map((x, i) => x + (bb[i] - x) * t) as Quat)
  const th = Math.acos(d)
  const s = Math.sin(th)
  return a.map((x, i) => (x * Math.sin((1 - t) * th) + bb[i] * Math.sin(t * th)) / s) as Quat
}
const faceDe = (num: number) => F.find((f) => f.num === num) ?? F[0]
const alinhar = (q: Quat, num: number) => qNorm(qMul(qDe(qRot(q, faceDe(num).n), [0, 0, 1]), q))

const novoDado = (num: number, k: number): Dado => ({
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  q: alinhar(qNorm([0.92, 0.2 + k * 0.3, 0.25 - k * 0.4, 0.1]), num),
  w: [0, 0, 0],
  res: num,
  fase: 'parado',
  t1: 0,
  qIni: null,
  qFim: null,
  ox: k === 0 ? -1 : 1,
  bateu: false,
})

const SONS = ['/audio/efeitos/dado-queda-1.mp3', '/audio/efeitos/dado-queda-2.mp3']

/** Bandeja hexagonal com 2d20 que rolam com física simples ao clicar (Rolagens, na Início). */
export function BandejaDeDados() {
  const areaRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const area = areaRef.current
    const cv = canvasRef.current
    const ctx = cv?.getContext('2d')
    if (!area || !cv || !ctx) return
    const reduz = reduzMovimento()
    const d = {
      W: 0,
      H: 0,
      dpr: 1,
      fase: 'parado' as Dado['fase'],
      raf: 0,
      t0: 0,
      dados: [novoDado(20, 0), novoDado(20, 1)],
    }

    const hex = (): [number, number][] => {
      const cx = d.W / 2
      const cy = d.H / 2
      const a = d.W * 0.405
      const b = d.H * 0.405
      return [
        [cx + a, cy],
        [cx + a / 2, cy + b],
        [cx - a / 2, cy + b],
        [cx - a, cy],
        [cx - a / 2, cy - b],
        [cx + a / 2, cy - b],
      ]
    }
    const raio = () => d.W * 0.085

    const desenharDado = (o: Dado) => {
      const r = raio()
      const alt = o.z
      ctx.save()
      ctx.globalAlpha = Math.max(0.12, 0.42 - alt / (r * 6))
      ctx.fillStyle = '#120404'
      ctx.beginPath()
      ctx.ellipse(
        o.x + r * 0.18 + alt * 0.25,
        o.y + r * 0.32 + alt * 0.4,
        r * (0.95 - Math.min(0.4, alt / (r * 8))),
        r * (0.62 - Math.min(0.25, alt / (r * 12))),
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()
      ctx.restore()
      const esc = r * (1 + alt / (r * 7))
      const P = V.map((v) => {
        const p = qRot(o.q, v)
        const k = 1 / (1 - p[2] * 0.18)
        return [o.x + p[0] * esc * k, o.y - alt * 0.15 - p[1] * esc * k]
      })
      const luz: Vec3 = [-0.45, 0.55, 0.7]
      const ll = Math.hypot(luz[0], luz[1], luz[2])
      F.map((f) => ({ f, n: qRot(o.q, f.n) }))
        .filter((e) => e.n[2] > 0)
        .sort((a, b) => a.n[2] - b.n[2])
        .forEach((e) => {
          const [a, b, c] = e.f.v
          const br =
            0.42 + 0.58 * Math.max(0, (e.n[0] * luz[0] + e.n[1] * luz[1] + e.n[2] * luz[2]) / ll)
          ctx.beginPath()
          ctx.moveTo(P[a][0], P[a][1])
          ctx.lineTo(P[b][0], P[b][1])
          ctx.lineTo(P[c][0], P[c][1])
          ctx.closePath()
          ctx.fillStyle = `rgb(${Math.round(214 * br)},${Math.round(160 * br)},${Math.round(70 * br)})`
          ctx.fill()
          ctx.lineWidth = Math.max(1, r * 0.035)
          ctx.strokeStyle = 'rgba(70,40,12,.85)'
          ctx.lineJoin = 'round'
          ctx.stroke()
          if (e.n[2] > 0.3) {
            const mx = (P[a][0] + P[b][0] + P[c][0]) / 3
            const my = (P[a][1] + P[b][1] + P[c][1]) / 3
            ctx.save()
            ctx.globalAlpha = Math.min(1, (e.n[2] - 0.3) * 2.2)
            ctx.fillStyle = '#3a1d06'
            ctx.font = `700 ${(esc * 0.42 * (0.55 + 0.45 * e.n[2])).toFixed(1)}px "EB Garamond", Georgia, serif`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(String(e.f.num), mx, my + esc * 0.03)
            ctx.restore()
          }
        })
    }

    const desenhar = () => {
      const { W, H } = d
      if (!W) return
      ctx.setTransform(d.dpr, 0, 0, d.dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      d.dados
        .slice()
        .sort((a, b) => a.z - b.z || a.y - b.y)
        .forEach(desenharDado)
      let txt = 'CLIQUE PARA ROLAR 2D20'
      let cor = 'rgba(18,18,18,.72)'
      let fg = '#e7dcd0'
      if (d.fase === 'fim') {
        const [a, b] = d.dados.map((o) => o.res)
        txt = `${a} + ${b} = ${a + b} · ROLAR DE NOVO`
        if (a === 20 || b === 20) {
          cor = 'rgba(201,150,58,.95)'
          fg = '#121212'
          txt = `${a} + ${b} = ${a + b} · TEM 20!`
        } else if (a === 1 && b === 1) {
          cor = 'rgba(122,18,18,.95)'
          txt = '1 + 1 = 2 · FALHA CRÍTICA'
        }
      } else if (d.fase !== 'parado') txt = ''
      if (txt) {
        const fs = Math.max(10, W * 0.026)
        ctx.font = `700 ${fs.toFixed(1)}px "Cinzel Decorative", Cinzel, serif`
        const tw = ctx.measureText(txt).width + fs * 2.2
        const th = fs * 2.3
        const tx = W / 2 - tw / 2
        const ty = H * 0.86 - th / 2
        ctx.fillStyle = cor
        ctx.beginPath()
        if (ctx.roundRect) ctx.roundRect(tx, ty, tw, th, th / 2)
        else ctx.rect(tx, ty, tw, th)
        ctx.fill()
        ctx.fillStyle = fg
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(txt, W / 2, ty + th / 2 + fs * 0.05)
      }
    }

    const medir = () => {
      const r = cv.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (!r.width) return
      const nW = r.width
      const nH = r.height
      d.dados.forEach((o) => {
        if (d.W) {
          o.x = (o.x / d.W) * nW
          o.y = (o.y / d.H) * nH
        } else {
          o.x = nW / 2 + o.ox * nW * 0.13
          o.y = nH / 2 - nH * 0.04
        }
      })
      d.W = nW
      d.H = nH
      d.dpr = dpr
      cv.width = Math.round(nW * dpr)
      cv.height = Math.round(nH * dpr)
      desenhar()
    }

    const sons = SONS.map((u) => {
      const el = new Audio(u)
      el.preload = 'auto'
      return el
    })
    const tocarQueda = (k: number) => {
      const el = sons[k]
      if (!el) return
      try {
        el.muted = false
        el.currentTime = 0
        el.volume = 0.9
        void el.play().catch(() => {})
      } catch {
        // sem som
      }
    }

    const chacoalhar = (o: Dado, f: number) => {
      o.w = [
        o.w[0] * -0.6 + (Math.random() - 0.5) * f,
        o.w[1] * -0.6 + (Math.random() - 0.5) * f,
        o.w[2] + (Math.random() - 0.5) * f * 0.6,
      ]
    }
    const paredes = (o: Dado) => {
      const pts = hex()
      const r = raio() * 0.92
      for (let i = 0; i < 6; i++) {
        const A = pts[i]
        const B = pts[(i + 1) % 6]
        const ex = B[0] - A[0]
        const ey = B[1] - A[1]
        const el = Math.hypot(ex, ey)
        let nx = ey / el
        let ny = -ex / el
        if (nx * (d.W / 2 - A[0]) + ny * (d.H / 2 - A[1]) < 0) {
          nx = -nx
          ny = -ny
        }
        const dd = (o.x - A[0]) * nx + (o.y - A[1]) * ny
        if (dd < r) {
          o.x += (r - dd) * nx
          o.y += (r - dd) * ny
          const vn = o.vx * nx + o.vy * ny
          if (vn < 0) {
            o.vx -= 1.7 * vn * nx
            o.vy -= 1.7 * vn * ny
            o.vx *= 0.86
            o.vy *= 0.86
            chacoalhar(o, 6)
          }
        }
      }
    }
    const entreDados = () => {
      const [a, b] = d.dados
      const r = raio() * 1.75
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dl = Math.hypot(dx, dy) || 0.001
      if (dl < r && Math.abs(a.z - b.z) < raio() * 1.2) {
        const nx = dx / dl
        const ny = dy / dl
        const sobra = (r - dl) / 2
        a.x -= nx * sobra
        a.y -= ny * sobra
        b.x += nx * sobra
        b.y += ny * sobra
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
        if (rv < 0) {
          const j = -rv * 0.9
          a.vx -= j * nx
          a.vy -= j * ny
          b.vx += j * nx
          b.vy += j * ny
          chacoalhar(a, 5)
          chacoalhar(b, 5)
        }
      }
    }

    let ultimo = 0
    const passo = (t: number) => {
      const dt = Math.min(0.033, (t - (ultimo || t)) / 1000) || 0.016
      ultimo = t
      const r = raio()
      d.dados.forEach((o, indice) => {
        if (o.fase === 'rolando') {
          o.vz -= r * 38 * dt
          o.z += o.vz * dt
          if (o.z <= 0) {
            if (!o.bateu) {
              o.bateu = true
              tocarQueda(indice)
            }
            o.z = 0
            if (Math.abs(o.vz) > r * 2.2) {
              o.vz = -o.vz * 0.42
              o.w = o.w.map((x) => x + (Math.random() - 0.5) * 5) as Vec3
            } else o.vz = 0
            o.vx *= 0.9
            o.vy *= 0.9
          }
          o.x += o.vx * dt
          o.y += o.vy * dt
          const atrito = o.z > 0 ? 0.995 : Math.pow(0.18, dt)
          o.vx *= atrito
          o.vy *= atrito
          paredes(o)
          if (o.z === 0) {
            const alvo: Vec3 = [o.vy / r, o.vx / r, 0]
            o.w = o.w.map((x, i) => x + (alvo[i] - x) * Math.min(1, dt * 9)) as Vec3
          } else o.w = o.w.map((x) => x * Math.pow(0.85, dt)) as Vec3
          const wl = Math.hypot(o.w[0], o.w[1], o.w[2])
          if (wl > 1e-4) {
            const ang = wl * dt
            const s = Math.sin(ang / 2)
            o.q = qNorm(
              qMul(
                [Math.cos(ang / 2), (o.w[0] / wl) * s, (o.w[1] / wl) * s, (o.w[2] / wl) * s],
                o.q,
              ),
            )
          }
          if (o.z === 0 && o.vz === 0 && Math.hypot(o.vx, o.vy) < r * 1.6 && t - d.t0 > 900) {
            o.fase = 'assentando'
            o.t1 = t
            o.qIni = o.q
            let topo = F[0]
            let mz = -2
            F.forEach((f) => {
              const z = qRot(o.q, f.n)[2]
              if (z > mz) {
                mz = z
                topo = f
              }
            })
            o.res = topo.num
            o.qFim = alinhar(o.q, o.res)
          }
        } else if (o.fase === 'assentando' && o.qIni && o.qFim) {
          const k = Math.min(1, (t - o.t1) / 260)
          const e = 1 - Math.pow(1 - k, 3)
          o.x += o.vx * dt
          o.y += o.vy * dt
          o.vx *= Math.pow(0.02, dt)
          o.vy *= Math.pow(0.02, dt)
          paredes(o)
          o.q = slerp(o.qIni, o.qFim, e)
          if (k >= 1) o.fase = 'fim'
        }
      })
      entreDados()
      d.dados.forEach(paredes)
      if (d.dados.every((o) => o.fase === 'fim')) d.fase = 'fim'
      desenhar()
      if (d.fase === 'rolando') d.raf = requestAnimationFrame(passo)
      else d.raf = 0
    }

    const rolar = () => {
      if (d.fase === 'rolando') return
      // destrava o áudio dentro do clique (Safari)
      sons.forEach((el) => {
        try {
          el.pause()
          el.muted = true
          void el
            .play()
            .then(() => {
              if (el.muted) el.pause()
            })
            .catch(() => {})
        } catch {
          // sem som
        }
      })
      d.dados.forEach((o) => {
        o.res = 1 + Math.floor(Math.random() * 20)
      })
      if (reduz) {
        d.dados.forEach((o) => {
          o.q = alinhar(o.q, o.res)
          o.fase = 'fim'
        })
        d.fase = 'fim'
        desenhar()
        return
      }
      const pts = hex()
      const lado = Math.floor(Math.random() * 6)
      const A = pts[lado]
      const B = pts[(lado + 1) % 6]
      const r = raio()
      const tx = d.W / 2 + (Math.random() - 0.5) * d.W * 0.25
      const ty = d.H / 2 + (Math.random() - 0.5) * d.H * 0.25
      d.dados.forEach((o, k) => {
        const u = k === 0 ? 0.3 + Math.random() * 0.12 : 0.58 + Math.random() * 0.12
        o.x = A[0] + (B[0] - A[0]) * u
        o.y = A[1] + (B[1] - A[1]) * u
        const dx = tx - o.x + (k ? 1 : -1) * r * 0.8
        const dy = ty - o.y
        const dl = Math.hypot(dx, dy) || 1
        const vel = r * (13 + Math.random() * 7)
        o.vx = (dx / dl) * vel
        o.vy = (dy / dl) * vel
        o.x += (dx / dl) * r * 1.1
        o.y += (dy / dl) * r * 1.1
        o.z = r * (2.2 + Math.random())
        o.vz = r * (3 + Math.random() * 2)
        o.w = [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 14]
        o.fase = 'rolando'
        o.bateu = false
      })
      d.fase = 'rolando'
      d.t0 = performance.now()
      ultimo = 0
      if (!d.raf) d.raf = requestAnimationFrame(passo)
    }

    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        rolar()
      }
    }
    area.addEventListener('click', rolar)
    area.addEventListener('keydown', tecla)
    const ro = new ResizeObserver(medir)
    ro.observe(cv)
    void document.fonts?.ready.then(desenhar)
    medir()

    return () => {
      cancelAnimationFrame(d.raf)
      ro.disconnect()
      area.removeEventListener('click', rolar)
      area.removeEventListener('keydown', tecla)
      sons.forEach((el) => el.pause())
    }
  }, [])

  return (
    <div
      ref={areaRef}
      className="vis-in rol-area flex justify-center"
      role="button"
      tabIndex={0}
      aria-label="Rolar 2d20"
    >
      <div className="relative w-full max-w-[340px] md:max-w-[500px]">
        <img
          src="/img/inicio/bandeja-de-dados.webp"
          alt="Bandeja de dados hexagonal com forro vermelho"
          loading="lazy"
          className="block h-auto w-full"
        />
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
      </div>
    </div>
  )
}
