import { ChevronDown, Hourglass } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ancoraDaSecao, type IdDaSecao } from './secoes'

interface SecaoProps {
  id: IdDaSecao
  titulo: string
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
  /** Ao lado do título ("4 na mesa"). */
  info?: ReactNode
  /** À direita do cabeçalho (CONVIDAR, EDITAR). */
  acoes?: ReactNode
  children: ReactNode
}

/** Seção da página da campanha que abre e fecha pelo título. */
export function Secao({ id, titulo, aberta, onAlternar, info, acoes, children }: SecaoProps) {
  const corpo = `corpo-${id}`
  return (
    <section id={ancoraDaSecao(id)} className="sec camp-entra" data-tour={`campanha-${id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="m-0 font-cinzel text-[21px] leading-7 font-bold max-lg:text-[19px] max-lg:leading-[26px]">
            <button
              type="button"
              className="sec-cab"
              onClick={() => onAlternar(id)}
              aria-expanded={aberta}
              aria-controls={corpo}
            >
              <span className={cn('sec-seta', aberta && 'aberta')} aria-hidden="true">
                <ChevronDown size={20} strokeWidth={1.8} />
              </span>
              {titulo}
            </button>
          </h2>
          {info && <span className="text-muted-foreground tabular-nums">{info}</span>}
        </div>
        {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
      </div>
      <div id={corpo} className={cn('sec-corpo', aberta && 'aberta')} inert={!aberta}>
        <div>
          <div className="sec-corpo-in flex flex-col gap-4">{children}</div>
        </div>
      </div>
    </section>
  )
}

/** Conteúdo das seções que ainda não chegaram. */
export function EmBreve({ texto }: { texto: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[18px] border border-dashed border-[rgb(var(--tinta-rgb)/0.35)] bg-papiro px-5 py-4 text-muted-foreground">
      <Hourglass aria-hidden="true" size={20} strokeWidth={1.6} className="flex-none" />
      <span>
        <b className="text-tinta">Em breve.</b> {texto}
      </span>
    </div>
  )
}
