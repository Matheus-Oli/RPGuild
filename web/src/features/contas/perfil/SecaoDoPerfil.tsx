import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SecaoDoPerfilProps {
  id: string
  titulo: string
  subtitulo: string
  perigo?: boolean
  children: ReactNode
}

/** Card de uma seção do Perfil (Perfil público, E-mail, Senha e segurança, Zona de perigo). */
export function SecaoDoPerfil({ id, titulo, subtitulo, perigo, children }: SecaoDoPerfilProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={cn(
        'flex scroll-mt-[110px] flex-col gap-5 rounded-[18px] border bg-papiro p-5 lg:p-7',
        perigo && 'border-[rgb(var(--vinho-rgb)/0.45)]',
      )}
    >
      <div className="flex flex-col gap-1">
        <h2
          id={`${id}-titulo`}
          className={cn('m-0 font-cinzel text-[21px] leading-7 font-bold', perigo && 'text-vinho')}
        >
          {titulo}
        </h2>
        <span className="text-[15px] leading-5 text-muted-foreground">{subtitulo}</span>
      </div>
      {children}
    </section>
  )
}
