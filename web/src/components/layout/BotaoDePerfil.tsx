import { User } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useUsuario } from '@/lib/api/me'
import { iniciais } from '@/lib/pessoas'
import { linkDeLogin } from '@/lib/rotas'

/** Avatar de quem está logado (leva ao Perfil; nome e nick na dica) ou o "Entrar". */
export function BotaoDePerfil() {
  const { logado, usuario } = useUsuario()
  const { pathname, search } = useLocation()

  if (logado && usuario) {
    const quem = `${usuario.name} (@${usuario.nick})`
    return (
      <Link
        to="/perfil"
        aria-label={`Perfil de ${quem}`}
        title={quem}
        className="menu-perfil flex size-10 items-center justify-center overflow-hidden rounded-full border border-[rgb(var(--tinta-rgb)/0.55)] bg-papiro-escuro text-sm font-semibold text-tinta no-underline"
      >
        {usuario.avatarUrl ? (
          <img src={usuario.avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          iniciais(usuario.name || usuario.nick)
        )}
      </Link>
    )
  }

  return (
    <Link
      to={linkDeLogin(pathname + search)}
      aria-label="Entrar"
      className="menu-perfil flex size-10 items-center justify-center rounded-full border border-current text-inherit"
    >
      <User aria-hidden="true" size={20} strokeWidth={1.6} />
    </Link>
  )
}
