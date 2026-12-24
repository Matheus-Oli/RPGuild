import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { useCampanhasAoVivo } from '@/lib/api/campanhas'
import { renovarSessao } from '@/lib/api/client'
import { useConversasAoVivo } from '@/lib/api/conversas'
import { useUsuario } from '@/lib/api/me'
import { useNotificacoesAoVivo } from '@/lib/api/notificacoes'
import { ehServidorForaDoAr, isApiError } from '@/lib/api/problem'
import { useSessao } from '@/lib/api/session'
import { useTabernaAoVivo } from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'
import { useAvisosEmDia } from '@/lib/avisosNoAparelho'
import { aoServidorVoltar, useServidor } from '@/lib/servidor'
import { useConexaoDoSininho } from '@/lib/tempo-real/sininho'

function criarQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: (falhas, erro) => {
          // 4xx não melhora tentando de novo, menos o 429 (muitos pedidos), que passa em segundos
          if (isApiError(erro) && erro.status < 500 && erro.status !== 429) return false
          return falhas < 2
        },
      },
    },
  })
}

/** Depois disso, segue sem login (ex.: uma extensão do navegador bloqueia só o refresh). */
const TENTATIVAS_DE_RESTAURAR = 5
/** Espera para tentar de novo quando a API recusa por excesso de pedidos (429). */
const ESPERA_DO_LIMITE_MS = 3000

/**
 * Ao abrir o site, tenta restaurar a sessão pelo cookie de refresh. Se a API estiver fora do ar, a
 * sessão continua `verificando` e tenta de novo quando ela voltar.
 */
function RestaurarSessao() {
  useEffect(() => {
    let falhas = 0
    let espera = 0
    const restaurar = () => {
      if (useSessao.getState().status !== 'verificando') return
      renovarSessao().catch((erro: unknown) => {
        falhas += 1
        if (falhas >= TENTATIVAS_DE_RESTAURAR) useSessao.getState().sair()
        // No limite de pedidos o servidor está no ar: ninguém avisa que ele "voltou".
        else if (isApiError(erro) && erro.status === 429)
          espera = window.setTimeout(restaurar, ESPERA_DO_LIMITE_MS)
      })
    }
    restaurar()
    const parar = aoServidorVoltar(restaurar)
    return () => {
      parar()
      window.clearTimeout(espera)
    }
  }, [])
  return null
}

/** A API voltou: avisa e busca de novo o que falhou enquanto ela estava fora. */
function VoltaDoServidor() {
  const queryClient = useQueryClient()
  useEffect(
    () =>
      aoServidorVoltar(() => {
        void queryClient.invalidateQueries({
          predicate: ({ state }) =>
            state.status === 'error' &&
            (ehServidorForaDoAr(state.error) || !isApiError(state.error)),
        })
      }),
    [queryClient],
  )
  useEffect(
    () =>
      useServidor.subscribe((agora, antes) => {
        if (antes.motivo && !agora.motivo) avisar('O servidor voltou.')
      }),
    [],
  )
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
  useAvisosEmDia(useUsuario().usuario?.id)
  return null
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(criarQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <RestaurarSessao />
      <VoltaDoServidor />
      <TempoReal />
      {children}
    </QueryClientProvider>
  )
}
