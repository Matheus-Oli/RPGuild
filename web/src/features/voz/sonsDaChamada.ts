import { tocarNotas } from '@/lib/tocarNotas'
import { usePreferenciasDeVoz } from './estado'

/** Um som para cada ação: ligar e entrar sobem, desligar e sair descem. */
const NOTAS = {
  'ligar-microfone': [440, 660],
  'desligar-microfone': [660, 440],
  'ligar-fone': [262, 392, 523],
  'desligar-fone': [523, 392, 262],
  entrar: [392, 523, 659, 784],
  sair: [784, 659, 523, 392],
}

/** O TypeScript ainda não conhece; o Safari e o Firefox não têm. */
type ComSaida = AudioContext & { setSinkId?: (id: string) => Promise<void> }

let audio: ComSaida | null = null

/** Toca o som da ação só neste navegador, na saída de som da chamada. */
export async function tocarSomDaChamada(acao: keyof typeof NOTAS) {
  try {
    audio ??= new AudioContext()
    const contexto = audio
    void contexto.resume()
    // O aparelho escolhido pode não estar ligado: sai pelo padrão.
    await contexto
      .setSinkId?.(usePreferenciasDeVoz.getState().saida)
      .catch(() => contexto.setSinkId?.(''))
    tocarNotas(contexto, NOTAS[acao])
  } catch {
    // sem som, a tela continua mostrando o que mudou
  }
}
