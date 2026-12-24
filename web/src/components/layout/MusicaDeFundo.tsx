import { useEffect, useRef } from 'react'
import { useChamada } from '@/features/voz/estado'
import { ganhoComVoz } from '@/features/voz/musicaComVoz'
import { gravarMemoriaDaMusica, lerMemoriaDaMusica, useMusica } from './musica'

const VOLUME = 0.4

/** Eventos que contam como interação para o navegador liberar o áudio. */
const EVENTOS_DE_INTERACAO = ['pointerdown', 'click', 'keydown', 'touchend'] as const

/**
 * Trilha de fundo do site inteiro. Fica no layout, então continua tocando entre as páginas.
 * Vem desligada; só toca quando a pessoa liga no botão de som. A escolha fica salva no navegador
 * (junto com o ponto da música), então quem ligou continua ouvindo nas próximas visitas.
 */
export function MusicaDeFundo() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const ligada = useMusica((s) => s.ligada)
  const setTocando = useMusica((s) => s.setTocando)
  const pedidoDePlay = useMusica((s) => s.pedidoDePlay)
  const mesaTocando = useMusica((s) => s.mesaTocando)
  // Com a música da mesa tocando, a trilha do site espera (e volta sozinha depois).
  const deveTocar = ligada && !mesaTocando
  const naChamada = useChamada((s) => s.status === 'dentro')

  // Na chamada de voz, a trilha abaixa enquanto alguém fala.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !naChamada || !deveTocar) return
    const id = window.setInterval(() => (audio.volume = VOLUME * ganhoComVoz()), 50)
    return () => {
      window.clearInterval(id)
      audio.volume = VOLUME
    }
  }, [naChamada, deveTocar])

  // Volta para onde a música parou e vai guardando o ponto (no máximo 1 vez por segundo).
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = VOLUME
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
    if (!deveTocar) {
      audio.pause()
      return
    }
    // Tenta tocar ao abrir; se o navegador bloquear o autoplay, toca na primeira interação
    // em qualquer lugar da página e aí solta os ouvintes. Os ouvintes já ficam prontos antes
    // da resposta do play, para o primeiro clique nunca se perder.
    let ativo = true
    const destravar = (ev: Event) => {
      const { ligada: aindaLigada, mesaTocando: daMesa } = useMusica.getState()
      if (!ativo || !aindaLigada || daMesa) return soltar()
      // o clique no próprio botão de som já pede o play (pedidoDePlay)
      if (ev.target instanceof Element && ev.target.closest('.som')) return
      // nem todo evento libera o áudio (ex.: pointerdown no toque); se falhar, espera o próximo
      void audio.play().catch(() => {})
    }
    const soltar = () => {
      EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, destravar, true))
      audio.removeEventListener('play', soltar)
    }
    EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, destravar, true))
    audio.addEventListener('play', soltar)
    audio.play().catch(() => {})
    return () => {
      ativo = false
      soltar()
    }
  }, [deveTocar])

  useEffect(() => {
    if (pedidoDePlay && !useMusica.getState().mesaTocando)
      void audioRef.current?.play().catch(() => {})
  }, [pedidoDePlay])

  return (
    <audio
      ref={audioRef}
      loop
      // Só baixa quando for tocar: os ~7 MB da trilha não competem com o carregamento da página.
      preload="none"
      onPlay={() => setTocando(true)}
      onPause={() => setTocando(false)}
    >
      <source src="/audio/musica.ogg" type="audio/ogg; codecs=opus" />
      <source src="/audio/musica.mp3" type="audio/mpeg" />
    </audio>
  )
}
