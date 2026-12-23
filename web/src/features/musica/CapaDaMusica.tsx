import { Music } from 'lucide-react'
import { cn } from '@/lib/utils'

const CORES = ['azul-escuro', 'vinho', 'terracota', 'ouro', 'verde', 'azul'] as const

/** O quadradinho da música: uma cor da paleta, sempre a mesma para a mesma música. */
export function CapaDaMusica({ id, className }: { id: string; className?: string }) {
  const soma = [...id].reduce((s, letra) => s + letra.charCodeAt(0), 0)
  const cor = `var(--${CORES[soma % CORES.length]}-rgb)`
  return (
    <span
      aria-hidden="true"
      className={cn('mu-capa', className)}
      style={{ background: `linear-gradient(135deg, rgb(${cor} / 0.95), rgb(${cor} / 0.6))` }}
    >
      <Music size="45%" strokeWidth={1.8} />
    </span>
  )
}
