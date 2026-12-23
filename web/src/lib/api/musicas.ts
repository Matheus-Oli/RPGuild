import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { buscarNaApi } from '@/lib/servidor'
import { api, renovarSessao } from './client'
import { API_URL } from './config'
import { chaveDaCampanha } from './campanhas'
import { ApiError, lerProblema } from './problem'
import { useSessao } from './session'

/**
 * Uma música da campanha: um arquivo enviado (`url`, relativa ao site e sem login) ou um vídeo do
 * YouTube (`youtubeId`, tocado pelo player do YouTube).
 */
export interface Musica {
  id: string
  name: string
  url: string | null
  youtubeId: string | null
  durationMs: number
  sizeBytes: number
}

/** `one`: repete a música; `all`: segue a lista e volta ao começo. */
export type Repeticao = 'one' | 'all'

/** Um som por cima da principal. `volume` (0 a 100) é o equilíbrio do mestre, igual para todos. */
export interface SomPorCima {
  track: Musica
  volume: number
  loop: boolean
  startedAt: string
}

/** `cross`: cruza as duas; `fade`: uma some e a outra entra; `cut`: corte seco. */
export type Transicao = 'cross' | 'fade' | 'cut'

/**
 * O tocador da mesa, igual para todos. Tocando, a música estava em `positionMs` no instante
 * `startedAt` (hora do servidor, uns segundos no futuro se a anterior ainda some); pausada, parou em
 * `positionMs`.
 */
export interface Tocador {
  track: Musica | null
  playing: boolean
  positionMs: number
  startedAt: string
  repeat: Repeticao
  transition: Transicao
  /** A duração da troca inteira, de 0 a 10 s. */
  transitionMs: number
  layers: SomPorCima[]
  version: number
}

/** `GET /api/campaigns/{id}/music`. A lista (`tracks`) só vem para o mestre. */
export interface MusicasDaCampanha {
  canControl: boolean
  tracks: Musica[]
  player: Tocador
  usedBytes: number
  limitBytes: number
  maxFileBytes: number
  serverNow: string
}

/** O `MusicChanged` do hub. */
export interface MusicaMudou {
  campaignId: string
  player: Tocador
  tracksChanged: boolean
}

export const chaveDasMusicas = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'musicas'] as const

/**
 * Quanto o relógio do servidor está à frente do deste navegador (ms), medido na última resposta:
 * com ele, todos calculam o mesmo ponto da música.
 */
let diferencaDoRelogio = 0
export const agoraNoServidor = () => Date.now() + diferencaDoRelogio

/** O ponto da música agora (ms), pelo estado do tocador. */
export function pontoAtual(t: Tocador): number {
  const duracao = t.track?.durationMs ?? 0
  if (!t.track || !t.playing) return Math.min(t.positionMs, duracao)
  const total = t.positionMs + Math.max(0, agoraNoServidor() - new Date(t.startedAt).getTime())
  return t.repeat === 'one' ? total % duracao : Math.min(total, duracao)
}

/**
 * As músicas e o tocador da campanha, ao vivo: o `MusicChanged` troca o tocador na hora (e, se a
 * lista mudou, busca de novo); a volta da conexão também busca. Use numa tela que abre a campanha no
 * hub.
 */
export function useMusicas(campanhaId: string) {
  const queryClient = useQueryClient()
  const chave = chaveDasMusicas(campanhaId)
  useEventoDaCampanha('MusicChanged', ({ campaignId, player, tracksChanged }) => {
    if (campaignId !== campanhaId) return
    queryClient.setQueryData<MusicasDaCampanha>(chave, (d) => (d ? { ...d, player } : d))
    if (tracksChanged) void queryClient.invalidateQueries({ queryKey: chave })
  })
  useReconexaoDaCampanha(() => void queryClient.invalidateQueries({ queryKey: chave }))
  return useQuery({
    queryKey: chave,
    queryFn: async ({ signal }) => {
      const antes = Date.now()
      const r = await api<MusicasDaCampanha>(`/api/campaigns/${campanhaId}/music`, { signal })
      // A resposta saiu do servidor por volta do meio da ida e volta.
      diferencaDoRelogio = new Date(r.serverNow).getTime() - (antes + Date.now()) / 2
      return r
    },
  })
}

