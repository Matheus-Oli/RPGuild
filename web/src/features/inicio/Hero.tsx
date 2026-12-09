import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { LetrasQueSobem } from '@/components/comum/LetrasQueSobem'
import { useHero } from '@/components/layout/hero'
import SideRays from '@/components/reactbits/SideRays'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'

/** Tempos da intro (ms): espera, moldura abrindo, pausa e troca do título pela frase. */
const ESPERA = 250
const MOLDURA = 4000
const PAUSA = 500
const TEXTO = 1300
const TOTAL = MOLDURA + PAUSA + TEXTO

const limitar = (x: number) => Math.max(0, Math.min(1, x))

function alturaDoHero() {
  const tela = window.screen?.availHeight || window.innerHeight
  return Math.max(560, Math.min(window.innerHeight, tela))
}

function TituloDesenhado() {
  const grad = 'rpg-th-grad'
  const texto = {
    x: '50%',
    y: '54%',
    textAnchor: 'middle',
    dominantBaseline: 'middle',
    fontFamily: "'Cinzel Decorative', Cinzel, serif",
    fontWeight: 700,
    fontSize: 138,
    fill: 'transparent',
  } as const
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 170"
        className="block h-auto w-full overflow-visible select-none"
      >
        <text {...texto} className="th-contorno" stroke="#ffffff" strokeWidth={1.4}>
          RPGuild
        </text>
        <text {...texto} className="th-desenho" stroke="#e7dcd0" strokeWidth={1.4}>
          RPGuild
        </text>
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 170"
        className="th-cor pointer-events-none absolute inset-0 block size-full overflow-visible select-none"
      >
        <defs>
          <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0">
            <stop offset="0%" stopColor="#e7dcd0" />
            <stop offset="25%" stopColor="#b04a2d" />
            <stop offset="50%" stopColor="#c8b89b" />
            <stop offset="75%" stopColor="#6f9bc8" />
            <stop offset="100%" stopColor="#e7dcd0" />
          </linearGradient>
        </defs>
        <text {...texto} stroke={`url(#${grad})`} strokeWidth={2.8}>
          RPGuild
        </text>
      </svg>
    </>
  )
}

/** O título ganha cor perto do cursor; no toque, enquanto o dedo está nele (e uma varrida na intro). */
function useBrilhoDoTitulo(ref: RefObject<HTMLSpanElement | null>) {
  useEffect(() => {
    let pressionado = false
    let raf = 0
    const posicionar = (x: number, y: number, ativo: boolean, pad: number) => {
      const w = ref.current
      if (!w) return false
      const r = w.getBoundingClientRect()
      if (!r.width) return false
      const dentro =
        x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad
      w.style.setProperty('--th-x', `${(x - r.left).toFixed(0)}px`)
      w.style.setProperty('--th-y', `${(y - r.top).toFixed(0)}px`)
      w.classList.toggle('ativo', ativo && dentro)
      return dentro
    }
    const baixo = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') pressionado = posicionar(e.clientX, e.clientY, true, 40)
    }
    const mover = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') posicionar(e.clientX, e.clientY, true, 30)
      else if (pressionado) posicionar(e.clientX, e.clientY, true, 40)
    }
    const cima = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      pressionado = false
      ref.current?.classList.remove('ativo')
    }
    const varrer = () => {
      const w = ref.current
      if (!w) return
      const r = w.getBoundingClientRect()
      const t0 = performance.now()
      const dur = 1600
      w.style.setProperty('--th-y', `${(r.height / 2).toFixed(0)}px`)
      w.classList.add('ativo')
      const passo = (t: number) => {
        const k = Math.min(1, (t - t0) / dur)
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
        w.style.setProperty('--th-x', `${(-0.15 * r.width + e * 1.3 * r.width).toFixed(0)}px`)
        if (k < 1) raf = requestAnimationFrame(passo)
        else if (!pressionado) w.classList.remove('ativo')
      }
      raf = requestAnimationFrame(passo)
    }
    window.addEventListener('pointerdown', baixo, { passive: true })
    window.addEventListener('pointermove', mover, { passive: true })
    window.addEventListener('pointerup', cima, { passive: true })
    window.addEventListener('pointercancel', cima, { passive: true })
    const semHover = window.matchMedia?.('(hover: none)').matches
    const timer = semHover && !reduzMovimento() ? window.setTimeout(varrer, 4200) : 0
    return () => {
      window.removeEventListener('pointerdown', baixo)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', cima)
      window.removeEventListener('pointercancel', cima)
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [ref])
}

