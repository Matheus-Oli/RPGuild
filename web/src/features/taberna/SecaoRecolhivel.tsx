import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SecaoRecolhivelProps {
  id: string
  titulo: string
  /** Quantos itens a lista tem; sem número enquanto carrega. */
  total?: number
  aberta: boolean
  onAlternar: () => void
  /** Atraso da entrada da seção, em ms (as seções entram uma depois da outra). */
  atraso: number
  children: ReactNode
}

/** Seção da Taberna que abre e fecha pelo título ("Pedidos recebidos (2)"). */
export function SecaoRecolhivel({
  id,
  titulo,
  total,
  aberta,
  onAlternar,
  atraso,
  children,
}: SecaoRecolhivelProps) {
  return (
    <section className="tb-secao min-w-0" style={{ animationDelay: `${atraso}ms` }}>
      <h2 className="m-0 font-cinzel text-[21px] leading-7 font-bold">
        <button
          type="button"
          className="tb-cab"
          onClick={onAlternar}
          aria-expanded={aberta}
          aria-controls={id}
        >
          {titulo}
          {total !== undefined && (
            <span className="text-muted-foreground tabular-nums">({total})</span>
          )}
          <span className={cn('tb-seta', aberta && 'aberta')} aria-hidden="true">
            <ChevronDown size={20} strokeWidth={1.8} />
          </span>
        </button>
      </h2>
      <div id={id} className={cn('tb-sanfona', aberta && 'aberta')} inert={!aberta}>
        <div>
          <ul className="m-0 list-none overflow-hidden rounded-[18px] border border-b-0 bg-papiro p-0">
            {children}
          </ul>
        </div>
      </div>
    </section>
  )
}
