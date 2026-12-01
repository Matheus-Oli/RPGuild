import { useEffect, useRef } from 'react'
import { reduzMovimento } from '@/lib/movimento'

interface Ponto {
  s: [number, number]
  d: [number, number]
  x3: number
  y3: number
  z: number
}

const NX = 16
const NY = 21
const LINHAS_DO_DIARIO = [
  'A porta da cripta só abre com',
  'a chave de ferro do Aldric.',
  'O guardião fala élfico antigo:',
  '"Quem dorme, não esquece."',
  'Muirenn: 3 poções de cura.',
  'NÃO confiar no barqueiro!',
  'Próxima: descer ao 2º nível.',
  'XP 450 · 120 po · 1 anel',
]

/**
 * Documentos, na Início: o mapa da cripta e o diário de Rowan.
 * Segurar e arrastar o diário amassa a folha (malha deformada num canvas); ao soltar, ela volta.
 * Enquanto está solta, a folha é desenhada num canvas fixo por cima da página.
 */
export function DiarioAmassavel() {
  const areaRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const area = areaRef.current
    const cv = canvasRef.current
    const ctxLocal = cv?.getContext('2d')
    if (!area || !cv || !ctxLocal) return
    let ctx: CanvasRenderingContext2D = ctxLocal
    const ov = document.createElement('canvas')
    ov.setAttribute('aria-hidden', 'true')
    ov.style.cssText =
      'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;display:none'
    document.body.appendChild(ov)
    const ctxOv = ov.getContext('2d')
    if (!ctxOv) {
      ov.remove()
      return
    }
    const reduz = reduzMovimento()
    const p = {
      W: 0,
      H: 0,
      dpr: 1,
      c: 0,
      alvo: 0,
      ox: 0,
      oy: 0,
      gx: 0.5,
      gy: 0.45,
      arr: null as null | { x: number; y: number },
      raf: 0,
      tex: null as HTMLCanvasElement | null,
      tw: 0,
      th: 0,
      ult: 0,
    }
    const somPapel = new Audio('/audio/efeitos/papel-amassando.mp3')
    somPapel.preload = 'auto'
    const amassarSom = () => {
      try {
        somPapel.currentTime = 0
        somPapel.volume = 0.85
        void somPapel.play().catch(() => {})
      } catch {
        // sem som
      }
    }

    const rnd = (() => {
      let s = 7
      return () => {
        s = (s * 16807) % 2147483647
        return (s - 1) / 2147483646
      }
    })()
    const dobras: { dx: number; dy: number; k: number; f: number; amp: number }[] = []
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI
      dobras.push({
        dx: Math.cos(a),
        dy: Math.sin(a),
        k: 3 + rnd() * 4,
        f: rnd() * 6.28,
        amp: 0.35 + rnd() * 0.45,
      })
    }
    const dobra = (u: number, v: number) => {
      let z = 0
      dobras.forEach((d) => {
        z += d.amp * (Math.abs(Math.sin((u * d.dx + v * d.dy) * d.k + d.f)) - 0.63)
      })
      return z
    }
    const geo = () => {
      const pw = Math.min(p.W * 0.6, p.H * 0.62)
      const ph = pw * 1.3
      return { pw, ph, x0: p.W * 0.33, y0: (p.H - ph) / 2 + p.H * 0.02, rot: 0.045 }
    }

    const fazerTextura = () => {
      const g = geo()
      const s = 2
      const t = document.createElement('canvas')
      t.width = Math.round(g.pw * s)
      t.height = Math.round(g.ph * s)
      const c = t.getContext('2d')
      if (!c) return
      c.scale(s, s)
      const w = g.pw
      const h = g.ph
      const gr = c.createLinearGradient(0, 0, w, h)
      gr.addColorStop(0, '#f3ead8')
      gr.addColorStop(1, '#e4d6b8')
      c.fillStyle = gr
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 220; i++) {
        c.fillStyle = `rgba(120,90,40,${(0.03 + rnd() * 0.05).toFixed(3)})`
        c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2)
      }
      c.strokeStyle = 'rgba(28,58,105,.18)'
      c.lineWidth = 1
      const lh = h * 0.068
      const topo = h * 0.2
      for (let y = topo; y < h - h * 0.06; y += lh) {
        c.beginPath()
        c.moveTo(w * 0.06, y)
        c.lineTo(w * 0.94, y)
        c.stroke()
      }
      c.strokeStyle = 'rgba(122,18,18,.35)'
      c.beginPath()
      c.moveTo(w * 0.14, h * 0.04)
      c.lineTo(w * 0.14, h * 0.97)
      c.stroke()
      c.fillStyle = '#7a1212'
      c.font = `700 ${(w * 0.062).toFixed(1)}px "Cinzel Decorative", Cinzel, serif`
      c.textBaseline = 'alphabetic'
      c.fillText('Diário de Rowan', w * 0.18, h * 0.1)
      c.fillStyle = 'rgba(18,18,18,.6)'
      c.font = `italic 500 ${(w * 0.04).toFixed(1)}px "EB Garamond", Georgia, serif`
      c.fillText('Sessão 12 · A cripta', w * 0.18, h * 0.15)
      c.fillStyle = '#2a1a0c'
      c.font = `500 ${(w * 0.047).toFixed(1)}px "EB Garamond", Georgia, serif`
      LINHAS_DO_DIARIO.forEach((l, i) => c.fillText(l, w * 0.18, topo + lh * (i + 1) - lh * 0.22))
      c.strokeStyle = 'rgba(122,18,18,.75)'
      c.lineWidth = 1.6
      c.beginPath()
      c.ellipse(w * 0.6, topo + lh * 6 - lh * 0.42, w * 0.3, lh * 0.5, -0.04, 0, Math.PI * 2)
      c.stroke()
      c.save()
      c.translate(w * 0.82, h * 0.9)
      c.rotate(0.3)
      c.strokeStyle = 'rgba(42,26,12,.7)'
      c.lineWidth = 1.3
      c.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2
        const x = Math.cos(a) * w * 0.05
        const y = Math.sin(a) * w * 0.05
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.closePath()
      c.stroke()
      c.font = `700 ${(w * 0.04).toFixed(1)}px "EB Garamond", serif`
      c.fillStyle = 'rgba(42,26,12,.8)'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('20', 0, 1)
      c.restore()
      p.tex = t
      p.tw = w
      p.th = h
    }

    const tri = (
      s0: [number, number],
      s1: [number, number],
      s2: [number, number],
      d0: [number, number],
      d1: [number, number],
      d2: [number, number],
      sombra: string,
    ) => {
      const tex = p.tex
      if (!tex) return
      const cx = (d0[0] + d1[0] + d2[0]) / 3
      const cy = (d0[1] + d1[1] + d2[1]) / 3
      const ex = (q: [number, number]): [number, number] => {
        const dx = q[0] - cx
        const dy = q[1] - cy
        const l = Math.hypot(dx, dy) || 1
        return [q[0] + (dx / l) * 0.7, q[1] + (dy / l) * 0.7]
      }
      const e0 = ex(d0)
      const e1 = ex(d1)
      const e2 = ex(d2)
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(e0[0], e0[1])
      ctx.lineTo(e1[0], e1[1])
      ctx.lineTo(e2[0], e2[1])
      ctx.closePath()
      ctx.clip()
      const [x0, y0] = s0
      const [x1, y1] = s1
      const [x2, y2] = s2
      const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1)
      if (Math.abs(den) > 1e-6) {
        const a = (d0[0] * (y1 - y2) + d1[0] * (y2 - y0) + d2[0] * (y0 - y1)) / den
        const c2 = (d0[0] * (x2 - x1) + d1[0] * (x0 - x2) + d2[0] * (x1 - x0)) / den
        const e =
          (d0[0] * (x1 * y2 - x2 * y1) +
            d1[0] * (x2 * y0 - x0 * y2) +
            d2[0] * (x0 * y1 - x1 * y0)) /
          den
        const b = (d0[1] * (y1 - y2) + d1[1] * (y2 - y0) + d2[1] * (y0 - y1)) / den
        const dd = (d0[1] * (x2 - x1) + d1[1] * (x0 - x2) + d2[1] * (x1 - x0)) / den
        const f =
          (d0[1] * (x1 * y2 - x2 * y1) +
            d1[1] * (x2 * y0 - x0 * y2) +
            d2[1] * (x0 * y1 - x1 * y0)) /
          den
        ctx.transform(a, b, c2, dd, e, f)
        ctx.drawImage(tex, 0, 0, p.tw, p.th)
      }
      ctx.restore()
      if (sombra) {
        ctx.beginPath()
        ctx.moveTo(e0[0], e0[1])
        ctx.lineTo(e1[0], e1[1])
        ctx.lineTo(e2[0], e2[1])
        ctx.closePath()
        ctx.fillStyle = sombra
        ctx.fill()
      }
    }

    const desenhar = () => {
      const tex = p.tex
      if (!p.W || !tex) return
      const solto = p.c > 0.002 || !!p.arr || Math.abs(p.ox) + Math.abs(p.oy) > 0.5
      if (solto) {
        const vw = window.innerWidth
        const vh = window.innerHeight
        if (ov.style.display !== 'block') {
          ov.style.display = 'block'
          ctxLocal.setTransform(1, 0, 0, 1, 0, 0)
          ctxLocal.clearRect(0, 0, cv.width, cv.height)
        }
        if (ov.width !== Math.round(vw * p.dpr) || ov.height !== Math.round(vh * p.dpr)) {
          ov.width = Math.round(vw * p.dpr)
          ov.height = Math.round(vh * p.dpr)
        }
        const rr = cv.getBoundingClientRect()
        ctx = ctxOv
        ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0)
        ctx.clearRect(0, 0, vw, vh)
        ctx.translate(rr.left, rr.top)
      } else {
        if (ov.style.display !== 'none') {
          ctxOv.setTransform(1, 0, 0, 1, 0, 0)
          ctxOv.clearRect(0, 0, ov.width, ov.height)
          ov.style.display = 'none'
        }
        ctx = ctxLocal
        ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0)
        ctx.clearRect(0, 0, p.W, p.H)
      }
      const g = geo()
      const c = p.c
      const cr = Math.cos(g.rot)
      const sr = Math.sin(g.rot)
      const e = c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2
      const gpx = g.pw * p.gx
      const gpy = g.ph * p.gy
      const maxR = Math.max(
        Math.hypot(gpx, gpy),
        Math.hypot(g.pw - gpx, gpy),
        Math.hypot(gpx, g.ph - gpy),
        Math.hypot(g.pw - gpx, g.ph - gpy),
      )
      const R = Math.sqrt(g.pw * g.ph) * 0.2
      const lx0 = gpx - g.pw / 2
      const ly0 = gpy - g.ph / 2
      const cxs = g.x0 + g.pw / 2 + lx0 * cr - ly0 * sr + p.ox
      const cys = g.y0 + g.ph / 2 + lx0 * sr + ly0 * cr + p.oy
      const pts: Ponto[] = []
      for (let j = 0; j <= NY; j++)
        for (let i = 0; i <= NX; i++) {
          const u = i / NX
          const v = j / NY
          const dx = u * g.pw - gpx
          const dy = v * g.ph - gpy
          const r = Math.hypot(dx, dy) / maxR
          const th = Math.atan2(dy, dx)
          const n = dobra(u, v)
          const phi = Math.min(Math.PI * 0.96, r * Math.PI * (0.95 + 0.08 * n))
          const n2 = dobra(u * 2.6 + 0.31, v * 2.6 + 0.73)
          const rad = R * (1 + 0.3 * n2)
          const bx = Math.sin(phi) * Math.cos(th) * rad
          const by = Math.sin(phi) * Math.sin(th) * rad
          const bz = Math.cos(phi) * rad
          const ruga = 4 * e * (1 - e) * g.pw * 0.035 * n
          const x = dx * (1 - e) + bx * e
          const y = dy * (1 - e) + by * e
          const z = bz * e + ruga
          const X0 = cxs + x * cr - y * sr
          const Y0 = cys + x * sr + y * cr
          const persp = 1 / (1 - z / 1100)
          pts.push({
            s: [u * p.tw, v * p.th],
            d: [(X0 - p.W / 2) * persp + p.W / 2, (Y0 - p.H / 2) * persp + p.H / 2],
            x3: x,
            y3: y,
            z,
          })
        }
      const at = (i: number, j: number) => pts[j * (NX + 1) + i]
      if (c < 0.002) {
        const q0 = at(0, 0).d
        const q1 = at(NX, 0).d
        const q2 = at(0, NY).d
        ctx.save()
        ctx.shadowColor = 'rgba(18,18,18,.28)'
        ctx.shadowBlur = 18
        ctx.shadowOffsetY = 10
        ctx.beginPath()
        ctx.moveTo(q0[0], q0[1])
        ctx.lineTo(q1[0], q1[1])
        ctx.lineTo(q1[0] + q2[0] - q0[0], q1[1] + q2[1] - q0[1])
        ctx.lineTo(q2[0], q2[1])
        ctx.closePath()
        ctx.fillStyle = '#e8dcc2'
        ctx.fill()
        ctx.restore()
        ctx.save()
        ctx.transform(
          (q1[0] - q0[0]) / p.tw,
          (q1[1] - q0[1]) / p.tw,
          (q2[0] - q0[0]) / p.th,
          (q2[1] - q0[1]) / p.th,
          q0[0],
          q0[1],
        )
        ctx.drawImage(tex, 0, 0, p.tw, p.th)
        ctx.restore()
        return
      }
      const sR = R * (0.4 + 0.6 * e) + (1 - e) * g.pw * 0.45
      ctx.save()
      ctx.globalAlpha = 0.32 + 0.1 * e
      ctx.filter = `blur(${(10 + 6 * e).toFixed(0)}px)`
      ctx.fillStyle = '#120a04'
      ctx.beginPath()
      ctx.ellipse(
        cxs + 6,
        cys + R * 0.9 * e + (1 - e) * g.ph * 0.08 + 14,
        sR * 1.05,
        sR * (0.55 + 0.45 * (1 - e)),
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()
      ctx.restore()
      const L = [-0.38, -0.55, 0.74]
      const tris: { t: [Ponto, Ponto, Ponto]; z: number }[] = []
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const a = at(i, j)
          const b = at(i + 1, j)
          const cc = at(i, j + 1)
          const d = at(i + 1, j + 1)
          tris.push({ t: [a, b, d], z: (a.z + b.z + d.z) / 3 })
          tris.push({ t: [a, d, cc], z: (a.z + d.z + cc.z) / 3 })
        }
      tris
        .sort((m, n2) => m.z - n2.z)
        .forEach(({ t, z: tz }) => {
          const [a, b, d] = t
          const areaTri =
            (b.d[0] - a.d[0]) * (d.d[1] - a.d[1]) - (b.d[1] - a.d[1]) * (d.d[0] - a.d[0])
          const ux = b.x3 - a.x3
          const uy = b.y3 - a.y3
          const uz = b.z - a.z
          const vx = d.x3 - a.x3
          const vy = d.y3 - a.y3
          const vz = d.z - a.z
          let nx = uy * vz - uz * vy
          let ny = uz * vx - ux * vz
          let nz = ux * vy - uy * vx
          const nl = Math.hypot(nx, ny, nz) || 1
          nx /= nl
          ny /= nl
          nz /= nl
          const frente = areaTri > 0
          if (nz < 0) {
            nx = -nx
            ny = -ny
            nz = -nz
          }
          const luz = nx * L[0] + ny * L[1] + nz * L[2]
          const oclusao = Math.max(0, (R * 0.6 - tz) / (R * 1.6)) * e
          const k = (luz - 0.74 - oclusao * 0.6) * Math.min(1, 0.35 + e * 0.9)
          const sombra =
            k < 0
              ? `rgba(46,28,8,${Math.min(0.62, -k * 1.25).toFixed(3)})`
              : `rgba(255,250,236,${Math.min(0.4, k * 1.3).toFixed(3)})`
          if (frente) tri(a.s, b.s, d.s, a.d, b.d, d.d, sombra)
          else {
            const cx = (a.d[0] + b.d[0] + d.d[0]) / 3
            const cy = (a.d[1] + b.d[1] + d.d[1]) / 3
            ctx.beginPath()
            ;[a.d, b.d, d.d].forEach((q, m) => {
              const qx = q[0] + (q[0] - cx) * 0.04
              const qy = q[1] + (q[1] - cy) * 0.04
              if (m) ctx.lineTo(qx, qy)
              else ctx.moveTo(qx, qy)
            })
            ctx.closePath()
            ctx.fillStyle = '#e2d3b3'
            ctx.fill()
            ctx.fillStyle = sombra
            ctx.fill()
          }
        })
    }

    const passo = (t: number) => {
      const dt = Math.min(0.033, (t - (p.ult || t)) / 1000) || 0.016
      p.ult = t
      const vel = p.alvo > p.c ? 3.6 : 3
      p.c += (p.alvo - p.c) * Math.min(1, dt * vel)
      if (!p.arr) {
        p.ox += (0 - p.ox) * Math.min(1, dt * 5)
        p.oy += (0 - p.oy) * Math.min(1, dt * 5)
      }
      if (Math.abs(p.alvo - p.c) < 0.001 && !p.arr && Math.abs(p.ox) + Math.abs(p.oy) < 0.3) {
        p.c = p.alvo
        p.ox = 0
        p.oy = 0
        desenhar()
        p.raf = 0
        p.ult = 0
        return
      }
      desenhar()
      p.raf = requestAnimationFrame(passo)
    }
    const mover = () => {
      if (!p.raf) p.raf = requestAnimationFrame(passo)
    }
    const local = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const dentro = (x: number, y: number) => {
      const g = geo()
      const cx = g.x0 + g.pw / 2
      const cy = g.y0 + g.ph / 2
      return Math.abs(x - cx) < g.pw / 2 + 10 && Math.abs(y - cy) < g.ph / 2 + 10
    }
    const baixo = (e: PointerEvent) => {
      const [x, y] = local(e)
      if (p.c < 0.1 && !dentro(x, y)) return
      const g = geo()
      if (p.c < 0.1) {
        p.gx = Math.min(0.85, Math.max(0.15, (x - g.x0) / g.pw))
        p.gy = Math.min(0.85, Math.max(0.15, (y - g.y0) / g.ph))
      }
      p.arr = { x: x - p.ox, y: y - p.oy }
      if (p.c < 0.5) amassarSom()
      p.alvo = reduz ? 0.6 : 1
      cv.setPointerCapture?.(e.pointerId)
      cv.style.cursor = 'grabbing'
      e.preventDefault()
      mover()
    }
    const moverPonteiro = (e: PointerEvent) => {
      const [x, y] = local(e)
      if (p.arr) {
        p.ox = x - p.arr.x
        p.oy = y - p.arr.y
        mover()
      } else cv.style.cursor = dentro(x, y) ? 'grab' : 'default'
    }
    const soltar = () => {
      if (!p.arr) return
      p.arr = null
      p.alvo = 0
      cv.style.cursor = 'grab'
      mover()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        p.alvo = p.alvo ? 0 : 1
        if (p.alvo) amassarSom()
        mover()
      }
    }
    const medir = () => {
      const r = cv.getBoundingClientRect()
      if (!r.width) return
      p.W = r.width
      p.H = r.height
      p.dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(p.W * p.dpr)
      cv.height = Math.round(p.H * p.dpr)
      fazerTextura()
      desenhar()
    }

    cv.addEventListener('pointerdown', baixo)
    cv.addEventListener('pointermove', moverPonteiro)
    cv.addEventListener('pointerup', soltar)
    cv.addEventListener('pointercancel', soltar)
    area.addEventListener('keydown', tecla)
    const ro = new ResizeObserver(medir)
    ro.observe(cv)
    void document.fonts?.ready.then(() => {
      if (p.W) {
        fazerTextura()
        desenhar()
      }
    })
    medir()

    return () => {
      cancelAnimationFrame(p.raf)
      ro.disconnect()
      ov.remove()
      somPapel.pause()
      cv.removeEventListener('pointerdown', baixo)
      cv.removeEventListener('pointermove', moverPonteiro)
      cv.removeEventListener('pointerup', soltar)
      cv.removeEventListener('pointercancel', soltar)
      area.removeEventListener('keydown', tecla)
    }
  }, [])

  return (
    <div
      ref={areaRef}
      className="vis-in relative h-[330px] outline-none md:h-[460px]"
      tabIndex={0}
      role="img"
      aria-label="Duas folhas de anotações de RPG: um mapa da cripta e o diário de Rowan. Segure e arraste o diário para amassar."
    >
      <div
        aria-hidden="true"
        className="absolute top-[6%] left-[4%] box-border flex aspect-[1/1.3] w-[52%] -rotate-7 flex-col gap-[6%] p-[6%] md:w-1/2"
        style={{
          background: 'linear-gradient(160deg, #eadcbf, #d6c299)',
          boxShadow: '0 14px 30px rgba(18,18,18,.22)',
        }}
      >
        <div className="font-display text-[13px] font-bold text-vinho md:text-[15px]">
          Mapa da cripta
        </div>
        <svg viewBox="0 0 200 150" className="block h-auto w-full" aria-hidden="true">
          <g fill="none" stroke="#3a2410" strokeWidth="2" strokeLinejoin="round">
            <rect x="14" y="14" width="56" height="40" />
            <rect x="96" y="10" width="78" height="52" />
            <rect x="38" y="84" width="64" height="50" />
            <rect x="132" y="88" width="48" height="44" />
            <path d="M70 34h26M136 62v26M70 54l-16 30M102 108h30" />
          </g>
          <g fill="none" stroke="#7a1212" strokeWidth="2" strokeDasharray="4 4">
            <path d="M26 34c30 0 50 14 70 4s40 20 50 50 20 18 20 18" />
          </g>
          <path
            d="M158 102l12 12M170 102l-12 12"
            stroke="#7a1212"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="135" cy="35" r="7" fill="none" stroke="#3a2410" strokeWidth="1.5" />
        </svg>
        <div className="text-[13px] leading-[1.35] text-[#3a2410] italic md:text-[15px]">
          X = altar selado.
          <br />
          Corredor leste desaba.
        </div>
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 size-full cursor-grab touch-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 -bottom-1 left-0 text-center font-display text-[13px] font-bold tracking-[0.18em] text-[rgb(18_18_18/0.55)]"
      >
        SEGURE E ARRASTE O DIÁRIO
      </div>
    </div>
  )
}
