import type { EstadoDaLigacao } from './estado'

/**
 * O que os dois navegadores trocam pelo hub para montar a conexão direta. `de` é a ligação de quem mandou
 * (muda se ela for refeita) e `oferta` diz a qual oferta a resposta pertence.
 */
export type Recado = { de: string } & (
  | { tipo: 'oferta' | 'resposta'; oferta: number; sdp: string }
  | { tipo: 'candidato'; candidato: RTCIceCandidateInit }
  | { tipo: 'reiniciar' }
)
type SemRemetente<T> = T extends unknown ? Omit<T, 'de'> : never

/** Quanto esperar em cada situação antes de tentar de novo (ms). */
const ESPERA_FALHOU = 1000
const ESPERA_CAIU = 4000
const ESPERA_QUEM_OFERECE = 12_000
/** Quem não oferece espera mais: só pede a oferta se a do outro não veio. */
const ESPERA_QUEM_RESPONDE = 15_000
/** Depois destas tentativas a pessoa aparece como sem conexão, mas continuam as tentativas. */
const TENTATIVAS_ATE_AVISAR = 2

interface OpcoesDaLigacao {
  /** Só um dos dois oferece, senão as ofertas se cruzam. */
  oferece: boolean
  iceServers: RTCIceServer[]
  microfone: MediaStreamTrack | null
  enviar: (recado: Recado) => void
  aoOuvir: (voz: MediaStream) => void
  aoMudar: () => void
}

/** A conexão direta (WebRTC) com outra pessoa da chamada: a voz de ida e a de volta. */
export class Ligacao {
  /** A ligação do outro lado; se mudar, ele refez a dele e esta também precisa ser refeita. */
  outra: string | null = null
  private readonly eu = crypto.randomUUID()
  private readonly pc: RTCPeerConnection
  private readonly opcoes: OpcoesDaLigacao
  private microfone: MediaStreamTrack | null
  private oferta = 0
  private tentativas = 0
  private desde = Date.now()
  /** Um passo de cada vez, na ordem em que os recados chegam. */
  private fila: Promise<unknown> = Promise.resolve()

  constructor(opcoes: OpcoesDaLigacao) {
    this.opcoes = opcoes
    this.microfone = opcoes.microfone
    this.pc = new RTCPeerConnection({ iceServers: opcoes.iceServers })
    this.pc.addEventListener('icecandidate', ({ candidate }) => {
      if (candidate) this.mandar({ tipo: 'candidato', candidato: candidate.toJSON() })
    })
    this.pc.addEventListener('track', ({ track }) => opcoes.aoOuvir(new MediaStream([track])))
    this.pc.addEventListener('connectionstatechange', () => {
      this.desde = Date.now()
      if (this.ligada) this.tentativas = 0
      opcoes.aoMudar()
    })
    if (opcoes.oferece) {
      this.pc.addTransceiver('audio', { direction: 'sendrecv' })
      this.emOrdem(async () => {
        await this.falarPor(this.microfone)
        await this.oferecer()
      })
    }
  }

  get ligada() {
    return this.pc.connectionState === 'connected'
  }

  get estado(): EstadoDaLigacao {
    if (this.ligada) return 'ligada'
    return this.tentativas > TENTATIVAS_ATE_AVISAR ? 'sem-conexao' : 'ligando'
  }

  /** O volume com que a voz da pessoa está chegando, de 0 a 1. */
  get nivel(): number {
    const receptor = this.pc.getReceivers()[0]
    return receptor?.getSynchronizationSources()[0]?.audioLevel ?? 0
  }

  receber(recado: Recado) {
    if (recado.tipo !== 'candidato') this.outra = recado.de
    else if (recado.de !== this.outra) return
    this.emOrdem(async () => {
      switch (recado.tipo) {
        case 'oferta': {
          await this.pc.setRemoteDescription({ type: 'offer', sdp: recado.sdp })
          const [transceptor] = this.pc.getTransceivers()
          transceptor.direction = 'sendrecv'
          await this.falarPor(this.microfone)
          await this.pc.setLocalDescription()
          this.desde = Date.now()
          this.mandar({ tipo: 'resposta', oferta: recado.oferta, sdp: this.sdp })
          break
        }
        case 'resposta':
          if (recado.oferta === this.oferta)
            await this.pc.setRemoteDescription({ type: 'answer', sdp: recado.sdp })
          break
        case 'candidato':
          await this.pc.addIceCandidate(recado.candidato)
          break
        case 'reiniciar':
          if (this.opcoes.oferece) await this.oferecer()
      }
    })
  }

  /** Troca o microfone sem refazer a conexão. */
  mudarMicrofone(faixa: MediaStreamTrack | null) {
    this.microfone = faixa
    this.emOrdem(() => this.falarPor(faixa))
  }

  mudarServidores(iceServers: RTCIceServer[]) {
    this.pc.setConfiguration({ iceServers })
  }

  /** Chamado de tempos em tempos: se a voz não chega, tenta de novo. */
  conferir() {
    const estado = this.pc.connectionState
    if (estado === 'connected' || estado === 'closed') return
    const espera =
      estado === 'failed'
        ? ESPERA_FALHOU
        : estado === 'disconnected'
          ? ESPERA_CAIU
          : this.opcoes.oferece
            ? ESPERA_QUEM_OFERECE
            : ESPERA_QUEM_RESPONDE
    if (Date.now() - this.desde >= espera) this.tentarDeNovo()
  }

  tentarDeNovo() {
    this.desde = Date.now()
    this.tentativas += 1
    if (this.opcoes.oferece) this.emOrdem(() => this.oferecer())
    else this.mandar({ tipo: 'reiniciar' })
    this.opcoes.aoMudar()
  }

  fechar() {
    this.pc.close()
  }

  private get sdp() {
    return this.pc.localDescription?.sdp ?? ''
  }

  private async oferecer() {
    this.oferta += 1
    this.desde = Date.now()
    // A primeira oferta já é nova; as outras procuram outro caminho entre os dois.
    if (this.oferta > 1) this.pc.restartIce()
    await this.pc.setLocalDescription(await this.pc.createOffer())
    this.mandar({ tipo: 'oferta', oferta: this.oferta, sdp: this.sdp })
  }

  private async falarPor(faixa: MediaStreamTrack | null) {
    // Quem responde só tem por onde mandar a voz depois da primeira oferta.
    await this.pc.getTransceivers()[0]?.sender.replaceTrack(faixa)
  }

  private mandar(recado: SemRemetente<Recado>) {
    this.opcoes.enviar({ ...recado, de: this.eu } as Recado)
  }

  private emOrdem(passo: () => Promise<unknown>) {
    this.fila = this.fila
      .then(() => (this.pc.signalingState === 'closed' ? undefined : passo()))
      // Um recado velho ou perdido não quebra a chamada: o `conferir` tenta de novo.
      .catch((erro: unknown) => {
        if (import.meta.env.DEV) console.warn('[voz]', erro)
      })
  }
}
