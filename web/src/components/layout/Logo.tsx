import { useRef, type MouseEvent } from 'react'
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
      <span
        className={cn('mk relative ml-2.5 block', compacto ? 'h-5' : 'h-6')}
        aria-hidden="true"
        style={{ color: cor, transition: 'color .35s ease' }}
      >
        <Letreiro />
      </span>
    </a>
  )
}

/** O nome do site em contorno, na altura de quem o contém. */
function Letreiro() {
  return (
    <svg viewBox="0 0 250 64" className="block h-full w-auto overflow-visible">
      <text
        x="2"
        y="50"
        fontFamily="'Cinzel Decorative', Cinzel, serif"
        fontWeight="700"
        fontSize="52"
        fill="transparent"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        RPGuild
      </text>
    </svg>
  )
}

/** O símbolo e o nome, parados (o pé do cartão do Perfil). */
export function Marca() {
  return (
    <span role="img" aria-label="RPGuild" className="flex items-center gap-2.5">
      <img src="/img/logo.png" alt="" className="h-10 w-[34px]" />
      <span className="block h-7">
        <Letreiro />
      </span>
    </span>
  )
}
