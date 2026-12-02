import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr'
import { useEffect, useRef } from 'react'
import { API_URL } from '@/lib/api/config'
import { useSessao } from '@/lib/api/session'
import { esperaDaTentativa, tokenAtual } from './comum'

/** Item do sininho, no mesmo formato do `GET /api/notifications`. */
export interface Notificacao {
  id: string
  /** Tipo em snake_case (`friend_request_received`...). */
  type: string
  data: Record<string, unknown>
  isRead: boolean
  createdAt: string
}

/** Os eventos que o `NotificationHub` empurra, com o payload de cada um. */
export interface EventosDoSininho {
  NotificationCreated: Notificacao
  UnreadCount: { total: number }
  NotificationRead: { id: string }
  NotificationsReadAll: Record<string, never>
  NotificationDeleted: { id: string }
}

export type NomeDoEvento = keyof EventosDoSininho

const EVENTOS: NomeDoEvento[] = [
  'NotificationCreated',
  'UnreadCount',
  'NotificationRead',
  'NotificationsReadAll',
  'NotificationDeleted',
]

type Ouvinte = (payload: never) => void
const ouvintes = new Map<NomeDoEvento, Set<Ouvinte>>()

let conexao: HubConnection | null = null
let novaTentativa = 0

/** Falha de conexão não quebra a tela: só aparece no console em desenvolvimento. */
function logar(mensagem: string, erro?: unknown) {
  if (import.meta.env.DEV) console.warn(`[sininho] ${mensagem}`, erro ?? '')
}

function criarConexao(): HubConnection {
  const nova = new HubConnectionBuilder()
    .withUrl(`${API_URL}/hubs/notifications`, { accessTokenFactory: tokenAtual })
    .withAutomaticReconnect({
      nextRetryDelayInMilliseconds: ({ previousRetryCount }) =>
        esperaDaTentativa(previousRetryCount),
    })
    .configureLogging(import.meta.env.DEV ? LogLevel.Warning : LogLevel.None)
    .build()

  for (const nome of EVENTOS) {
    nova.on(nome, (payload: never) => {
      ouvintes.get(nome)?.forEach((ouvir) => {
        try {
          ouvir(payload)
        } catch (erro) {
          logar(`ouvinte de ${nome} falhou`, erro)
        }
      })
    })
  }
  return nova
}

async function iniciar(alvo: HubConnection, tentativa = 0): Promise<void> {
  try {
    await alvo.start()
  } catch (erro) {
    // Se a conexão foi trocada ou fechada no meio (logout, token novo), não tenta de novo.
    if (conexao !== alvo) return
    logar('não conectou; tentando de novo', erro)
    novaTentativa = window.setTimeout(
      () => void iniciar(alvo, tentativa + 1),
      esperaDaTentativa(tentativa + 1),
    )
  }
}

/** Abre a conexão (ou troca a atual por uma nova, com o token novo). */
function conectar() {
  desconectar()
  conexao = criarConexao()
  void iniciar(conexao)
}

/** Fecha a conexão aberta, se houver. */
function desconectar() {
  window.clearTimeout(novaTentativa)
  const antiga = conexao
  conexao = null
  if (antiga && antiga.state !== HubConnectionState.Disconnected) {
    antiga.stop().catch((erro: unknown) => logar('erro ao fechar', erro))
  }
}

/**
 * Uma conexão só com o `NotificationHub` para o site inteiro: abre quando a pessoa entra, fecha
 * no logout e, a cada refresh do access token, reconecta com o token novo (a conexão aberta não
 * troca de token sozinha). Fica montado uma vez, nos providers.
 */
export function useConexaoDoSininho() {
  const logado = useSessao((s) => s.status === 'logado')
  const accessToken = useSessao((s) => s.accessToken)

  useEffect(() => {
    if (!logado || !accessToken) return
    conectar()
    return desconectar
  }, [logado, accessToken])
}

/**
 * Ouve um evento do sininho enquanto o componente estiver montado. O `callback` pode mudar a cada
 * render: vale sempre o mais recente. Os ouvintes continuam valendo depois de reconectar.
 */
export function useEventoDoSininho<N extends NomeDoEvento>(
  nome: N,
  callback: (payload: EventosDoSininho[N]) => void,
) {
  const atual = useRef(callback)

  useEffect(() => {
    atual.current = callback
  }, [callback])

  useEffect(() => {
    const ouvir = (payload: EventosDoSininho[N]) => atual.current(payload)
    const doEvento = ouvintes.get(nome) ?? new Set<Ouvinte>()
    ouvintes.set(nome, doEvento)
    doEvento.add(ouvir as Ouvinte)
    return () => {
      doEvento.delete(ouvir as Ouvinte)
    }
  }, [nome])
}
