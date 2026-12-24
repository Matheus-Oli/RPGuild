import { X, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Uma parte do Modo sessão: o cabeçalho com o nome, as ações e o X que esconde, e o conteúdo. */
export function Painel({
  icone: Icone,
  titulo,
  acoes,
  aoEsconder,
  className,
  children,
}: {
  icone: LucideIcon
  titulo: string
  acoes?: ReactNode
  aoEsconder: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn('ss-painel', className)} aria-label={titulo}>
      <header className="ss-painel-cab">
        <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
        <h2 title={titulo}>{titulo}</h2>
        {acoes}
        <button
          type="button"
          className="ss-icone"
          aria-label={`Esconder: ${titulo}`}
          title="Esconder"
          onClick={aoEsconder}
        >
          <X aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
      </header>
      {children}
    </section>
  )
}
