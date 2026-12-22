import {
  AlertTriangle,
  Dices,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { PaginaEmEspera } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { useSair } from '@/lib/api/auth'
import { useUsuario, type Perfil } from '@/lib/api/me'
import { reduzMovimento } from '@/lib/movimento'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'
import { cn } from '@/lib/utils'
import { LinkDeConvite } from '@/features/links-de-convite/LinkDeConvite'
import { SecaoDoPerfil } from './SecaoDoPerfil'
import { SecaoDosDados } from './SecaoDosDados'
import { SecaoEmail } from './SecaoEmail'
import { SecaoPerfilPublico } from './SecaoPerfilPublico'
import { SecaoSenha } from './SecaoSenha'
import { SecaoZonaDePerigo } from './SecaoZonaDePerigo'

const SECOES: { id: string; rotulo: string; icone: LucideIcon }[] = [
  { id: 'perfil', rotulo: 'Perfil público', icone: UserRound },
  { id: 'link', rotulo: 'Link de amizade', icone: Link2 },
  { id: 'email', rotulo: 'E-mail', icone: Mail },
  { id: 'senha', rotulo: 'Senha e segurança', icone: KeyRound },
  { id: 'dados', rotulo: 'Dados e bandeja', icone: Dices },
  { id: 'perigo', rotulo: 'Zona de perigo', icone: AlertTriangle },
]

/** Depois de um clique na navegação, o scroll suave não muda a seção marcada. */
const TRAVA_DO_CLIQUE_MS = 900

/** A seção marcada na navegação: a última cujo topo passou de 45% da tela. */
function useSecaoAtual() {
  const [atual, setAtual] = useState(SECOES[0].id)
  const travadoAte = useRef(0)

  useEffect(() => {
    const espiar = () => {
      if (performance.now() < travadoAte.current) return
      let secao = SECOES[0].id
      for (const { id } of SECOES) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) secao = id
      }
      setAtual(secao)
    }
    window.addEventListener('scroll', espiar, { passive: true })
    return () => window.removeEventListener('scroll', espiar)
  }, [])

  const ir = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({
      behavior: reduzMovimento() ? 'auto' : 'smooth',
      block: 'start',
    })
    travadoAte.current = performance.now() + TRAVA_DO_CLIQUE_MS
    setAtual(id)
  }

  return { atual, ir }
}

function PerfilLogado({ usuario }: { usuario: Perfil }) {
  const sair = useSair()
  const { atual, ir } = useSecaoAtual()

  return (
    <Pagina>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b pb-6">
        <TituloDaPagina>Perfil</TituloDaPagina>
        <Button type="button" variant="perigo" onClick={() => void sair()}>
          <LogOut aria-hidden="true" size={16} strokeWidth={2} /> SAIR
        </Button>
      </div>
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          aria-label="Seções do perfil"
          className="sticky top-[108px] hidden flex-col gap-1 lg:flex"
        >
          {SECOES.map(({ id, rotulo, icone: Icone }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={ir(id)}
              aria-current={atual === id ? 'true' : undefined}
              className={cn(
                'pf-nav flex h-11 items-center gap-2.5 rounded-[14px] px-4 font-semibold no-underline',
                atual === id && 'specular',
              )}
            >
              <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
              {rotulo}
            </a>
          ))}
        </nav>
        <div className="flex min-w-0 flex-col gap-7">
          <SecaoPerfilPublico usuario={usuario} />
          <SecaoDoPerfil
            id="link"
            titulo="Link de amizade"
            subtitulo="Para virar amigo de alguém sem precisar buscar o nick."
          >
            <LinkDeConvite />
          </SecaoDoPerfil>
          <SecaoEmail usuario={usuario} />
          <SecaoSenha key={String(usuario.hasPassword)} usuario={usuario} />
          <SecaoDosDados />
          <SecaoZonaDePerigo key={String(usuario.hasPassword)} usuario={usuario} />
        </div>
      </div>
    </Pagina>
  )
}

/** O Perfil abre sem login; sem conta, mostra o empty state "necessário cadastro". */
export function PerfilPage() {
  const { status, usuario } = useUsuario()

  if (status === 'verificando') return <PaginaEmEspera />
  if (status === 'logado' && usuario) return <PerfilLogado key={usuario.id} usuario={usuario} />

  return (
    <Pagina>
      <div className="mb-6 border-b pb-5 lg:hidden">
        <TituloDaPagina>Perfil</TituloDaPagina>
      </div>
      <EstadoVazio
        titulo="Sua ficha de aventureiro"
        texto="Para ter um perfil, crie sua conta. Leva menos de um minuto."
        acoes={
          <>
            <Button asChild>
              <Link to={linkDeCadastro('/perfil')}>CRIAR CONTA</Link>
            </Button>
            <Button asChild>
              <Link to={linkDeLogin('/perfil')}>ENTRAR</Link>
            </Button>
          </>
        }
      />
    </Pagina>
  )
}
