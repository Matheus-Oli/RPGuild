import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { create } from 'zustand'
import { api } from '@/lib/api/client'
import { gravarJson, lerJson } from '@/lib/armazenamento'

/**
 * Os avisos de mensagem nova e de chamada aberta no aparelho (Web Push), que chegam mesmo com o site fechado. Cada navegador é ligado por
 * si; quem mostra o aviso é o `public/sw.js`.
 */
export type EstadoDosAvisos =
  /** O navegador não tem push. */
  | 'indisponivel'
  /** iPhone e iPad: só funciona com o site na Tela de Início. */
  | 'instalar'
  /** A pessoa negou a permissão; só dá para mudar nas configurações do navegador. */
  | 'bloqueado'
  | 'desligado'
  | 'ligado'

const ASSINATURA = '/api/push/subscription'

/** Quem ligou os avisos neste navegador. */
const CHAVE_DE_QUEM = 'rpguild-avisos-no-aparelho'
const CHAVE_DA_DISPENSA = 'rpguild-avisos-no-aparelho-dispensado'

const temPush = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const ehIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

function estadoAtual(): EstadoDosAvisos {
  if (typeof window === 'undefined') return 'indisponivel'
  if (!temPush()) return ehIOS() ? 'instalar' : 'indisponivel'
  if (Notification.permission === 'denied') return 'bloqueado'
  return Notification.permission === 'granted' && lerJson<string | null>(CHAVE_DE_QUEM, null)
    ? 'ligado'
    : 'desligado'
}

interface AvisosState {
  estado: EstadoDosAvisos
  /** Fechou o convite para ligar (fica no navegador). */
  dispensado: boolean
  dispensar: () => void
}

export const useAvisosNoAparelho = create<AvisosState>()((set) => ({
  estado: estadoAtual(),
  dispensado: typeof window !== 'undefined' && lerJson(CHAVE_DA_DISPENSA, false),
  dispensar: () => {
    gravarJson(CHAVE_DA_DISPENSA, true)
    set({ dispensado: true })
  },
}))

const atualizar = () => useAvisosNoAparelho.setState({ estado: estadoAtual() })

const mesmaChave = (a: ArrayBuffer | null, b: Uint8Array) =>
  !!a && a.byteLength === b.length && new Uint8Array(a).every((byte, i) => byte === b[i])

function deBase64Url(texto: string): Uint8Array<ArrayBuffer> {
  const bruto = atob(texto.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0))
}

/** Assina (ou aproveita a assinatura que já existe) e conta à API. */
async function assinar(): Promise<void> {
  const [registro, { publicKey }] = await Promise.all([
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready),
    api<{ publicKey: string }>('/api/push/key'),
  ])
  const chave = deBase64Url(publicKey)
  let assinatura = await registro.pushManager.getSubscription()
  if (assinatura && !mesmaChave(assinatura.options.applicationServerKey, chave)) {
    await assinatura.unsubscribe()
    assinatura = null
  }
  assinatura ??= await registro.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: chave,
  })
  const { endpoint, keys } = assinatura.toJSON()
  await api<void>(ASSINATURA, {
    method: 'PUT',
    body: { endpoint, p256dh: keys?.p256dh, auth: keys?.auth },
  })
}

/** Pede a permissão (precisa vir de um clique) e liga. Devolve se ligou. */
export async function ligarAvisos(meuId: string): Promise<boolean> {
  if ((await Notification.requestPermission()) !== 'granted') {
    atualizar()
    return false
  }
  await assinar()
  gravarJson(CHAVE_DE_QUEM, meuId)
  atualizar()
  return true
}

/** Desliga neste aparelho. Também ao sair da conta: quem usar o navegador depois não vê as mensagens. */
export async function desligarAvisos(): Promise<void> {
  if (!temPush() || !lerJson<string | null>(CHAVE_DE_QUEM, null)) return
  const registro = await navigator.serviceWorker.getRegistration()
  const assinatura = await registro?.pushManager.getSubscription()
  if (assinatura) {
    // Sem a assinatura do navegador nada chega, mesmo que a API não responda (ela apaga a que não existe mais).
    await assinatura.unsubscribe()
    await api<void>(ASSINATURA, {
      method: 'DELETE',
      body: { endpoint: assinatura.endpoint },
    }).catch(() => undefined)
  }
  gravarJson(CHAVE_DE_QUEM, null)
  atualizar()
}

/** Tira da tela do aparelho o aviso da conversa que a pessoa acabou de ler. */
export function fecharAvisoDaConversa(conversaId: string): void {
  if (useAvisosNoAparelho.getState().estado !== 'ligado') return
  void navigator.serviceWorker
    .getRegistration()
    .then((registro) => registro?.getNotifications({ tag: conversaId }))
    .then((avisos) => avisos?.forEach((aviso) => aviso.close()))
    .catch(() => undefined)
}

/**
 * Ao entrar no site com os avisos ligados, confere a assinatura com a API (o navegador pode ter trocado a dele, e a
 * troca de senha apaga as da conta). Se quem ligou foi outra pessoa, desliga.
 */
export function useAvisosEmDia(meuId: string | undefined) {
  useEffect(() => {
    if (!meuId || estadoAtual() !== 'ligado') return
    const conferir =
      lerJson<string | null>(CHAVE_DE_QUEM, null) === meuId ? assinar : desligarAvisos
    // Sem conexão agora: confere na próxima visita.
    conferir().catch(() => undefined)
  }, [meuId])
}

/** O toque no aviso, com o site já aberto: vai para a conversa (ou a campanha da chamada) sem recarregar a página. */
export function useAbrirPeloAviso() {
  const navigate = useNavigate()
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const ouvir = ({ data }: MessageEvent<{ abrir?: unknown } | null>) => {
      const rota = data?.abrir
      if (typeof rota === 'string' && /^\/(mensagens|campanhas)\//.test(rota)) void navigate(rota)
    }
    navigator.serviceWorker.addEventListener('message', ouvir)
    navigator.serviceWorker.startMessages()
    return () => navigator.serviceWorker.removeEventListener('message', ouvir)
  }, [navigate])
}
