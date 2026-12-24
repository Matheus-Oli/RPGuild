import { Popover } from 'radix-ui'
import { lazy, Suspense, type ComponentProps, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const PainelDeEmojis = lazy(() => import('./PainelDeEmojis'))

/** O cartão que abre por cima do chat (menu, emojis, lista): fecha com Esc e ao clicar fora. */
export function Flutuante({ className, ...props }: ComponentProps<typeof Popover.Content>) {
  return (
    <Popover.Portal>
      <Popover.Content
        sideOffset={6}
        collisionPadding={8}
        className={cn('ms-flutua', className)}
        {...props}
      />
    </Popover.Portal>
  )
}

export function Emojis({ aoEscolher }: { aoEscolher: (emoji: string) => void }) {
  return (
    <Suspense fallback={<div className="ms-emojis" aria-busy="true" />}>
      <PainelDeEmojis aoEscolher={aoEscolher} />
    </Suspense>
  )
}

interface ItemDoMenuProps extends ComponentProps<'button'> {
  icone: LucideIcon
  children: ReactNode
}

/** Uma linha dos menus do chat. */
export function ItemDoMenu({ icone: Icone, children, className, ...props }: ItemDoMenuProps) {
  return (
    <button type="button" className={cn('ms-item-menu', className)} {...props}>
      <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
      <span>{children}</span>
    </button>
  )
}
