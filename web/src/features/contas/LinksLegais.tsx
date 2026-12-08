import { Link } from 'react-router'
import { cn } from '@/lib/utils'

const LINK = 'text-muted-foreground underline underline-offset-2'

/**
 * Linha discreta abaixo dos formulários de conta. No cadastro (`concordancia`), a frase de aceite
 * dos Termos e da Política de Privacidade; no login, só os dois links.
 */
export function LinksLegais({
  concordancia = false,
  className,
}: {
  concordancia?: boolean
  className?: string
}) {
  return (
    <p className={cn('m-0 text-center text-sm leading-5 text-muted-foreground', className)}>
      {concordancia ? (
        <>
          Ao criar sua conta você concorda com os{' '}
          <Link to="/termos" className={LINK}>
            Termos
          </Link>{' '}
          e a{' '}
          <Link to="/privacidade" className={LINK}>
            Política de Privacidade
          </Link>
          .
        </>
      ) : (
        <>
          <Link to="/termos" className={LINK}>
            Termos
          </Link>
          <span aria-hidden="true"> · </span>
          <Link to="/privacidade" className={LINK}>
            Privacidade
          </Link>
        </>
      )}
    </p>
  )
}
