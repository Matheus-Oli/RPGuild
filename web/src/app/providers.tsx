import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { renovarSessao } from '@/lib/api/client'
import { isApiError } from '@/lib/api/problem'

function criarQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: (falhas, erro) => {
          // 4xx não melhora tentando de novo
          if (isApiError(erro) && erro.status < 500) return false
          return falhas < 2
        },
      },
    },
  })
}

/** Ao abrir o site, tenta restaurar a sessão pelo cookie de refresh. */
function RestaurarSessao() {
  useEffect(() => {
    void renovarSessao()
  }, [])
  return null
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(criarQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <RestaurarSessao />
      {children}
    </QueryClientProvider>
  )
}
