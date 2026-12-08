import { ScrollArea } from 'radix-ui'
import type { ReactNode, Ref } from 'react'
import { cn } from '@/lib/utils'

interface AreaDeRolagemProps {
  children: ReactNode
  /** No Root: é ele que ocupa o lugar do antigo elemento com `overflow` no layout. */
  className?: string
  /** Na Viewport (a que rola de verdade). */
  classNameDaViewport?: string
  orientacao?: 'vertical' | 'horizontal' | 'ambas'
  /** A Viewport: quem precisa de `scrollTo` ou de `root` num IntersectionObserver usa esta ref. */
  ref?: Ref<HTMLDivElement>
  /** Rótulo da Viewport para leitores de tela (ela recebe foco para rolar pelo teclado). */
  rotulo?: string
}

/**
 * Rolagem com a barra fina do tema (`rolagem.css`), em cima do ScrollArea do Radix: a barra aparece
 * ao passar o mouse ou rolar e some logo depois. No toque, a rolagem continua a nativa. A Viewport
 * recebe foco (setas e Page Up/Down rolam mesmo sem nada focável dentro).
 */
export function AreaDeRolagem({
  children,
  className,
  classNameDaViewport,
  orientacao = 'vertical',
  ref,
  rotulo,
}: AreaDeRolagemProps) {
  const vertical = orientacao !== 'horizontal'
  const horizontal = orientacao !== 'vertical'
  return (
    <ScrollArea.Root type="hover" scrollHideDelay={600} className={cn('ar', className)}>
      <ScrollArea.Viewport
        ref={ref}
        tabIndex={0}
        aria-label={rotulo}
        className={cn('ar-viewport', classNameDaViewport)}
      >
        {children}
      </ScrollArea.Viewport>
      {vertical && (
        <ScrollArea.Scrollbar orientation="vertical" className="ar-barra">
          <ScrollArea.Thumb className="ar-polegar" />
        </ScrollArea.Scrollbar>
      )}
      {horizontal && (
        <ScrollArea.Scrollbar orientation="horizontal" className="ar-barra">
          <ScrollArea.Thumb className="ar-polegar" />
        </ScrollArea.Scrollbar>
      )}
      {vertical && horizontal && <ScrollArea.Corner />}
    </ScrollArea.Root>
  )
}
