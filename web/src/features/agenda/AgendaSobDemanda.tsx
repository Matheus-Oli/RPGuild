import { lazy, Suspense } from 'react'

// O FullCalendar só é baixado ao abrir a Agenda, fora do pacote principal.
const AgendaPage = lazy(() => import('./AgendaPage').then((m) => ({ default: m.AgendaPage })))

/** A rota da Agenda, carregada sob demanda. */
export function AgendaSobDemanda() {
  return (
    <Suspense fallback={null}>
      <AgendaPage />
    </Suspense>
  )
}
