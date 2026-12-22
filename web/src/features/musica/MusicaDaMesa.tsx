import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useMusica } from '@/components/layout/musica'
import {
  avancarTocador,
  chaveDasMusicas,
  pontoAtual,
  useMusicas,
  type Musica,
  type MusicasDaCampanha,
  type Tocador,
} from '@/lib/api/musicas'
import { useMesaNaTela } from './estado'
import { useVolumeDaMesa } from './volume'

/** Eventos que contam como interação para o navegador liberar o áudio. */
const EVENTOS_DE_INTERACAO = ['pointerdown', 'click', 'keydown', 'touchend'] as const

const SEM_MUSICAS: Musica[] = []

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
  return {
    tocador,
    bloqueado,
    podeControlar: musicas.data?.canControl ?? false,
    musicas: musicas.data?.tracks ?? SEM_MUSICAS,
  }
}

/**
 * A música da mesa: toca para quem está com a campanha (ou uma ficha ou um documento dela) aberta.
 * Não desenha nada: o controle (nome, mudo, volume e, para o mestre, pausar e próxima) fica no
 * botão de som do menu do site, que lê o `useMesaNaTela`.
 */
export function MusicaDaMesa({ campanhaId }: { campanhaId: string }) {
  const { tocador, bloqueado, podeControlar, musicas } = useTocadorDaMesa(campanhaId)

  useEffect(() => {
    useMesaNaTela.setState({
      mesa: tocador ? { campanhaId, tocador, bloqueado, podeControlar, musicas } : null,
    })
  }, [campanhaId, tocador, bloqueado, podeControlar, musicas])

  useEffect(() => () => useMesaNaTela.setState({ mesa: null }), [])

  return null
}
