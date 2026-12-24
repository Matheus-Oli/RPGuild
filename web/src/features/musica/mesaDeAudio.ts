import { ganhoComVoz } from '@/features/voz/musicaComVoz'
import { curva } from './transicao'

const PASSO_MS = 50

function novoAudio() {
  const audio = new Audio()
  audio.preload = 'auto'
  return audio
}

let pode: boolean | undefined
/** No iPhone o volume do áudio é só de leitura: quem manda é o botão do aparelho. */
export function podeMudarVolume(): boolean {
  if (pode === undefined) {
    const audio = new Audio()
    audio.volume = 0.5
    pode = audio.volume === 0.5
  }
  return pode
}

function esvaziar(audio: HTMLAudioElement) {
  audio.pause()
  audio.removeAttribute('src')
  delete audio.dataset.url
  audio.load()
}

/**
 * Dois elementos de áudio, para uma música sumir enquanto a outra entra. No iPhone o site não pode
 * mudar o volume (nem dar play num segundo áudio sem um toque): lá fica um só e a troca é seca.
 */
export class MesaDeAudio {
  private readonly fazTransicao = podeMudarVolume()
  private readonly decks = [novoAudio(), novoAudio()]
  private atual = 0
  private saida: { desde: number; ms: number; ganho: number } | null = null
  private volume = 1
  private ganho: () => number = () => 1
  private relogio = 0

  /** O áudio da música que toca (ou vai tocar) agora. */
  get audio() {
    return this.decks[this.atual]
  }

  private get outro() {
    return this.decks[1 - this.atual]
  }

  mudarVolume(volume: number, mudo: boolean) {
    this.volume = volume
    for (const audio of this.decks) audio.muted = mudo
    this.aplicar()
  }

  /** O volume da música atual, de 0 a 1, conferido enquanto ela toca. */
  mudarGanho(ganho: () => number) {
    this.ganho = ganho
    this.aplicar()
    if (!this.fazTransicao) return
    window.clearInterval(this.relogio)
    this.relogio = window.setInterval(() => this.aplicar(), PASSO_MS)
  }

  /** A que toca some em `saidaMs`; `audio` passa a ser o outro elemento, livre para a próxima. */
  trocar(saidaMs: number) {
    if (!this.fazTransicao || saidaMs <= 0 || this.audio.paused) {
      this.audio.pause()
      return
    }
    const volume = this.volumeAgora
    const ganho = volume > 0 ? Math.min(1, this.audio.volume / volume) : 0
    this.atual = 1 - this.atual
    esvaziar(this.audio)
    this.saida = { desde: Date.now(), ms: saidaMs, ganho }
    this.aplicar()
  }

  /** Sem música: silêncio neste elemento (a que está saindo termina de sumir). */
  esvaziar() {
    esvaziar(this.audio)
  }

  desligar() {
    window.clearInterval(this.relogio)
    this.decks.forEach(esvaziar)
  }

  /** O volume da pessoa, mais baixo enquanto alguém fala na chamada de voz. */
  private get volumeAgora() {
    return this.volume * ganhoComVoz()
  }

  private aplicar() {
    if (this.fazTransicao) this.audio.volume = this.volumeAgora * this.ganho()
    if (!this.saida) return
    const x = (Date.now() - this.saida.desde) / this.saida.ms
    this.outro.volume = this.volumeAgora * this.saida.ganho * curva(1 - x)
    if (x >= 1) {
      esvaziar(this.outro)
      this.saida = null
    }
  }
}
