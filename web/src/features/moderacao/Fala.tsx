import type { ReactNode } from 'react'
import { diaEHora } from '@/lib/datas'

/** O que alguém escreveu na moderação: o título, a hora e o texto com as quebras de linha. */
export function Fala({
  titulo,
  quando,
  children,
}: {
  titulo: ReactNode
  quando: string
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold [overflow-wrap:anywhere]">{titulo}</span>
        <span className="text-[14px] leading-5 text-muted-foreground">{diaEHora(quando)}</span>
      </span>
      <p className="m-0 leading-6 [overflow-wrap:anywhere] whitespace-pre-line">{children}</p>
    </div>
  )
}
