import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { useCampanhasAoVivo } from '@/lib/api/campanhas'
import { renovarSessao } from '@/lib/api/client'
import { useConversasAoVivo } from '@/lib/api/conversas'
import { useNotificacoesAoVivo } from '@/lib/api/notificacoes'
import { isApiError } from '@/lib/api/problem'
import { useTabernaAoVivo } from '@/lib/api/taberna'
import { useConexaoDoSininho } from '@/lib/tempo-real/sininho'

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

/**
 * A conexão de tempo real (NotificationHub), aberta enquanto a pessoa está logada, e quem ouve
 * os eventos fora das telas (o sininho, as conversas, as listas da Taberna e a grade de campanhas no cache).
 */
function TempoReal() {
  useConexaoDoSininho()
  useNotificacoesAoVivo()
  useConversasAoVivo()
  useTabernaAoVivo()
  useCampanhasAoVivo()
  return null
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(criarQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <RestaurarSessao />
      <TempoReal />
      {children}
    </QueryClientProvider>
  )
}
