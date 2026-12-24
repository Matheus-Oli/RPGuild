import { Link, useLocation } from 'react-router'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import FadeContent from '@/components/reactbits/FadeContent'
import { TextoEmTrechos } from '@/components/comum/TextoEmTrechos'
import { useSair } from '@/lib/api/auth'
import { useUsuario } from '@/lib/api/me'
import { linkDeLogin } from '@/lib/rotas'
import { ABAS } from './navegacao'

/** Marca grande do rodapé: aparece com fade; as letras sobem perto do mouse (`.marca` no layout.css). */
function Marca() {
  return (
    <FadeContent
      duration={1.25}
      threshold={0.05}
      aria-label="RPGuild"
      className="marca mx-auto mt-11 h-[0.74em] max-w-[1200px] text-center font-display text-[58px] leading-none font-bold tracking-[0.02em] whitespace-nowrap [clip-path:inset(-0.3em_0_0)] lg:mt-14 lg:text-[clamp(96px,15.5vw,236px)]"
    >
      <TextoEmTrechos trechos={[{ texto: 'RPGUILD' }]} classeDaLetra="letra" />
    </FadeContent>
  )
}

export function Rodape() {
  const { logado } = useUsuario()
  const sair = useSair()
  const { pathname, search } = useLocation()

  return (
    <footer className="rodape-do-site relative overflow-hidden bg-escuro px-5 pt-14 pb-6 text-claro lg:px-10 lg:pt-[72px] lg:pb-7">
      <AnimatedContent
        stagger={0.08}
        distance={60}
        duration={0.8}
        ease="power2.out"
        threshold={0.05}
        className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))] lg:gap-8"
      >
        <div className="col-span-full flex max-w-[340px] flex-col gap-5 lg:col-span-1">
          <p className="m-0 text-lg leading-7 text-claro">
            Todas as suas mesas, com fichas, dados, voz, música e os seus amigos por perto!
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-display text-base font-bold text-claro">Mesa</span>
          {ABAS.slice(1).map((aba) => (
            <Link key={aba.para} to={aba.para} className="rodape-link">
              {aba.rotulo}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-display text-base font-bold text-claro">Conta</span>
          <Link to="/perfil" className="rodape-link">
            Perfil
          </Link>
          {logado ? (
            <button
              type="button"
              onClick={() => void sair()}
              className="rodape-link cursor-pointer border-0 bg-transparent p-0 text-left font-[inherit] text-[length:inherit]"
            >
              Sair
            </button>
          ) : (
            <Link to={linkDeLogin(pathname + search)} className="rodape-link">
              Entrar
            </Link>
          )}
        </div>
      </AnimatedContent>

      <Marca />

      <div className="mx-auto flex max-w-[1200px] flex-col gap-2 border-t border-[rgb(var(--claro-rgb)/0.18)] pt-5 text-sm leading-[22px] text-[rgb(var(--claro-rgb)/0.62)] lg:flex-row lg:flex-wrap lg:justify-between lg:gap-3 lg:text-[15px]">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <span>© 2026 RPGuild</span>
          <Link to="/privacidade" className="rodape-link">
            Privacidade
          </Link>
          <Link to="/termos" className="rodape-link">
            Termos
          </Link>
        </span>
        <span className="max-w-[640px] lg:text-right">
          Conteúdo do SRD 5.2.1 / SRD 5.1 (CC-BY 4.0).{' '}
          <Link to="/creditos" className="rodape-link underline underline-offset-2">
            Ver Créditos
          </Link>
          .
        </span>
      </div>
    </footer>
  )
}
