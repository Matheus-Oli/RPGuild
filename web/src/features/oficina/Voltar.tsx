import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

export function Voltar({ para, children }: { para: string; children: ReactNode }) {
  return (
    <Link
      to={para}
      className="inline-flex max-w-full items-center gap-1.5 self-start font-semibold text-azul-escuro no-underline"
    >
      <ArrowLeft aria-hidden="true" size={16} strokeWidth={2} className="flex-none" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </Link>
  )
}