/**
 * Sobe a música (o corpo é o próprio arquivo). Fica fora do `api()` porque o corpo não é JSON; o
 * 401 renova a sessão uma vez, como lá.
 */
export async function enviarMusica(
  campanhaId: string,
  arquivo: File,
  nome: string,
  duracaoMs: number,
): Promise<Musica> {
  const query = new URLSearchParams({ name: nome, durationMs: String(Math.round(duracaoMs)) })
  const enviar = () =>
    buscarNaApi(`${API_URL}/api/campaigns/${campanhaId}/music/tracks?${query.toString()}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': arquivo.type || 'application/octet-stream',
        Authorization: `Bearer ${useSessao.getState().accessToken ?? ''}`,
      },
      body: arquivo,
      credentials: 'include',
    })
  let resposta = await enviar()
  if (resposta.status === 401 && (await renovarSessao())) resposta = await enviar()
  if (!resposta.ok) throw new ApiError(await lerProblema(resposta))
  return (await resposta.json()) as Musica
}

/** Põe um vídeo do YouTube na lista. O título e a duração vêm do player, no navegador do mestre. */
export const adicionarDoYoutube = (
  campanhaId: string,
  video: { videoId: string; name: string; durationMs: number },
) =>
  api<Musica>(`/api/campaigns/${campanhaId}/music/tracks/youtube`, { method: 'POST', body: video })

export const renomearMusica = (campanhaId: string, musicaId: string, name: string) =>
  api<Musica>(`/api/campaigns/${campanhaId}/music/tracks/${musicaId}`, {
    method: 'PUT',
    body: { name },
  })

export const apagarMusica = (campanhaId: string, musicaId: string) =>
  api<void>(`/api/campaigns/${campanhaId}/music/tracks/${musicaId}`, { method: 'DELETE' })

/** Só o mestre. `positionMs` vazio: continua de onde estava (mesma música) ou começa do início. */
export const controlarTocador = (
  campanhaId: string,
  pedido: { trackId: string | null; playing: boolean; positionMs?: number; repeat: Repeticao },
) => api<Tocador>(`/api/campaigns/${campanhaId}/music/player`, { method: 'PUT', body: pedido })

/** Só o mestre: toca um som por cima, ou muda o volume e a repetição do que já toca. */
export const tocarPorCima = (
  campanhaId: string,
  musicaId: string,
  pedido: { volume: number; loop: boolean },
) =>
  api<Tocador>(`/api/campaigns/${campanhaId}/music/player/layers/${musicaId}`, {
    method: 'PUT',
    body: pedido,
  })

export const pararPorCima = (campanhaId: string, musicaId: string) =>
  api<Tocador>(`/api/campaigns/${campanhaId}/music/player/layers/${musicaId}`, { method: 'DELETE' })

/** Só o mestre: silêncio, para a principal e os sons por cima. */
export const pararTudo = (campanhaId: string) =>
  api<Tocador>(`/api/campaigns/${campanhaId}/music/player`, { method: 'DELETE' })

/** Só o mestre: como uma música dá lugar à outra, na campanha toda. */
export const mudarTransicao = (campanhaId: string, type: Transicao, durationMs: number) =>
  api<Tocador>(`/api/campaigns/${campanhaId}/music/player/transition`, {
    method: 'PUT',
    body: { type, durationMs },
  })

/** A música da `version` acabou (ou já pode cruzar com a próxima): segue a lista (vale o primeiro navegador que avisar). */
export const avancarTocador = (campanhaId: string, version: number) =>
  api<Tocador>(`/api/campaigns/${campanhaId}/music/player/advance`, {
    method: 'POST',
    body: { version },
  })
