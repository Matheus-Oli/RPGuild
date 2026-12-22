import { useQueryClient } from '@tanstack/react-query'
import { Music, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useMusica } from '@/components/layout/musica'
import {
  avancarTocador,
  chaveDasMusicas,
  pontoAtual,
  useMusicas,
  type MusicasDaCampanha,
  type Tocador,
} from '@/lib/api/musicas'
import { cn } from '@/lib/utils'
import { ControleDeVolume } from './ControleDeVolume'
import { useVolumeDaMesa } from './volume'

/** Eventos que contam como interação para o navegador liberar o áudio. */
const EVENTOS_DE_INTERACAO = ['pointerdown', 'click', 'keydown', 'touchend'] as const

/** Diferença tolerada entre o ponto do áudio e o da mesa antes de pular (s). */
const TOLERANCIA_S = 1.5

/** De quanto em quanto tempo o ponto é conferido enquanto toca (ms). */
const CONFERIR_A_CADA_MS = 5000

/**
 * Toca a música da mesa no mesmo ponto para todos com a campanha aberta. Não tem interface: o
 * ponto vem do estado do tocador e do relógio do servidor; a cada mudança (e a cada poucos
 * segundos) o áudio é acertado. Seguindo a lista, quem chega ao fim avisa o servidor, que troca
 * para a próxima. Devolve o que a pílula mostra.
 */
function useTocadorDaMesa(campanhaId: string) {
  const queryClient = useQueryClient()
  const musicas = useMusicas(campanhaId)
  const tocador = musicas.data?.player
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const atual = useRef<Tocador | undefined>(tocador)
  const avisouFim = useRef(-1)
  // A versão do tocador em que o navegador segurou o play (vale só enquanto ela é a atual).
  const [bloqueadoNa, setBloqueadoNa] = useState<number | null>(null)
  const { volume, mudo } = useVolumeDaMesa()

  useEffect(() => {
    atual.current = tocador
  })

  // Um elemento de áudio só para esta tela, fora do DOM.
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'auto'
    audioRef.current = audio
    return () => {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audioRef.current = null
      useMusica.setState({ mesaTocando: false })
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume
    audio.muted = mudo
  }, [volume, mudo])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const t = tocador
    useMusica.setState({ mesaTocando: !!t?.track && t.playing })
    if (!t?.track) {
      audio.pause()
      audio.removeAttribute('src')
      delete audio.dataset.url
      return
    }

    audio.loop = t.repeat === 'one'
    if (audio.dataset.url !== t.track.url) {
      audio.src = t.track.url
      audio.dataset.url = t.track.url
    }

    const avancar = (versao: number) => {
      if (avisouFim.current === versao) return
      avisouFim.current = versao
      avancarTocador(campanhaId, versao)
        .then((player) =>
          queryClient.setQueryData<MusicasDaCampanha>(chaveDasMusicas(campanhaId), (d) =>
            d && player.version >= d.player.version ? { ...d, player } : d,
          ),
        )
        .catch(() => {})
    }

    const acertar = () => {
      const agora = atual.current
      if (!agora?.track) return
      const ponto = pontoAtual(agora)
      if (agora.playing && agora.repeat === 'all' && ponto >= agora.track.durationMs) {
        avancar(agora.version)
        return
      }
      if (audio.readyState < 1) return
      if (Math.abs(audio.currentTime - ponto / 1000) > TOLERANCIA_S)
        audio.currentTime = ponto / 1000
    }

    const tocar = () => {
      acertar()
      audio
        .play()
        .then(() => setBloqueadoNa(null))
        .catch((e: unknown) => {
          // Só o bloqueio de autoplay espera um clique; um erro do arquivo não.
          if (e instanceof DOMException && e.name === 'NotAllowedError') setBloqueadoNa(t.version)
        })
    }

    audio.addEventListener('loadedmetadata', acertar)
    const aoTerminar = () => {
      const agora = atual.current
      if (agora?.playing && agora.repeat === 'all') avancar(agora.version)
    }
    audio.addEventListener('ended', aoTerminar)

    let intervalo = 0
    let soltar = () => {}
    if (t.playing) {
      tocar()
      intervalo = window.setInterval(acertar, CONFERIR_A_CADA_MS)
      // O navegador pode segurar o play até a primeira interação na página.
      const destravar = () => {
        if (audio.paused) tocar()
      }
      EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, destravar, true))
      soltar = () =>
        EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, destravar, true))
    } else {
      audio.pause()
      acertar()
    }

    return () => {
      window.clearInterval(intervalo)
      soltar()
      audio.removeEventListener('loadedmetadata', acertar)
      audio.removeEventListener('ended', aoTerminar)
    }
  }, [tocador, campanhaId, queryClient])

  const bloqueado = !!tocador?.playing && bloqueadoNa === tocador.version
  return { tocador, bloqueado, podeControlar: musicas.data?.canControl ?? false }
}

/**
 * A música da mesa: toca para quem está com a campanha (ou uma ficha dela) aberta e mostra uma
 * pílula na pilha de botões flutuantes enquanto há música, com o nome, o mudo e o volume (só desta
 * pessoa). Vai dentro de `BotoesFlutuantes`.
 */
export function MusicaDaMesa({ campanhaId }: { campanhaId: string }) {
  const { tocador, bloqueado } = useTocadorDaMesa(campanhaId)
  const [aberta, setAberta] = useState(false)
  const painelId = useId()
  const painel = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const mudo = useVolumeDaMesa((s) => s.mudo)

  // Clicar fora ou Esc fecha.
  useEffect(() => {
    if (!aberta) return
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (painel.current?.contains(alvo) || botao.current?.contains(alvo)) return
      setAberta(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAberta(false)
      botao.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberta])

  if (!tocador?.track || !tocador.playing) return null
  const nome = tocador.track.name

  return (
    <div className="mu-pilha">
      {aberta && (
        <div
          ref={painel}
          id={painelId}
          className="mu-painel"
          role="group"
          aria-label="Música da mesa"
        >
          <div className="mu-painel-cab">
            <span className="mu-painel-titulo">Tocando na mesa</span>
            <button
              type="button"
              className="mu-icone"
              aria-label="Fechar"
              onClick={() => setAberta(false)}
            >
              <X aria-hidden="true" size={16} strokeWidth={1.8} />
            </button>
          </div>
          <b className="mu-nome">{nome}</b>
          <ControleDeVolume />
          <small className="text-muted-foreground">O volume e o mudo valem só para você.</small>
        </div>
      )}
      <button
        ref={botao}
        type="button"
        className={cn('botao-flutuante mu-fab', bloqueado && 'bloqueado', mudo && 'mudo')}
        aria-expanded={aberta}
        aria-controls={painelId}
        aria-label={
          bloqueado
            ? `Música da mesa: ${nome}. Toque para ouvir.`
            : `Música da mesa: ${nome}${mudo ? ' (mutada)' : ''}`
        }
        onClick={() => setAberta((a) => !a)}
      >
        <span className={cn('mu-ondas', !bloqueado && !mudo && 'tocando')} aria-hidden="true">
          <Music size={16} strokeWidth={1.9} />
        </span>
        <span className="mu-fab-txt">{bloqueado ? 'Toque para ouvir' : nome}</span>
      </button>
    </div>
  )
}
