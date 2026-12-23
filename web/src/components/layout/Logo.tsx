import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'

const GIRO: Keyframe[] = [
  { transform: 'rotate(0deg) scale(1)' },
  { transform: 'rotate(220deg) scale(1.18)', offset: 0.55 },
  { transform: 'rotate(360deg) scale(1)' },
]

interface LogoProps {
  /** Cor do texto (muda sobre o hero). */
  cor: string
  compacto?: boolean
  className?: string
}

/** Dado + "RPGuild". O dado gira e volta para o Início ao ser clicado. */
export function Logo({ cor, compacto = false, className }: LogoProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const imgRef = useRef<HTMLImageElement>(null)
  const girando = useRef(false)

  const clicar = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    const img = imgRef.current
    const noInicio = pathname === '/'
    if (noInicio) window.scrollTo({ top: 0, behavior: reduzMovimento() ? 'auto' : 'smooth' })
    if (!img?.animate || reduzMovimento()) {
      if (!noInicio) navigate('/')
      return
    }
    if (girando.current) return
    girando.current = true
    const giro = img.animate(GIRO, { duration: 750, easing: 'cubic-bezier(.215,.61,.355,1)' })
    if (noInicio) {
      giro.onfinish = () => (girando.current = false)
      return
    }
    giro.onfinish = () => {
      girando.current = false
      navigate('/')
    }
  }

  return (
    <a
      href="/"
      aria-label="RPGuild, início"
      onClick={clicar}
      className={cn('flex items-center no-underline', className)}
    >
      <img
        ref={imgRef}
        src="/img/logo.png"
        alt=""
        className={compacto ? 'h-[35px] w-[30px]' : 'h-10 w-[34px]'}
      />
      <Letreiro
        className={cn('mk ml-2.5', compacto ? 'h-5' : 'h-6')}
        style={{ color: cor, transition: 'color .35s ease' }}
      />
    </a>
  )
}

/** Quanto antes de encostar no nome a cor começa a aparecer, em pixels. */
const PERTO = 14

const TEXTO = {
  x: 2,
  y: 50,
  fontFamily: "'Cinzel Decorative', Cinzel, serif",
  fontWeight: 700,
  fontSize: 52,
  fill: 'transparent',
} as const

/** O nome do site em contorno; perto do mouse, o contorno ganha cor (`.letreiro` no layout.css). */
function Letreiro({ className, style }: { className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const el = ref.current
      const r = el?.getBoundingClientRect()
      if (!el || !r?.width || e.pointerType === 'touch') return
      const perto =
        e.clientX >= r.left - PERTO &&
        e.clientX <= r.right + PERTO &&
        e.clientY >= r.top - PERTO &&
        e.clientY <= r.bottom + PERTO
      el.classList.toggle('ativo', perto)
      if (!perto) return
      el.style.setProperty('--letreiro-x', `${(e.clientX - r.left).toFixed(0)}px`)
      el.style.setProperty('--letreiro-y', `${(e.clientY - r.top).toFixed(0)}px`)
    }
    window.addEventListener('pointermove', mover, { passive: true })
    return () => window.removeEventListener('pointermove', mover)
  }, [])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn('letreiro relative block', className)}
      style={style}
    >
      <svg viewBox="0 0 250 64" className="block h-full w-auto overflow-visible">
        <text {...TEXTO} stroke="currentColor" strokeWidth="1.6">
          RPGuild
        </text>
      </svg>
      <svg
        viewBox="0 0 250 64"
        className="letreiro-cor absolute inset-0 block h-full w-auto overflow-visible"
      >
        <text {...TEXTO} strokeWidth="2.6">
          <tspan stroke="#b04a2d">RPG</tspan>
          <tspan stroke="#3f74ad">uild</tspan>
        </text>
      </svg>
    </span>
  )
}

/** O símbolo e o nome, sem link (o pé do cartão do Perfil), com a mesma animação do menu. */
export function Marca() {
  return (
    <span role="img" aria-label="RPGuild" className="flex items-center gap-3">
      <img src="/img/logo.png" alt="" className="h-[52px] w-[44px]" />
      <Letreiro className="h-9" />
    </span>
  )
}
