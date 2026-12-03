import { lazy, Suspense } from 'react'

// A ficha (com o react-grid-layout) só é baixada ao abrir uma ficha, fora do pacote principal.
const FichaPage = lazy(() => import('./FichaPage').then((m) => ({ default: m.FichaPage })))

/** A rota da ficha, carregada sob demanda. */
export function FichaSobDemanda() {
  return (
    <Suspense fallback={null}>
      <FichaPage />
    </Suspense>
  )
}
