import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { cn } from '@/lib/utils'

interface LinkDaPessoaProps extends Omit<ComponentProps<typeof Link>, 'to'> {
  /** Vazio quando a conta foi excluída: fica só o conteúdo, sem link. */
  nick: string | null
  /** O link é a foto, ao lado do nome que já leva ao mesmo lugar: sai do Tab e dos leitores de tela. */
  foto?: boolean
}

/** Onde aparece alguém, a foto e o nome abrem o perfil dessa pessoa (no próprio nick, o Meu perfil). */
export function LinkDaPessoa({ nick, foto, className, children, ...props }: LinkDaPessoaProps) {
  const classe = cn('lk-pessoa', foto && 'lk-foto', className)
  if (!nick) return <span className={classe}>{children}</span>
  return (
    <Link
      to={linkDoPerfil(nick)}
      draggable={false}
      className={classe}
      {...(foto && { tabIndex: -1, 'aria-hidden': true })}
      {...props}
    >
      {children}
    </Link>
  )
}
