import { Music } from 'lucide-react'
import { cn } from '@/lib/utils'

/** O quadradinho da música, neutro e igual para todas. */
export function CapaDaMusica({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('mu-capa', className)}>
      <Music size="45%" strokeWidth={1.8} />
    </span>
  )
}
