import { lazy, Suspense } from 'react'
import { reduzMovimento } from '@/lib/movimento'
import { usePerto } from './usePerto'

// three.js só é baixado quando o globo chega perto da tela.
const GloboDaVoz = lazy(() => import('./GloboDaVoz'))

/** Chamada de voz, na Início: um globo de papel antigo com a mesa espalhada pelo mundo. */
export function MesaNoMundo() {
  const [ref, perto] = usePerto<HTMLDivElement>()
  return (
    <div ref={ref} className="vis-in globo" aria-hidden="true">
      {perto && (
        <Suspense fallback={null}>
          <GloboDaVoz parado={reduzMovimento()} />
        </Suspense>
      )}
    </div>
  )
}
