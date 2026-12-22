/** O que usamos do player do YouTube (IFrame Player API). */
export interface PlayerDoYoutube {
  loadVideoById(video: { videoId: string; startSeconds?: number }): void
  playVideo(): void
  seekTo(segundos: number, buscarAdiante: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): number
  /** Fora da documentação, mas presente no player: conferir antes de usar. */
  getVideoData?(): { title?: string; isLive?: boolean } | undefined
  setVolume(volume: number): void
  mute(): void
  unMute(): void
  destroy(): void
}

interface OpcoesDoPlayer {
  host: string
  width: string
  height: string
  videoId: string
  playerVars: Record<string, string | number>
  events: {
    onReady?: () => void
    onStateChange?: (e: { data: number }) => void
    onError?: (e: { data: number }) => void
    onAutoplayBlocked?: () => void
  }
}

interface ApiDoYoutube {
  Player: new (alvo: HTMLElement, opcoes: OpcoesDoPlayer) => PlayerDoYoutube
}

declare global {
  interface Window {
    YT?: ApiDoYoutube
    onYouTubeIframeAPIReady?: () => void
  }
}

/** Estados do player (`YT.PlayerState`). */
export const ESTADO = { acabou: 0, tocando: 1, pausado: 2 } as const

let carregando: Promise<ApiDoYoutube> | null = null

/** Baixa a API do player só quando a primeira música do YouTube aparece. */
function carregarApi(): Promise<ApiDoYoutube> {
  carregando ??= new Promise<ApiDoYoutube>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!)
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      script.remove()
      carregando = null
      reject(new Error('O YouTube não carregou.'))
    }
    document.head.append(script)
  })
  return carregando
}

/**
 * Cria o player dentro de `lugar`, já com um vídeo (sem ele, a API recusa: "Invalid video id").
 * Devolve como desfazer (serve também antes de a API chegar). O vídeo fica sempre à vista e com pelo
 * menos 200 x 200 px: é regra do YouTube, que também não deixa separar o áudio nem pôr nada na
 * frente do player.
 */
export function criarPlayer(
  lugar: HTMLElement,
  videoId: string,
  eventos: {
    aoFicarPronto: (player: PlayerDoYoutube) => void
    aoMudar?: (estado: number) => void
    aoFalhar: (mensagem: string) => void
    aoSerBloqueado?: () => void
  },
): () => void {
  let ativo = true
  let player: PlayerDoYoutube | null = null
  carregarApi()
    .then((YT) => {
      if (!ativo) return
      // A API troca este elemento pelo iframe.
      const alvo = document.createElement('div')
      lugar.append(alvo)
      const criado = new YT.Player(alvo, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId,
        playerVars: { playsinline: 1, rel: 0, controls: 0, disablekb: 1, fs: 0 },
        events: {
          onReady: () => ativo && eventos.aoFicarPronto(criado),
          onStateChange: (e) => ativo && eventos.aoMudar?.(e.data),
          onError: (e) => ativo && eventos.aoFalhar(mensagemDoErroDoYoutube(e.data)),
          onAutoplayBlocked: () => ativo && eventos.aoSerBloqueado?.(),
        },
      })
      player = criado
    })
    .catch(
      // Também pega um erro da API ao criar o player, para a janela nunca ficar preta sem explicação.
      () =>
        ativo &&
        eventos.aoFalhar(
          'O YouTube não carregou. Confira a conexão ou se um bloqueador está impedindo.',
        ),
    )
  return () => {
    ativo = false
    player?.destroy()
    lugar.replaceChildren()
  }
}

function mensagemDoErroDoYoutube(codigo: number): string {
  // O 150 também aparece em vídeo que não existe ou é privado.
  if (codigo === 100 || codigo === 101 || codigo === 150)
    return 'Este vídeo não existe, é privado ou o dono não deixa tocar fora do YouTube.'
  return 'O YouTube não conseguiu tocar este vídeo.'
}

const ID = /^[A-Za-z0-9_-]{11}$/

/** O id do vídeo num link do YouTube (watch, youtu.be, shorts, embed, live, YouTube Music). */
export function idDoVideo(link: string): string | null {
  const texto = link.trim()
  if (!texto) return null
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`)
  } catch {
    return null
  }
  const site = url.hostname.replace(/^(www|m|music)\./, '')
  const partes = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined
  if (site === 'youtu.be') id = partes[0]
  else if (site === 'youtube.com' || site === 'youtube-nocookie.com')
    id = ['shorts', 'embed', 'live', 'v'].includes(partes[0])
      ? partes[1]
      : url.searchParams.get('v')
  return id && ID.test(id) ? id : null
}
