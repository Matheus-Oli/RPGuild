import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr'
import { useEffect, useRef } from 'react'
import { API_URL } from '@/lib/api/config'
import type { Participante } from '@/lib/api/chamada'
import type { Mensagem } from '@/lib/api/conversas'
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
  /** A conta foi suspensa ou banida agora; a mensagem explica até quando e por quê. */
  AccountBlocked: { message: string }
  /** Um aviso geral foi publicado, mudou ou saiu do ar. */
  AnnouncementsChanged: Record<string, never>
  /** Chat privado: mensagem nova (também para as outras abas de quem escreveu). */
  ConversationMessage: { conversationId: string; message: Mensagem }
  /** Editada, fixada ou com uma reação nova. */
  ConversationMessageChanged: { conversationId: string; message: Mensagem }
  ConversationMessageDeleted: { conversationId: string; messageId: string }
  ConversationRead: { conversationId: string; userId: string; readUntil: string }
  /** `deleted` também chega para quem saiu ou foi tirado do grupo. */
  ConversationChanged: { conversationId: string; action: 'created' | 'updated' | 'deleted' }
  ConversationTyping: { conversationId: string; userId: string }
  /** Chamada de voz: alguém entrou, saiu ou mudou o mudo (para todos da campanha). */
  CallChanged: { campaignId: string; participants: Participante[] }
  /** O recado de outro navegador para montar a conexão direta (ver `features/voz/ligacao.ts`). */
  CallSignal: { campaignId: string; from: string; data: string }
  /** A pessoa foi tirada da chamada: entrou por outra aba, saiu da campanha ou a campanha foi excluída. */
  CallEnded: { campaignId: string; reason: 'moved' | 'removed' | 'closed' }
}

export type NomeDoEvento = keyof EventosDoSininho

const EVENTOS: NomeDoEvento[] = [
  'NotificationCreated',
  'UnreadCount',
  'NotificationRead',
  'NotificationsReadAll',
  'NotificationDeleted',
  'AccountBlocked',
  'AnnouncementsChanged',
  'ConversationMessage',
  'ConversationMessageChanged',
  'ConversationMessageDeleted',
  'ConversationRead',
  'ConversationChanged',
  'ConversationTyping',
  'CallChanged',
  'CallSignal',
  'CallEnded',
]

type Ouvinte = (payload: never) => void
const ouvintes = new Map<NomeDoEvento, Set<Ouvinte>>()

let conexao: HubConnection | null = null
let novaTentativa = 0

/** Quem quer saber que a conexão voltou (eventos podem ter se perdido no meio). */
const aoReconectar = new Set<() => void>()
/** Já houve uma conexão nesta aba: a próxima (refresh do token, reconexão) é uma volta. */
let jaConectou = false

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
  nova.onreconnected(() => aoReconectar.forEach((ouvir) => ouvir()))
  return nova
}

async function iniciar(alvo: HubConnection, tentativa = 0): Promise<void> {
  try {
    await alvo.start()
    if (conexao !== alvo) return
    if (jaConectou) aoReconectar.forEach((ouvir) => ouvir())
    jaConectou = true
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

/** Conta aos outros da conversa que a pessoa está escrevendo. Perder um aviso não importa. */
export function avisarQueEstaDigitando(conversaId: string) {
  if (conexao?.state !== HubConnectionState.Connected) return
  conexao
    .send('Typing', conversaId)
    .catch((erro: unknown) => logar('não avisou que está digitando', erro))
}

export const sininhoConectado = () => conexao?.state === HubConnectionState.Connected

/** Chama um método do hub e espera a resposta. Sem conexão agora, falha na hora. */
export function chamarNoSininho<T = void>(metodo: string, ...dados: unknown[]): Promise<T> {
  if (!conexao || !sininhoConectado())
    return Promise.reject(new Error('sem conexão com o servidor'))
  return conexao.invoke<T>(metodo, ...dados)
}

/** Como o `useReconexaoDoSininho`, fora de um componente. Devolve como parar de ouvir. */
export function ouvirReconexaoDoSininho(ouvir: () => void): () => void {
  aoReconectar.add(ouvir)
  return () => {
    aoReconectar.delete(ouvir)
  }
}

/** Como o `useEventoDoSininho`, fora de um componente. Devolve como parar de ouvir. */
export function ouvirSininho<N extends NomeDoEvento>(
  nome: N,
  ouvir: (payload: EventosDoSininho[N]) => void,
): () => void {
  const doEvento = ouvintes.get(nome) ?? new Set<Ouvinte>()
  ouvintes.set(nome, doEvento)
  doEvento.add(ouvir as Ouvinte)
  return () => {
    doEvento.delete(ouvir as Ouvinte)
  }
}

/** Chama `callback` quando a conexão volta: quem ouve busca de novo o que pode ter perdido. */
export function useReconexaoDoSininho(callback: () => void) {
  const atual = useRef(callback)

  useEffect(() => {
    atual.current = callback
  }, [callback])

  useEffect(() => ouvirReconexaoDoSininho(() => atual.current()), [])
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

  useEffect(() => ouvirSininho(nome, (payload) => atual.current(payload)), [nome])
}
