import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { useEffect } from 'react'
import { avisar } from '@/lib/avisos'
import { useEventoDoSininho, type Notificacao } from '@/lib/tempo-real/sininho'
import { api } from './client'
import { useMensagensNaoLidas } from './conversas'
import { ERRO_DE_CONEXAO } from './formulario'
import { isApiError } from './problem'
import { useSessao } from './session'

/** Uma página do `GET /api/notifications`. */
export interface PaginaDeNotificacoes {
  items: Notificacao[]
  nextCursor: string | null
}

type ListaEmCache = InfiniteData<PaginaDeNotificacoes, string | null>

/** Itens por página do painel. */
const POR_PAGINA = 20

export const chaveDasNotificacoes = ['notificacoes'] as const
export const chaveDaContagem = [...chaveDasNotificacoes, 'nao-lidas'] as const
export const chaveDaLista = [...chaveDasNotificacoes, 'lista'] as const

/** Total de não lidas (0 deslogado). Depois do primeiro GET, quem atualiza é o `UnreadCount`. */
export function useNaoLidas(): number {
  const logado = useSessao((s) => s.status === 'logado')
  const contagem = useQuery({
    queryKey: chaveDaContagem,
    queryFn: ({ signal }) =>
      api<{ total: number }>('/api/notifications/unread-count', { signal }).then((r) => r.total),
    enabled: logado,
    // Se a conexão caiu e perdeu algum evento, ao voltar para a janela busca de novo.
    refetchOnWindowFocus: true,
  })
  return logado ? (contagem.data ?? 0) : 0
}

/**
 * As não lidas do painel, as mais novas primeiro, em páginas pelo `nextCursor`. Só busca depois
 * que o painel abre (`ativo`); daí em diante, o tempo real mantém o cache em dia.
 */
export function useNotificacoes(ativo: boolean) {
  const logado = useSessao((s) => s.status === 'logado')
  return useInfiniteQuery({
    queryKey: chaveDaLista,
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ unread: 'true', limit: String(POR_PAGINA) })
      if (pageParam) query.set('cursor', pageParam)
      return api<PaginaDeNotificacoes>(`/api/notifications?${query}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    enabled: logado && ativo,
    refetchOnWindowFocus: true,
  })
}

export function marcarComoLida(id: string): Promise<void> {
  return api<void>(`/api/notifications/${id}/read`, { method: 'POST' })
}

export function marcarTodasComoLidas(): Promise<void> {
  return api<void>('/api/notifications/read-all', { method: 'POST' })
}

export function apagarNotificacao(id: string): Promise<void> {
  return api<void>(`/api/notifications/${id}`, { method: 'DELETE' })
}

/** Mexe na lista em cache (se o painel já abriu alguma vez). */
function mexerNaLista(
  queryClient: QueryClient,
  mudar: (paginas: PaginaDeNotificacoes[]) => PaginaDeNotificacoes[],
) {
  queryClient.setQueryData<ListaEmCache>(chaveDaLista, (antes) =>
    antes ? { ...antes, pages: mudar(antes.pages) } : antes,
  )
}

/** Tira da lista; devolve se ela estava lá. */
function tirarDaLista(queryClient: QueryClient, id: string): boolean {
  let estava = false
  mexerNaLista(queryClient, (paginas) =>
    paginas.map((p) => {
      if (!p.items.some((n) => n.id === id)) return p
      estava = true
      return { ...p, items: p.items.filter((n) => n.id !== id) }
    }),
  )
  return estava
}

function porNoTopo(queryClient: QueryClient, notificacao: Notificacao) {
  mexerNaLista(queryClient, (paginas) => {
    if (paginas.some((p) => p.items.some((n) => n.id === notificacao.id))) return paginas
    const [primeira, ...resto] = paginas
    if (!primeira) return paginas
    return [{ ...primeira, items: [notificacao, ...primeira.items] }, ...resto]
  })
}

function esvaziarLista(queryClient: QueryClient) {
  queryClient.setQueryData<ListaEmCache>(chaveDaLista, (antes) =>
    antes ? { pages: [{ items: [], nextCursor: null }], pageParams: [null] } : antes,
  )
}

function mudarContagem(queryClient: QueryClient, mudar: (total: number) => number) {
  queryClient.setQueryData<number>(chaveDaContagem, (antes) =>
    antes === undefined ? antes : Math.max(0, mudar(antes)),
  )
}

/** Erro numa ação do sininho: o aviso em vinho, e busca tudo de novo. */
function falhou(queryClient: QueryClient, erro: unknown) {
  // 404: a notificação já não existe (lida ou apagada em outra aba); o tempo real já tirou.
  if (isApiError(erro) && erro.status === 404) return
  const texto = isApiError(erro)
    ? (erro.problem.detail ?? erro.problem.title ?? ERRO_DE_CONEXAO)
    : ERRO_DE_CONEXAO
  avisar(texto, 'erro')
  void queryClient.invalidateQueries({ queryKey: chaveDasNotificacoes })
}

/** Ler, ler todas e apagar: a lista e o contador mudam na hora, antes da resposta da API. */
export function useAcoesDasNotificacoes() {
  const queryClient = useQueryClient()

  const ler = (notificacao: Notificacao) => {
    if (tirarDaLista(queryClient, notificacao.id) && !notificacao.isRead) {
      mudarContagem(queryClient, (t) => t - 1)
    }
    marcarComoLida(notificacao.id).catch((erro: unknown) => falhou(queryClient, erro))
  }

  const lerTodas = () => {
    esvaziarLista(queryClient)
    mudarContagem(queryClient, () => 0)
    marcarTodasComoLidas().catch((erro: unknown) => falhou(queryClient, erro))
  }

  const apagar = (notificacao: Notificacao) => {
    if (tirarDaLista(queryClient, notificacao.id) && !notificacao.isRead) {
      mudarContagem(queryClient, (t) => t - 1)
    }
    apagarNotificacao(notificacao.id).catch((erro: unknown) => falhou(queryClient, erro))
  }

  return { ler, lerTodas, apagar }
}

const TITULO_COM_CONTADOR = /^\(\d+\)\s*/

/**
 * O sininho em tempo real, montado nos providers: o contador (também no título da aba, "(3)
 * RPGuild", somado às mensagens privadas não lidas) e a lista em cache. Ler ou apagar numa aba tira a notificação das outras.
 */
export function useNotificacoesAoVivo() {
  const queryClient = useQueryClient()
  const naoLidas = useNaoLidas()
  const total = naoLidas + useMensagensNaoLidas()

  useEventoDoSininho('UnreadCount', ({ total }) => {
    queryClient.setQueryData<number>(chaveDaContagem, total)
  })
  useEventoDoSininho('NotificationCreated', (notificacao) => {
    if (notificacao.isRead) return
    mudarContagem(queryClient, (t) => t + 1)
    porNoTopo(queryClient, notificacao)
  })
  useEventoDoSininho('NotificationRead', ({ id }) => {
    tirarDaLista(queryClient, id)
  })
  useEventoDoSininho('NotificationDeleted', ({ id }) => {
    tirarDaLista(queryClient, id)
  })
  useEventoDoSininho('NotificationsReadAll', () => {
    esvaziarLista(queryClient)
  })

  useEffect(() => {
    const base = document.title.replace(TITULO_COM_CONTADOR, '')
    document.title = total > 0 ? `(${total}) ${base}` : base
  }, [total])
}
