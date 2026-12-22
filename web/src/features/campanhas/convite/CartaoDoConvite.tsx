import { Mail } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { FundoDaCampanha } from '../comum'

type Tom = 'azul' | 'vinho' | 'neutro'

/** Caixa de resposta do convite (entrou, recusado, outra pessoa, entre para responder). */
export function Resposta({
  tom,
  icone,
  titulo,
  children,
}: {
  tom: Tom
  icone: ReactNode
  titulo: string
  children: ReactNode
}) {
  return (
    <div
      role="status"
      className={cn(
        'cv-resposta flex items-center gap-3 rounded-[14px] px-4 py-3.5',
        tom === 'azul' && 'bg-[rgb(var(--azul-escuro-rgb)/0.1)] text-azul-escuro',
        tom === 'vinho' && 'bg-[rgb(var(--vinho-rgb)/0.08)] text-vinho',
        tom === 'neutro' && 'border text-muted-foreground',
      )}
    >
      <span
        className={cn(
          'flex size-9 flex-none items-center justify-center rounded-full',
          tom === 'azul' && 'bg-azul-escuro text-papiro',
          tom === 'vinho' && 'bg-vinho text-papiro',
          tom === 'neutro' && 'bg-[rgb(var(--tinta-rgb)/0.08)] text-tinta',
        )}
      >
        {icone}
      </span>
      <span>
        <b className="text-[inherit]">{titulo}</b>
        <br />
        <span className="text-muted-foreground">{children}</span>
      </span>
    </div>
  )
}

/** O cartão do convite: imagem, selo, título e o conteúdo de cada estado. */
export function Cartao({
  imagem,
  selo = 'CONVITE PARA CAMPANHA',
  titulo,
  children,
}: {
  imagem: string | null
  selo?: string
  titulo: ReactNode
  children: ReactNode
}) {
  return (
    <article className="camp-entra mx-auto w-full max-w-[680px] overflow-hidden rounded-[18px] border bg-papiro">
      <FundoDaCampanha url={imagem} className="relative h-[220px] max-lg:h-[160px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--tinta-rgb)/0)_30%,rgb(var(--tinta-rgb)/0.55)_100%)]"
        />
        <span className="absolute bottom-4 left-5 inline-flex h-7 items-center gap-1.5 rounded-full bg-[rgb(var(--papiro-rgb)/0.92)] px-3 text-[13px] font-bold tracking-[0.04em] text-vinho">
          <Mail aria-hidden="true" size={14} strokeWidth={2} />
          {selo}
        </span>
      </FundoDaCampanha>
      <div className="flex flex-col gap-[18px] px-8 pt-7 pb-8 max-lg:px-5 max-lg:pt-5 max-lg:pb-6">
        {titulo}
        {children}
      </div>
    </article>
  )
}

export const Botoes = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-2.5 [&>*]:flex-[1_1_0]">{children}</div>
)
