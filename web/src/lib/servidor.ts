import { create } from 'zustand'
import { API_URL } from './api/config'

/**
 * Se dá para falar com a API. `servidor`: ela está fora do ar, reiniciando ou sem responder;
 * `conexao`: o pedido nem saiu daqui (em geral, a internet da pessoa).
 */
export type MotivoDaFalha = 'servidor' | 'conexao'

interface ServidorState {
  /** Por que não dá para falar com a API agora; `null` com tudo certo. */
  motivo: MotivoDaFalha | null
  /** Uma tentativa em andamento (o botão "Tentar de novo" espera). */
  tentando: boolean
}

export const useServidor = create<ServidorState>()(() => ({ motivo: null, tentando: false }))

/** Esperas entre as tentativas sozinhas; depois da última, tenta a cada 30 s sem desistir. */
const ESPERAS_MS = [2000, 5000, 10000, 20000]
const ESPERA_MAXIMA_MS = 30000
/** Sem resposta nesse tempo, o servidor conta como fora do ar (a VM travada não recusa, só demora). */
const LIMITE_DA_RESPOSTA_MS = 10000
/** Caiu de novo antes disso: as esperas continuam de onde estavam, para não martelar a API. */
const ESTAVEL_MS = 60000

/** Houve uma falha e ainda não houve uma resposta boa depois dela. */
let comFalha = false
let tentativa = 0
let voltouEm = 0
let timer = 0

const aoVoltar = new Set<() => void>()

/** Chama `ouvir` quando a API volta a responder depois de uma falha. Devolve o cancelamento. */
export function aoServidorVoltar(ouvir: () => void): () => void {
  aoVoltar.add(ouvir)
  return () => {
    aoVoltar.delete(ouvir)
  }
}

/**
 * Respostas de quem está na frente da API, não dela: 502 e 504 do Caddy ou da Pages Function, 52x da
 * Cloudflare. Um 503 em JSON é da própria API (ex.: login do Google sem configurar).
 */
export function respostaDeForaDoAr(resposta: Response): boolean {
  const { status } = resposta
  if (status === 503) return !(resposta.headers.get('content-type') ?? '').includes('json')
  return status === 502 || status === 504 || (status >= 520 && status <= 530)
}

function agendar() {
  window.clearTimeout(timer)
  const espera = ESPERAS_MS[tentativa] ?? ESPERA_MAXIMA_MS
  tentativa += 1
  // Até 25% a mais, para os navegadores da mesa não voltarem todos no mesmo instante.
  timer = window.setTimeout(() => void tentarServidor(), espera * (1 + Math.random() / 4))
}

function marcarFalha(motivo: MotivoDaFalha | null) {
  if (motivo) useServidor.setState({ motivo })
  if (comFalha) return
  comFalha = true
  if (Date.now() - voltouEm > ESTAVEL_MS) tentativa = 0
  agendar()
}

function marcarNoAr() {
  if (!comFalha) return
  comFalha = false
  voltouEm = Date.now()
  window.clearTimeout(timer)
  useServidor.setState({ motivo: null })
  aoVoltar.forEach((ouvir) => ouvir())
}

/** Pergunta à API se ela voltou. Qualquer resposta dela serve, até o 401 desta rota sem login. */
export async function tentarServidor(): Promise<void> {
  if (useServidor.getState().tentando) return
  window.clearTimeout(timer)
  useServidor.setState({ tentando: true })
  let motivo: MotivoDaFalha | null = null
  try {
    const resposta = await fetch(`${API_URL}/api/systems`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(LIMITE_DA_RESPOSTA_MS),
    })
    if (respostaDeForaDoAr(resposta)) motivo = 'servidor'
  } catch (erro) {
    const demorou = erro instanceof DOMException && erro.name === 'TimeoutError'
    motivo = demorou ? 'servidor' : 'conexao'
  }
  useServidor.setState({ tentando: false })
  // Outro pedido pode ter respondido no meio.
  if (!comFalha) return
  if (motivo) {
    useServidor.setState({ motivo })
    agendar()
  } else {
    marcarNoAr()
  }
}

/**
 * O `fetch` das chamadas à API: anota se ela respondeu. Com `avisarDemora`, um pedido parado há 10 s
 * já conta como fora do ar, sem esperar a Cloudflare desistir. A falha de rede só vira aviso se a
 * tentativa seguinte também falhar: uma oscilação do celular não mostra nada.
 */
export async function buscarNaApi(
  url: string,
  init: RequestInit,
  avisarDemora = false,
): Promise<Response> {
  const demora = avisarDemora
    ? window.setTimeout(() => marcarFalha('servidor'), LIMITE_DA_RESPOSTA_MS)
    : 0
  try {
    const resposta = await fetch(url, init)
    if (respostaDeForaDoAr(resposta)) marcarFalha('servidor')
    else marcarNoAr()
    return resposta
  } catch (erro) {
    if (!init.signal?.aborted) marcarFalha(null)
    throw erro
  } finally {
    window.clearTimeout(demora)
  }
}

// A internet voltou: não espera a próxima tentativa.
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (comFalha) void tentarServidor()
  })
}
