import { useEffect, useRef } from 'react'
import { reduzMovimento } from '@/lib/movimento'

interface CampanhaDeExemplo {
  titulo: string
  sistema: string
  capa: string
  posicao: string
  jogadores: string[]
}

const CAMPANHAS: CampanhaDeExemplo[] = [
  {
    titulo: 'As Ruínas de Valdrak',
    sistema: 'D&D 2024',
    capa: '/img/inicio/capa-ruinas-de-valdrak.webp',
    posicao: 'center 60%',
    jogadores: ['RL', 'MU', '+3'],
  },
  {
    titulo: 'A Torre Rachada',
    sistema: 'Ordem Paranormal',
    capa: '/img/inicio/capa-torre-rachada.webp',
    posicao: 'center 40%',
    jogadores: ['AL', 'SE', '+2'],
  },
  {
    titulo: 'Noite em Neon',
    sistema: 'Cyberpunk RED',
    capa: '/img/inicio/capa-noite-em-neon.webp',
    posicao: 'center 35%',
    jogadores: ['TH', 'BR', '+4'],
  },
]

const ATRASO = 3200

/** Carrossel 3D das campanhas de exemplo: arrasta, setas do teclado, pontos e troca sozinho. */
export function CarrosselDeCampanhas() {
  const vistaRef = useRef<HTMLDivElement>(null)
  const palcoRef = useRef<HTMLDivElement>(null)
  const slidesRef = useRef<(HTMLDivElement | null)[]>([])
  const dotsRef = useRef<(HTMLButtonElement | null)[]>([])
  const irRef = useRef<(alvo: number) => void>(() => {})
  const alvoRef = useRef(0)

  useEffect(() => {
    const vista = vistaRef.current
    const palco = palcoRef.current
    if (!vista || !palco) return
    const slides = slidesRef.current.filter((s): s is HTMLDivElement => !!s)
    const dots = dotsRef.current.filter((d): d is HTMLButtonElement => !!d)
    const n = slides.length
    const reduz = reduzMovimento()
    const c = {
      pos: 0,
      alvo: 0,
      vel: 0,
      arr: null as null | { x: number; base: number; t: number; lx: number; v: number },
      hover: false,
      foco: false,
      raf: 0,
      ultimo: performance.now(),
    }
    const mod = (a: number) => ((a % n) + n) % n

    const desenhar = () => {
      slides.forEach((el, i) => {
        let d = mod(i - c.pos)
        if (d > n / 2) d -= n
        const a = Math.min(1, Math.abs(d))
        el.style.transform = `translateX(${(d * 84).toFixed(2)}%) rotateY(${(d * -32).toFixed(2)}deg) scale(${(1 - a * 0.14).toFixed(3)})`
        el.style.opacity = (1 - a * 0.45).toFixed(3)
        el.style.zIndex = String(100 - Math.round(Math.abs(d) * 10))
        el.setAttribute('aria-hidden', Math.abs(d) < 0.5 ? 'false' : 'true')
      })
      const atual = mod(Math.round(c.alvo))
      dots.forEach((b, i) => {
        b.classList.toggle('on', i === atual)
        b.setAttribute('aria-current', i === atual ? 'true' : 'false')
      })
    }
    const passo = () => {
      c.raf = 0
      if (reduz) {
        c.pos = c.alvo
        desenhar()
        return
      }
      const f = (c.alvo - c.pos) * 0.12
      c.vel = (c.vel + f) * 0.72
      c.pos += c.vel
      if (Math.abs(c.alvo - c.pos) < 0.0005 && Math.abs(c.vel) < 0.0005) {
        c.pos = c.alvo
        c.vel = 0
        desenhar()
        return
      }
      desenhar()
      c.raf = requestAnimationFrame(passo)
    }
    const mover = () => {
      if (!c.raf) c.raf = requestAnimationFrame(passo)
    }
    const ir = (alvo: number) => {
      c.alvo = alvo
      alvoRef.current = alvo
      c.ultimo = performance.now()
      mover()
    }
    irRef.current = ir

    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        ir(Math.round(c.alvo) + 1)
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        ir(Math.round(c.alvo) - 1)
      }
    }
    const entrar = () => (c.hover = true)
    const sair = () => {
      c.hover = false
      c.ultimo = performance.now()
    }
    // Com o foco do teclado dentro do carrossel ele também para de trocar sozinho.
    const focar = () => (c.foco = true)
    const desfocar = (e: FocusEvent) => {
      if (vista.contains(e.relatedTarget as Node | null)) return
      c.foco = false
      c.ultimo = performance.now()
    }
    const baixo = (e: PointerEvent) => {
      c.arr = { x: e.clientX, base: c.alvo, t: performance.now(), lx: e.clientX, v: 0 }
      palco.classList.add('arrastando')
      palco.setPointerCapture?.(e.pointerId)
    }
    const arrastar = (e: PointerEvent) => {
      if (!c.arr) return
      const w = palco.clientWidth * 0.84 || 1
      const agora = performance.now()
      c.arr.v = (e.clientX - c.arr.lx) / Math.max(1, agora - c.arr.t)
      c.arr.lx = e.clientX
      c.arr.t = agora
      c.alvo = c.arr.base - (e.clientX - c.arr.x) / w
      c.pos = c.alvo
      c.vel = 0
      desenhar()
    }
    const soltar = () => {
      if (!c.arr) return
      const impulso = Math.max(-1, Math.min(1, -c.arr.v * 0.9))
      palco.classList.remove('arrastando')
      c.arr = null
      ir(Math.round(c.alvo + impulso * 0.6))
    }

    vista.addEventListener('keydown', tecla)
    vista.addEventListener('mouseenter', entrar)
    vista.addEventListener('mouseleave', sair)
    vista.addEventListener('focusin', focar)
    vista.addEventListener('focusout', desfocar)
    palco.addEventListener('pointerdown', baixo)
    palco.addEventListener('pointermove', arrastar)
    palco.addEventListener('pointerup', soltar)
    palco.addEventListener('pointercancel', soltar)
    const timer = window.setInterval(() => {
      if (reduz || c.hover || c.foco || c.arr || document.hidden) return
      if (performance.now() - c.ultimo >= ATRASO) ir(Math.round(c.alvo) + 1)
    }, 250)
    desenhar()

    return () => {
      window.clearInterval(timer)
      cancelAnimationFrame(c.raf)
      vista.removeEventListener('keydown', tecla)
      vista.removeEventListener('mouseenter', entrar)
      vista.removeEventListener('mouseleave', sair)
      vista.removeEventListener('focusin', focar)
      vista.removeEventListener('focusout', desfocar)
      palco.removeEventListener('pointerdown', baixo)
      palco.removeEventListener('pointermove', arrastar)
      palco.removeEventListener('pointerup', soltar)
      palco.removeEventListener('pointercancel', soltar)
    }
  }, [])

  const irPara = (i: number) => {
    const n = CAMPANHAS.length
    const atual = Math.round(alvoRef.current)
    let d = (((i - atual) % n) + n) % n
    if (d > n / 2) d -= n
    irRef.current(atual + d)
  }

  return (
    <div
      ref={vistaRef}
      className="vis-in cr-vista [--cr-h:268px] [--cr-w:82%] md:[--cr-h:318px] md:[--cr-w:74%]"
      role="region"
      aria-roledescription="carrossel"
      aria-label="Campanhas em destaque"
      tabIndex={0}
    >
      <div ref={palcoRef} className="cr-palco">
        {CAMPANHAS.map((c, i) => (
          <div
            key={c.titulo}
            ref={(el) => {
              slidesRef.current[i] = el
            }}
            className="cr-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${CAMPANHAS.length}: ${c.titulo}`}
          >
            <div className="cr-card">
              <div
                className="cr-capa h-[140px] md:h-[180px]"
                style={{ backgroundImage: `url(${c.capa})`, backgroundPosition: c.posicao }}
              />
              <div className="cr-info">
                <div>
                  <div className="cr-sis">{c.sistema}</div>
                  <div className="cr-tit">{c.titulo}</div>
                </div>
                <div className="cr-avs">
                  {c.jogadores.map((j) => (
                    <span key={j} className="cr-av">
                      {j}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="cr-dots">
        {CAMPANHAS.map((c, i) => (
          <button
            key={c.titulo}
            ref={(el) => {
              dotsRef.current[i] = el
            }}
            type="button"
            className="cr-dot"
            aria-label={`Ir para ${c.titulo}`}
            onClick={() => irPara(i)}
          />
        ))}
      </div>
    </div>
  )
}
