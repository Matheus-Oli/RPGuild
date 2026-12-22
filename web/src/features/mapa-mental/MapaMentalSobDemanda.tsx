import { lazy, Suspense } from 'react'

// O Mind Elixir só é baixado ao abrir um mapa mental, fora do pacote principal.
const MapaMentalPage = lazy(() =>
  import('./MapaMentalPage').then((m) => ({ default: m.MapaMentalPage })),
)

/** A rota do mapa mental, carregada sob demanda. */
export function MapaMentalSobDemanda() {
  return (
    <Suspense fallback={null}>
      <MapaMentalPage />
    </Suspense>
  )
}
