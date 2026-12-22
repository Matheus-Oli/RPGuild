import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'

const CHAVE = 'rpguild-som-das-mensagens'

interface SomState {
  ligado: boolean
  alternar: () => void
}

/** O som de mensagem nova: ligado por padrão, a escolha fica no navegador. */
export const useSomDasMensagens = create<SomState>()((set, get) => ({
  ligado: lerJson(CHAVE, true),
  alternar: () => {
    const ligado = !get().ligado
    gravarJson(CHAVE, ligado)
    set({ ligado })
    if (ligado) tocar()
  },
}))

let aberta: string | null = null

/** A conversa que está na tela agora (null ao sair dela). */
export function mostrarConversa(id: string | null) {
  aberta = id
}

/** A pessoa está olhando para essa conversa: não precisa de som nem de contador. */
export const conversaNaTela = (id: string) => aberta === id && document.hasFocus()

let audio: AudioContext | null = null

/** Duas notas curtas e baixas, feitas na hora (sem arquivo para baixar). */
function tocar() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
    const agora = audio.currentTime
    for (const [nota, atraso] of [
      [660, 0],
      [880, 0.09],
    ]) {
      const som = audio.createOscillator()
      const volume = audio.createGain()
      som.type = 'sine'
      som.frequency.value = nota
      volume.gain.setValueAtTime(0.0001, agora + atraso)
      volume.gain.exponentialRampToValueAtTime(0.09, agora + atraso + 0.015)
      volume.gain.exponentialRampToValueAtTime(0.0001, agora + atraso + 0.22)
      som.connect(volume).connect(audio.destination)
      som.start(agora + atraso)
      som.stop(agora + atraso + 0.24)
    }
  } catch {
    // navegador sem Web Audio: fica só o contador
  }
}

/** Com o site aberto em várias abas, só uma toca (a que pega a trava). */
export function tocarSomDeMensagem() {
  if (!lerJson(CHAVE, true)) return
  if (!navigator.locks) {
    tocar()
    return
  }
  void navigator.locks.request(CHAVE, { ifAvailable: true }, async (trava) => {
    if (!trava) return
    tocar()
    await new Promise((fim) => window.setTimeout(fim, 500))
  })
}
