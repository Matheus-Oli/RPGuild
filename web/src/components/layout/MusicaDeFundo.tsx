import { useEffect, useRef } from 'react'
import { gravarMemoriaDaMusica, lerMemoriaDaMusica, useMusica } from './musica'

const EVENTOS_DE_INTERACAO = ['pointerdown', 'keydown', 'touchstart'] as const

/**
 * Trilha de fundo do site inteiro. Fica no layout, então continua tocando entre as páginas.
 * Só toca quando a pessoa liga pelo botão de som; a escolha e o ponto da música ficam no navegador.
 */
export function MusicaDeFundo() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const ligada = useMusica((s) => s.ligada)
  const setTocando = useMusica((s) => s.setTocando)
  const pedidoDePlay = useMusica((s) => s.pedidoDePlay)

  // Volta para onde a música parou e vai guardando o ponto (no máximo 1 vez por segundo).
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = 0.4
    const { t } = lerMemoriaDaMusica()
    const irPara = () => {
      if (!t) return
      try {
        audio.currentTime = audio.duration ? t % audio.duration : t
      } catch {
        // metadados ainda não carregados
      }
    }
    if (audio.readyState >= 1) irPara()
    else audio.addEventListener('loadedmetadata', irPara, { once: true })

    let ultimo = 0
    const aoTocar = () => {
      const agora = Date.now()
      if (agora - ultimo < 1000) return
      ultimo = agora
      gravarMemoriaDaMusica({ t: audio.currentTime })
    }
    const salvar = () => gravarMemoriaDaMusica({ t: audio.currentTime })
    audio.addEventListener('timeupdate', aoTocar)
    window.addEventListener('pagehide', salvar)
    return () => {
      audio.removeEventListener('loadedmetadata', irPara)
      audio.removeEventListener('timeupdate', aoTocar)
      window.removeEventListener('pagehide', salvar)
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!ligada) {
      audio.pause()
      return
    }
    // Quem ligou numa visita anterior: o navegador só deixa tocar depois de uma interação.
    const destravar = (ev: Event) => {
      soltar()
      // o clique no próprio botão de som já pede o play (pedidoDePlay)
      if (ev.target instanceof Element && ev.target.closest('.som')) return
      void audio.play().catch(() => {})
    }
    const soltar = () =>
      EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, destravar, true))
    audio.play().catch(() => {
      EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, destravar, true))
    })
    return soltar
  }, [ligada])

  useEffect(() => {
    if (pedidoDePlay) void audioRef.current?.play().catch(() => {})
  }, [pedidoDePlay])

  return (
    <audio
      ref={audioRef}
      loop
      preload="none"
      onPlay={() => setTocando(true)}
      onPause={() => setTocando(false)}
    >
      <source src="/audio/musica.ogg" type="audio/ogg; codecs=opus" />
      <source src="/audio/musica.mp3" type="audio/mpeg" />
    </audio>
  )
}
