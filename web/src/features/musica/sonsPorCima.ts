import { useEffect, useState } from 'react'
import { agoraNoServidor, type SomPorCima, type Tocador } from '@/lib/api/musicas'
import { ganhoComVoz } from '@/features/voz/musicaComVoz'
import { podeMudarVolume } from './mesaDeAudio'
import { TOLERANCIA_S } from './tempo'
import { curva } from './transicao'

/** Os sons entram e saem com um volume curto, para não estalar (ms). */
const ENTRA_E_SAI_MS = 600
const PASSO_MS = 50
const SEM_SONS: SomPorCima[] = []

/** Há quanto tempo o som toca (ms). */
const decorrido = (s: SomPorCima) =>
  Math.max(0, agoraNoServidor() - new Date(s.startedAt).getTime())

/** O que toca uma vez só e já chegou ao fim continua no estado da API até a próxima mudança. */
const acabou = (s: SomPorCima) => !s.loop && decorrido(s) >= s.track.durationMs

/** Os sons que tocam por cima agora; os que tocam uma vez só saem quando acabam. */
export function useSonsPorCima(tocador: Tocador | undefined): SomPorCima[] {
  const [, setTique] = useState(0)
  const sons = tocador?.layers ?? SEM_SONS
  useEffect(() => {
    const faltam = sons.filter((s) => !s.loop).map((s) => s.track.durationMs - decorrido(s))
    const ids = faltam
      .filter((ms) => ms > 0)
      .map((ms) => window.setTimeout(() => setTique((n) => n + 1), ms + 20))
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [sons])
  return sons.some(acabou) ? sons.filter((s) => !acabou(s)) : sons
}

interface Tocando {
  audio: HTMLAudioElement
  som: SomPorCima
  entrou: number
  /** Quando começou a sumir; null enquanto toca. */
  saiu: number | null
}

/** Um elemento de áudio para cada som por cima, no mesmo ponto para todos. */
export class SonsPorCima {
  private readonly tocando = new Map<string, Tocando>()
  private readonly saindo = new Set<Tocando>()
  private volume = 1
  private mudo = false
  private relogio = 0
  private readonly aoBloquear: (bloqueado: boolean) => void

  constructor(aoBloquear: (bloqueado: boolean) => void) {
    this.aoBloquear = aoBloquear
  }

  mudarVolume(volume: number, mudo: boolean) {
    this.volume = volume
    this.mudo = mudo
    this.aplicar()
  }

  /** Deixa tocando exatamente estes sons. */
  mudar(sons: SomPorCima[]) {
    for (const [id, t] of this.tocando) {
      if (sons.some((s) => s.track.id === id)) continue
      this.tocando.delete(id)
      t.saiu = Date.now()
      this.saindo.add(t)
    }
    for (const som of sons) {
      const ja = this.tocando.get(som.track.id)
      if (ja) {
        ja.som = som
        ja.audio.loop = som.loop
      } else if (som.track.url && !acabou(som)) this.comecar(som, som.track.url)
    }
    if (this.tocando.size === 0) this.aoBloquear(false)
    this.aplicar()
    this.conferir()
    window.clearInterval(this.relogio)
    if (this.tocando.size || this.saindo.size)
      this.relogio = window.setInterval(() => this.aplicar(), PASSO_MS)
  }

  /** Acerta o ponto de cada som e tenta de novo os que o navegador segurou. */
  conferir() {
    for (const { audio, som } of this.tocando.values()) {
      if (acabou(som)) continue
      if (audio.paused) this.tocar(audio)
      if (audio.readyState < 1) continue
      const duracao = som.track.durationMs / 1000
      const ponto = (decorrido(som) / 1000) % duracao
      let diferenca = Math.abs(audio.currentTime - ponto)
      // Repetindo, o fim e o começo são vizinhos.
      if (som.loop) diferenca = Math.min(diferenca, Math.abs(duracao - diferenca))
      if (diferenca > TOLERANCIA_S) audio.currentTime = ponto
    }
  }

  desligar() {
    window.clearInterval(this.relogio)
    for (const t of [...this.tocando.values(), ...this.saindo]) soltar(t.audio)
    this.tocando.clear()
    this.saindo.clear()
  }

  private comecar(som: SomPorCima, url: string) {
    const audio = new Audio()
    audio.preload = 'auto'
    audio.loop = som.loop
    audio.src = url
    audio.addEventListener('loadedmetadata', () => this.conferir())
    this.tocando.set(som.track.id, { audio, som, entrou: Date.now(), saiu: null })
  }

  private tocar(audio: HTMLAudioElement) {
    audio
      .play()
      .then(() => this.aoBloquear(false))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'NotAllowedError') this.aoBloquear(true)
      })
  }

  private aplicar() {
    const agora = Date.now()
    const volume = this.volume * ganhoComVoz()
    for (const t of [...this.tocando.values(), ...this.saindo]) {
      const entrada = curva((agora - t.entrou) / ENTRA_E_SAI_MS)
      const saida = t.saiu === null ? 1 : curva(1 - (agora - t.saiu) / ENTRA_E_SAI_MS)
      t.audio.muted = this.mudo
      t.audio.volume = volume * (t.som.volume / 100) * entrada * saida
      if (t.saiu !== null && (saida <= 0 || !podeMudarVolume())) {
        soltar(t.audio)
        this.saindo.delete(t)
      }
    }
    if (!this.tocando.size && !this.saindo.size) window.clearInterval(this.relogio)
  }
}

function soltar(audio: HTMLAudioElement) {
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
}
