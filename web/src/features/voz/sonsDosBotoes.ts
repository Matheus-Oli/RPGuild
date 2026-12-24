import { tocarNotas } from '@/lib/tocarNotas'
import { usePreferenciasDeVoz } from './estado'

/** Desligar desce, ligar sobe. O fone é mais grave e tem uma nota a mais que o microfone. */
const NOTAS = {
  microfone: [440, 660],
  fone: [262, 392, 523],
}

/** O TypeScript ainda não conhece; o Safari e o Firefox não têm. */
type ComSaida = AudioContext & { setSinkId?: (id: string) => Promise<void> }

let audio: ComSaida | null = null

/** O som de ligar ou desligar o microfone ou o fone, só para quem clicou, na saída de som da chamada. */
export async function tocarSomDoBotao(botao: keyof typeof NOTAS, ligou: boolean) {
  try {
    audio ??= new AudioContext()
    const contexto = audio
    void contexto.resume()
    // O aparelho escolhido pode não estar ligado: sai pelo padrão.
    await contexto
      .setSinkId?.(usePreferenciasDeVoz.getState().saida)
      .catch(() => contexto.setSinkId?.(''))
    tocarNotas(contexto, ligou ? NOTAS[botao] : [...NOTAS[botao]].reverse())
  } catch {
    // sem som, o botão continua mostrando se está ligado
  }
}
