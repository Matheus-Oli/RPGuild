import { User } from 'lucide-react'
import { Link } from 'react-router'
import { useUsuario } from '@/lib/api/me'

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  const letras =
    partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : (partes[0] ?? '?').slice(0, 2)
  return letras.toUpperCase()
}

/** Avatar de quem está logado (leva ao Perfil) ou o "Entrar". */
export function BotaoDePerfil() {
  const { logado, usuario } = useUsuario()

  if (logado && usuario) {
    return (
      <Link
        to="/perfil"
        aria-label="Perfil"
        className="menu-perfil flex size-10 items-center justify-center overflow-hidden rounded-full border border-[rgb(18_18_18/0.55)] bg-papiro-escuro text-sm font-semibold text-tinta no-underline"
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
      to="/login"
      aria-label="Entrar"
      className="menu-perfil flex size-10 items-center justify-center rounded-full border border-current text-inherit"
    >
      <User aria-hidden="true" size={20} strokeWidth={1.6} />
    </Link>
  )
}