export function Hero() {
  const [altura, setAltura] = useState(860)
  const [passou, setPassou] = useState(false)
  const [fraseVisivel, setFraseVisivel] = useState(false)
  const setAlturaDoHero = useHero((s) => s.setAltura)

  const videoRef = useRef<HTMLVideoElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const janelaRef = useRef<HTMLDivElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const brilhoRef = useRef<HTMLSpanElement>(null)
  const dicaRef = useRef<HTMLDivElement>(null)
  const painelRef = useRef<HTMLDivElement>(null)

  useBrilhoDoTitulo(brilhoRef)

  // Altura do hero (uma tela) e aviso para o menu ficar transparente sobre ele.
  useLayoutEffect(() => {
    const medir = () => {
      const h = alturaDoHero()
      setAltura(h)
      setAlturaDoHero(h)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
      setAlturaDoHero(null)
    }
  }, [setAlturaDoHero])

  // Os raios somem quando o hero sai de baixo do menu.
  useEffect(() => {
    const medir = () => {
      const menu = window.matchMedia('(min-width: 1024px)').matches ? 84 : 72
      setPassou(window.scrollY >= altura - menu)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    return () => window.removeEventListener('scroll', medir)
  }, [altura])

  // Intro: a janela em arco se abre, o título se desenha e dá lugar à frase.
  // Enquanto ela roda, a página não rola; rolar adianta a intro.
  useLayoutEffect(() => {
    const raiz = document.documentElement
    const reduz = reduzMovimento()

    const aplicar = (p: number, f: number) => {
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      const t = limitar(f / 0.55)
      const painel = limitar((f - 0.35) / 0.65)
      const dica = limitar((f - 0.85) / 0.15)
      if (videoRef.current)
        videoRef.current.style.transform = `scale(${(1.35 - 0.35 * ease).toFixed(4)})`
      if (scrimRef.current) scrimRef.current.style.opacity = ease.toFixed(3)
      if (janelaRef.current) {
        janelaRef.current.style.transform = `scale(${Math.pow(9, Math.pow(ease, 1.6)).toFixed(4)})`
        janelaRef.current.style.opacity = (ease > 0.9 ? Math.max(0, (1 - ease) / 0.1) : 1).toFixed(
          3,
        )
      }
      if (tituloRef.current) {
        tituloRef.current.style.transform = `translateY(calc(-50% - ${(28 * t).toFixed(1)}px)) scale(${(1 + 0.06 * t).toFixed(4)})`
        tituloRef.current.style.opacity = (1 - t).toFixed(3)
      }
      if (dicaRef.current) {
        dicaRef.current.style.opacity = dica.toFixed(3)
        dicaRef.current.style.transform = `translateY(${(8 * (1 - dica)).toFixed(1)}px)`
      }
      if (painelRef.current) {
        painelRef.current.style.opacity = painel.toFixed(3)
        painelRef.current.style.transform = `translateY(${(18 * (1 - painel)).toFixed(1)}px)`
        painelRef.current.style.pointerEvents = f > 0.35 ? 'auto' : 'none'
      }
      if (f > 0.35) setFraseVisivel(true)
    }

    if (reduz) {
      aplicar(1, 1)
      return
    }

    raiz.classList.add('travado')
    window.scrollTo(0, 0)
    let inicio = performance.now() + ESPERA
    let raf = 0
    const pular = () => {
      const agora = performance.now()
      inicio = agora - Math.max(agora - inicio, TOTAL - 700)
    }
    const travar = (e: Event) => {
      e.preventDefault()
      pular()
    }
    const travarTecla = (e: KeyboardEvent) => {
      if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'].includes(e.key))
        e.preventDefault()
    }
    const liberar = () => {
      raiz.classList.remove('travado')
      window.removeEventListener('wheel', travar)
      window.removeEventListener('touchmove', travar)
      window.removeEventListener('keydown', travarTecla)
    }
    window.addEventListener('wheel', travar, { passive: false })
    window.addEventListener('touchmove', travar, { passive: false })
    window.addEventListener('keydown', travarTecla)

    const passo = (agora: number) => {
      const tempo = agora - inicio
      const p = limitar(tempo / MOLDURA)
      const f = limitar((tempo - MOLDURA - PAUSA) / TEXTO)
      aplicar(p, f)
      if (f < 1) raf = requestAnimationFrame(passo)
      else liberar()
    }
    aplicar(0, 0)
    raf = requestAnimationFrame(passo)

    return () => {
      cancelAnimationFrame(raf)
      liberar()
    }
  }, [])

  return (
    <section
      id="topo"
      className="relative -mt-[72px] bg-escuro lg:-mt-[84px]"
      style={{ height: altura }}
      aria-label="Apresentação"
    >
      <div className="sticky top-0 overflow-hidden" style={{ height: altura }}>
        <div className="absolute inset-0 overflow-hidden">
          <video
            ref={videoRef}
            className="absolute inset-0 size-full object-cover will-change-transform"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            disablePictureInPicture
            style={{ transform: 'scale(1.35)' }}
          >
            <source src="/video/hero.webm" type="video/webm" />
            <source src="/video/hero.mp4" type="video/mp4" />
          </video>
          <div
            className="absolute inset-0"
            style={{
              mixBlendMode: 'screen',
              opacity: passou ? 0 : 0.85,
              transition: 'opacity 0.6s ease',
            }}
          >
            <SideRays
              rayColor1="#FFC46B"
              rayColor2="#96c8ff"
              blend={0.4}
              origin="top-right"
              speed={2.5}
              density={5}
              sharpness={0.6}
              falloff={1.6}
              followMouse
            />
          </div>
          <div aria-hidden="true" className="absolute inset-0 bg-[rgb(var(--sombra-rgb)/0.18)]" />
          <div
            ref={scrimRef}
            aria-hidden="true"
            className="absolute inset-0 opacity-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,18,18,0.35) 0%, rgba(18,18,18,0.7) 100%)',
            }}
          />
        </div>

        <div ref={janelaRef} className="janela" aria-hidden="true" />

        <h1
          ref={tituloRef}
          aria-label="RPGuild"
          className="absolute top-1/2 right-0 left-0 z-[1] m-0 px-4 text-center font-display font-bold whitespace-nowrap text-white will-change-[transform,opacity] lg:px-6"
          style={{ transform: 'translateY(-50%)' }}
        >
          <span
            ref={brilhoRef}
            className="th-wrap relative mx-auto block w-full lg:w-[min(100%,1040px)]"
          >
            <TituloDesenhado />
          </span>
        </h1>

        <div
          ref={dicaRef}
          aria-hidden="true"
          className="absolute right-0 bottom-7 left-0 flex flex-col items-center gap-1.5 font-display text-[13px] font-bold tracking-[0.3em] text-claro opacity-0 lg:bottom-9"
        >
          ROLE PARA EXPLORAR
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>

        <div
          ref={painelRef}
          className="absolute inset-0 z-[2] box-border flex items-center justify-center p-6 opacity-0 will-change-[transform,opacity]"
          style={{ pointerEvents: 'none' }}
        >
          <div className="relative flex w-full max-w-[820px] flex-col items-center text-center text-white">
            <p className="relative m-0 mb-3.5 font-display text-[13px] font-bold tracking-[0.3em] text-claro">
              A SUA MESA DE RPG
            </p>
            <h2
              aria-label="Toda campanha em um só lugar"
              className={cn(
                'hero-frase relative m-0 font-display text-[32px] leading-10 font-bold text-white lg:text-[56px] lg:leading-[64px]',
                fraseVisivel && 'on',
              )}
            >
              <LetrasQueSobem
                trechos={[
                  { texto: 'Toda', cor: '#ffffff' },
                  { texto: 'campanha', cor: '#ffffff' },
                  { texto: 'em', cor: '#ffffff' },
                  { texto: 'um', cor: '#e7dcd0', quebra: true },
                  { texto: 'só', cor: '#e7dcd0' },
                  { texto: 'lugar', cor: '#e7dcd0' },
                ]}
              />
            </h2>
            <div
              aria-hidden="true"
              className="relative mt-[22px] mb-[18px] flex items-center gap-2.5"
            >
              <span className="h-px w-[72px] bg-papiro" />
              <span className="size-2 rotate-45 border border-papiro" />
              <span className="h-px w-[72px] bg-papiro" />
            </div>
            <p className="relative m-0 max-w-[600px] text-[17px] leading-[27px] text-claro lg:text-xl lg:leading-8">
              Agende sessões, crie fichas, faça rolagens com histórico e guarde a lore da campanha.
              Tudo da sua mesa, antes, durante e depois da sessão, em um só lugar.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
