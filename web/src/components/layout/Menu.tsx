import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/utils'
import { BotaoDeMensagens } from './BotaoDeMensagens'
import { BotaoDePerfil } from './BotaoDePerfil'
import { BotaoDeSom } from './BotaoDeSom'
import { BotaoDeTema } from './BotaoDeTema'
import { useHero } from './hero'
import { Logo } from './Logo'
import { MenuCelular } from './MenuCelular'
import { ABAS, abaAtiva } from './navegacao'
import { Sininho } from './Sininho'

/** Altura do menu: 84px no PC e 72px no celular (o hero da Início sobe por baixo dele). */
const ALTURA_PC = 84
const ALTURA_CELULAR = 72

function usePassouDoHero() {
  const alturaDoHero = useHero((s) => s.altura)
  const [passou, setPassou] = useState(true)

  useEffect(() => {
    if (alturaDoHero == null) return
    const medir = () => {
      const menu = window.matchMedia('(min-width: 1024px)').matches ? ALTURA_PC : ALTURA_CELULAR
      setPassou(window.scrollY >= alturaDoHero - menu)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('scroll', medir)
      window.removeEventListener('resize', medir)
    }
  }, [alturaDoHero])

  return alturaDoHero == null || passou
}

/** Indicador que desliza atrás do link sob o cursor e volta para a aba atual. */
function useIndicador(ativa: number) {
  const links = useRef<(HTMLAnchorElement | null)[]>([])
  const [ind, setInd] = useState({ x: 0, w: 0, visivel: false })

  const medir = useCallback((i: number) => {
    const el = i >= 0 ? links.current[i] : null
    if (!el) {
      setInd((v) => ({ ...v, visivel: false }))
      return
    }
    setInd({ x: el.offsetLeft, w: el.offsetWidth, visivel: true })
  }, [])

  useLayoutEffect(() => {
    medir(ativa)
    void document.fonts?.ready.then(() => medir(ativa))
  }, [ativa, medir])

  // A largura das abas muda com a janela (padding menor no PC estreito; escondidas no celular).
  useEffect(() => {
    const remedir = () => medir(ativa)
    window.addEventListener('resize', remedir)
    return () => window.removeEventListener('resize', remedir)
  }, [ativa, medir])

  return { links, ind, medir }
}

export function Menu() {
  const { pathname } = useLocation()
  const passou = usePassouDoHero()
  const ativa = abaAtiva(pathname)
  const { links, ind, medir } = useIndicador(ativa)
  const [menuAberto, setMenuAberto] = useState(false)

  const cores = passou
    ? {
        fg: 'var(--tinta)',
        sub: 'var(--vinho)',
        fundo: 'var(--pilula-fundo)',
        borda: 'var(--pilula-borda)',
        blur: 'var(--pilula-blur)',
        indicador: 'var(--pilula-indicador)',
        som: 'var(--tinta)',
      }
    : {
        fg: '#ffffff',
        sub: '#ffffff',
        fundo: 'rgba(231, 220, 208, 0)',
        borda: 'rgba(255, 255, 255, 0)',
        blur: 'none',
        indicador: 'rgba(255, 255, 255, 0.16)',
        som: '#e7dcd0',
      }

  const pilula = {
    color: cores.fg,
    background: cores.fundo,
    borderColor: cores.borda,
    backdropFilter: cores.blur,
    WebkitBackdropFilter: cores.blur,
    '--sub': cores.sub,
    transition: 'background-color 0.4s ease, border-color 0.4s ease, color 0.4s ease',
  } as CSSProperties

  return (
    <header className="pointer-events-none sticky top-0 z-40 flex h-[72px] items-center px-2.5 lg:h-[84px] lg:justify-center lg:px-6">
      {/* PC */}
      <div
        className="pointer-events-auto hidden h-[60px] w-full max-w-[1120px] items-center gap-4 rounded-full border py-0 pr-2.5 pl-[18px] lg:flex"
        style={pilula}
      >
        <Logo cor={cores.fg} className="flex-1 basis-0" />
        <nav
          aria-label="Principal"
          className="relative flex flex-none items-center gap-0.5"
          onMouseLeave={() => medir(ativa)}
        >
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-10 -translate-y-1/2 rounded-full"
            style={{
              left: ind.x,
              width: ind.w,
              background: cores.indicador,
              opacity: ind.visivel ? 1 : 0,
              transition:
                'left 0.38s cubic-bezier(.215,.61,.355,1), width 0.38s cubic-bezier(.215,.61,.355,1), background-color 0.4s ease, opacity 0.3s ease',
            }}
          />
          {ABAS.map((aba, i) => (
            <Link
              key={aba.para}
              to={aba.para}
              ref={(el) => {
                links.current[i] = el
              }}
              onMouseEnter={() => medir(i)}
              onFocus={() => medir(i)}
              aria-current={i === ativa ? 'page' : undefined}
              className="nav-a"
            >
              {aba.rotulo.toUpperCase()}
            </Link>
          ))}
        </nav>
        <div className="flex flex-1 basis-0 items-center justify-end gap-1">
          <BotaoDeSom cor={cores.som} />
          <BotaoDeTema cor={cores.som} />
          <BotaoDeMensagens />
          <Sininho />
          <BotaoDePerfil />
        </div>
      </div>

      {/* Celular */}
      <div
        className="pointer-events-auto relative z-[3] flex h-14 w-full items-center gap-1 rounded-full border py-0 pr-1.5 pl-4 lg:hidden"
        style={{
          ...pilula,
          ...(menuAberto
            ? {
                background: 'rgba(231, 220, 208, 0)',
                borderColor: 'rgba(255, 255, 255, 0)',
                backdropFilter: 'none',
                WebkitBackdropFilter: 'none',
              }
            : null),
        }}
      >
        <div
          className={cn(
            'flex flex-auto items-center transition-opacity duration-300',
            menuAberto && 'pointer-events-none opacity-0',
          )}
        >
          <Logo cor={cores.fg} compacto />
        </div>
        <div
          className={cn(
            'flex items-center transition-opacity duration-300',
            menuAberto && 'pointer-events-none opacity-0',
          )}
        >
          <BotaoDeSom cor={cores.som} compacto />
          <BotaoDeTema cor={cores.som} compacto />
          <BotaoDeMensagens />
          <Sininho celular />
        </div>
        <MenuCelular aberto={menuAberto} setAberto={setMenuAberto} ativa={ativa} />
      </div>
    </header>
  )
}
