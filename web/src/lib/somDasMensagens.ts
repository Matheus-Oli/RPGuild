import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import { tocarNotas } from '@/lib/tocarNotas'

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

function tocar() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
    tocarNotas(audio, [660, 880])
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
