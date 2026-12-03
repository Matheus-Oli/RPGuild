import { lazy, Suspense } from 'react'

// O editor (TipTap) só é baixado ao abrir um documento, fora do pacote principal.
const DocumentoPage = lazy(() =>
  import('./DocumentoPage').then((m) => ({ default: m.DocumentoPage })),
)

/** A rota do documento, carregada sob demanda. */
export function DocumentoSobDemanda() {
  return (
    <Suspense fallback={null}>
      <DocumentoPage />
    </Suspense>
  )
}
