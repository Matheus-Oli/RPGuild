let contexto: AudioContext | null = null

/**
 * A voz de outra pessoa. O áudio do navegador só vai até 100%: acima disso ela passa por um ganho e volta para o mesmo
 * áudio, que continua valendo para a saída de som e o fone desligado.
 */
export class SomDaVoz {
  readonly audio = new Audio()
  private voz: MediaStream | null = null
  private volume = 1
  private ganho: GainNode | null = null
  private fonte: MediaStreamAudioSourceNode | null = null
  /** O Chrome só entrega ao ganho a voz que também está num áudio; este fica mudo. */
  private readonly mudo = new Audio()

  constructor() {
    this.mudo.muted = true
  }

  usarVoz(voz: MediaStream) {
    this.voz = voz
    this.desfazerGanho()
    this.audio.srcObject = voz
    this.mudarVolume(this.volume)
  }

  /** De 0 a 2; 1 é o normal. Devolve se o áudio trocou de caminho e precisa tocar de novo. */
  mudarVolume(volume: number): boolean {
    this.volume = volume
    // Depois de passar de 100%, fica no ganho: voltar a cada ajuste cortaria a voz.
    const trocou = volume > 1 && !this.ganho && this.voz ? this.porGanho(this.voz) : false
    if (this.ganho) this.ganho.gain.value = volume
    this.audio.volume = this.ganho ? 1 : Math.min(1, volume)
    return trocou
  }

  /** O navegador pode segurar o ganho até um clique. */
  destravar() {
    if (this.ganho) void contexto?.resume()
  }

  fechar() {
    this.desfazerGanho()
    this.voz = null
    this.audio.pause()
    this.audio.srcObject = null
  }

  private porGanho(voz: MediaStream): boolean {
    contexto ??= new AudioContext()
    void contexto.resume()
    this.mudo.srcObject = voz
    this.mudo.play().catch(() => undefined)
    this.fonte = contexto.createMediaStreamSource(voz)
    this.ganho = contexto.createGain()
    const saida = contexto.createMediaStreamDestination()
    this.fonte.connect(this.ganho).connect(saida)
    this.audio.srcObject = saida.stream
    return true
  }

  private desfazerGanho() {
    this.fonte?.disconnect()
    this.ganho?.disconnect()
    this.fonte = null
    this.ganho = null
    this.mudo.pause()
    this.mudo.srcObject = null
  }
}
