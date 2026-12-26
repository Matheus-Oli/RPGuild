import { ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { useSair } from '@/lib/api/auth'
import { useUsuario } from '@/lib/api/me'
import { iniciais } from '@/lib/pessoas'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'
import { cn } from '@/lib/utils'
import { ABAS } from './navegacao'

interface MenuCelularProps {
  aberto: boolean
  setAberto: (aberto: boolean) => void
  ativa: number
}

/** Atraso de cada item ao abrir (o mesmo escalonamento do protótipo). */
const atraso = (aberto: boolean, i: number) => ({
  transitionDelay: aberto ? `${180 + i * 70}ms` : '0ms',
})

export function MenuCelular({ aberto, setAberto, ativa }: MenuCelularProps) {
  const { logado, usuario } = useUsuario()
  const sairDaConta = useSair()
  const { pathname, search } = useLocation()

  useEffect(() => {
    if (!aberto) return
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aberto, setAberto])

  const sair = async () => {
    setAberto(false)
    await sairDaConta()
  }

  const classeAtivo = aberto ? 'ativo' : ''

  return (
    <>
      <button
        type="button"
        className={cn(
          'menu-btn relative z-[3] flex size-11 cursor-pointer flex-col items-center justify-center gap-1.5 border-0 bg-transparent',
          classeAtivo,
        )}
        aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={aberto}
        aria-controls="menu-movel"
        onClick={() => setAberto(!aberto)}
        style={{ color: aberto ? 'var(--tinta)' : 'inherit' }}
      >
        <span className="linha" aria-hidden="true" />
        <span className="linha" aria-hidden="true" />
        <span className="linha" aria-hidden="true" />
      </button>

      {/* typeof document: no prerender do build (Node) não há document; o menu aberto só existe no navegador. */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setAberto(false)}
              className="fixed inset-0 z-30 bg-[rgb(var(--sombra-rgb)/0.55)] transition-opacity duration-[450ms]"
              style={{ opacity: aberto ? 1 : 0, pointerEvents: aberto ? 'auto' : 'none' }}
            />
            <div
              id="menu-movel"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              aria-hidden={!aberto}
              inert={!aberto}
              className="menu-movel fixed top-0 right-0 z-30 flex h-dvh w-[320px] max-w-[85vw] flex-col border-l bg-papiro text-tinta"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse at center, rgb(var(--papiro-rgb) / 0) 55%, rgb(var(--sombra-rgb) / 0.06) 100%), linear-gradient(170deg, var(--papiro) 0%, var(--papiro-escuro) 100%)',
                transform: `translateX(${aberto ? 0 : 100}%)`,
                visibility: aberto ? 'visible' : 'hidden',
                pointerEvents: aberto ? 'auto' : 'none',
                transition: `transform 0.55s cubic-bezier(.215,.61,.355,1), visibility 0s linear ${aberto ? '0s' : '0.55s'}`,
              }}
            >
              <div className={cn('flex h-[72px] flex-none items-center pr-16 pl-7', classeAtivo)}>
                <p
                  className="mi m-0 text-[13px] font-semibold tracking-[0.3em] text-vinho"
                  style={atraso(aberto, 0)}
                >
                  A SUA MESA DE RPG
                </p>
              </div>
              {logado && usuario && (
                <div className={cn('flex-none px-5', classeAtivo)}>
                  <Link
                    to="/perfil"
                    aria-label={`Abrir o perfil de ${usuario.name} (@${usuario.nick})`}
                    aria-current={pathname === '/perfil' ? 'page' : undefined}
                    onClick={() => setAberto(false)}
                    className="mi flex min-h-16 items-center gap-3 rounded-[14px] border bg-papiro px-3 py-2.5 text-tinta no-underline"
                    style={atraso(aberto, 1)}
                  >
                    <span className="flex size-10 flex-none items-center justify-center overflow-hidden rounded-full border border-[rgb(var(--tinta-rgb)/0.55)] bg-papiro-escuro text-sm font-semibold">
                      {usuario.avatarUrl ? (
                        <img src={usuario.avatarUrl} alt="" className="size-full object-cover" />
                      ) : (
                        iniciais(usuario.name || usuario.nick)
                      )}
                    </span>
                    <span className="flex min-w-0 flex-auto flex-col leading-5">
                      <span className="truncate font-semibold">{usuario.name}</span>
                      <span className="truncate text-[15px] text-muted-foreground">
                        @{usuario.nick}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      size={20}
                      strokeWidth={1.8}
                      className="flex-none"
                    />
                  </Link>
                </div>
              )}
              <nav
                aria-label="Principal"
                className={cn(
                  'flex flex-auto flex-col items-stretch justify-center px-7 text-center',
                  classeAtivo,
                )}
              >
                {ABAS.map((aba, i) => (
                  <Link
                    key={aba.para}
                    to={aba.para}
                    aria-current={i === ativa ? 'page' : undefined}
                    onClick={() => setAberto(false)}
                    className="mi border-b py-3.5 font-display text-[28px] leading-9 font-bold no-underline"
                    style={{
                      ...atraso(aberto, i + 1),
                      color: i === ativa ? 'var(--vinho)' : 'var(--tinta)',
                    }}
                  >
                    {aba.rotulo}
                  </Link>
                ))}
              </nav>
              <div className={cn('flex flex-row gap-2.5 border-t px-5 pt-5 pb-7', classeAtivo)}>
                {logado ? (
                  <Button
                    size="menu"
                    variant="perigo"
                    className="mi"
                    style={atraso(aberto, 6)}
                    onClick={sair}
                  >
                    SAIR
                  </Button>
                ) : (
                  <>
                    <Button asChild size="menu" className="mi" style={atraso(aberto, 5)}>
                      <Link to={linkDeLogin(pathname + search)} onClick={() => setAberto(false)}>
                        ENTRAR
                      </Link>
                    </Button>
                    <Button asChild size="menu" className="mi" style={atraso(aberto, 6)}>
                      <Link to={linkDeCadastro(pathname + search)} onClick={() => setAberto(false)}>
                        CRIAR CONTA
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
