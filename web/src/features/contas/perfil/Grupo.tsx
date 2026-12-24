import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Um card menor do Perfil (Preferências, Conta, Convite, Sobre o site). */
export function Grupo({
  titulo,
  className,
  tour,
  children,
}: {
  titulo: string
  className?: string
  /** O `data-tour` do card, quando um passo do tour o destaca. */
  tour?: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={titulo}
      data-tour={tour}
      className={cn('rounded-[18px] border bg-papiro p-5 lg:px-6', className)}
    >
      <h2 className="m-0 mb-2 font-cinzel text-[19px] leading-7 font-bold">{titulo}</h2>
      {children}
    </section>
  )
}
