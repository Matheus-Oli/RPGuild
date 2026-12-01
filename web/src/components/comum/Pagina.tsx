import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Pagina({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={cn(
        'mx-auto box-border w-full max-w-[1200px] flex-auto px-4 pt-5 pb-14 lg:px-8 lg:pt-12 lg:pb-24',
        className,
      )}
    >
      {children}
    </main>
  )
}
