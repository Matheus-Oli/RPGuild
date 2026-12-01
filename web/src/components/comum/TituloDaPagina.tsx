import type { ReactNode } from 'react'
import FadeContent from '@/components/reactbits/FadeContent'
import { cn } from '@/lib/utils'

/** Título de página: só fade suave (nada de letra por letra). */
export function TituloDaPagina({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <FadeContent trigger="mount" duration={0.9} className={className}>
      <h1
        className={cn(
          'm-0 font-cinzel text-[26px] leading-[34px] font-bold lg:text-[30px] lg:leading-10',
        )}
      >
        {children}
      </h1>
    </FadeContent>
  )
}
