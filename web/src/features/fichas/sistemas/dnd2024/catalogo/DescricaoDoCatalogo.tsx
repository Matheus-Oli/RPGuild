import { lazy, Suspense } from 'react'
import { cn } from '@/lib/utils'

const Markdown = lazy(() => import('./Markdown'))

/** A descrição completa de um registro, com o markdown carregado só quando aparece. */
export function DescricaoDoCatalogo({ texto, className }: { texto?: string; className?: string }) {
  if (!texto) return null
  return (
    <div className={cn('ct-md', className)}>
      <Suspense fallback={<p className="fx-pq">Carregando a descrição…</p>}>
        <Markdown texto={texto} />
      </Suspense>
    </div>
  )
}
