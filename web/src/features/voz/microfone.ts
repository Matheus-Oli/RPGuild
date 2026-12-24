import { useEffect, useState } from 'react'

/** Limpa o eco, o ruído e o volume da voz, sem mudar a voz. */
const LIMPEZA: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

export const temChamadaDeVoz = () =>
  'RTCPeerConnection' in window && !!navigator.mediaDevices?.getUserMedia

/** Escolher por onde o som sai: o Safari e os navegadores do iPhone não deixam. */
export const podeEscolherSaida = () => 'setSinkId' in HTMLMediaElement.prototype

/** Abre o microfone escolhido, ou o padrão se ele não estiver mais ligado ao aparelho. */
export async function abrirMicrofone(deviceId: string): Promise<MediaStreamTrack> {
  const voz = await navigator.mediaDevices.getUserMedia({
    audio: { ...LIMPEZA, ...(deviceId && { deviceId: { ideal: deviceId } }) },
  })
  return voz.getAudioTracks()[0]
}

export function motivoSemMicrofone(erro: unknown): string {
  const nome = erro instanceof DOMException ? erro.name : ''
  if (nome === 'NotAllowedError')
    return 'O navegador não liberou o microfone. Libere nas permissões do site e tente de novo.'
  if (nome === 'NotFoundError') return 'Nenhum microfone encontrado.'
  return 'Não foi possível usar o microfone. Veja se outro programa está usando.'
}

/** Mede o volume da própria voz, de 0 a 1. */
export class MedidorDeVoz {
  private readonly contexto = new AudioContext()
  private readonly analisador = this.contexto.createAnalyser()
  private readonly amostras: Float32Array<ArrayBuffer>
  private fonte: MediaStreamAudioSourceNode | null = null

  constructor() {
    this.analisador.fftSize = 1024
    this.amostras = new Float32Array(this.analisador.fftSize)
  }

  ouvir(faixa: MediaStreamTrack | null) {
    this.fonte?.disconnect()
    this.fonte = faixa && this.contexto.createMediaStreamSource(new MediaStream([faixa]))
    this.fonte?.connect(this.analisador)
    void this.contexto.resume()
  }

  get nivel(): number {
    if (!this.fonte) return 0
    this.analisador.getFloatTimeDomainData(this.amostras)
    return Math.sqrt(this.amostras.reduce((soma, x) => soma + x * x, 0) / this.amostras.length)
  }

  desligar() {
    void this.contexto.close()
  }
}

export interface Aparelho {
  id: string
  nome: string
}

/** O Chrome repete o aparelho padrão com estes nomes; "Padrão do aparelho" já é uma opção da lista. */
const REPETIDOS = ['', 'default', 'communications']

const listar = (todos: MediaDeviceInfo[], tipo: MediaDeviceKind): Aparelho[] =>
  todos
    .filter((a) => a.kind === tipo && !REPETIDOS.includes(a.deviceId))
    .map((a, i) => ({ id: a.deviceId, nome: a.label || `Aparelho ${i + 1}` }))

/** Os microfones e as saídas de som ligados agora. */
export function useAparelhos(): { microfones: Aparelho[]; saidas: Aparelho[] } {
  const [aparelhos, setAparelhos] = useState<{ microfones: Aparelho[]; saidas: Aparelho[] }>({
    microfones: [],
    saidas: [],
  })
  useEffect(() => {
    let ativo = true
    const buscar = () =>
      void navigator.mediaDevices.enumerateDevices().then((todos) => {
        if (ativo)
          setAparelhos({
            microfones: listar(todos, 'audioinput'),
            saidas: listar(todos, 'audiooutput'),
          })
      })
    buscar()
    navigator.mediaDevices.addEventListener('devicechange', buscar)
    return () => {
      ativo = false
      navigator.mediaDevices.removeEventListener('devicechange', buscar)
    }
  }, [])
  return aparelhos
}
