import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'

const CHAVE = 'rpguild-musica'

interface Memoria {
  /** A pessoa ligou a música pelo botão de som. */
  on?: boolean
  /** Onde a música parou, para continuar de onde estava. */
  t?: number
}

export const lerMemoriaDaMusica = () => lerJson<Memoria>(CHAVE, {})
export const gravarMemoriaDaMusica = (extra: Memoria) =>
  gravarJson(CHAVE, { ...lerMemoriaDaMusica(), ...extra })

interface MusicaState {
  /** Escolha da pessoa (salva no navegador). Vem ligada; só fica desligada se ela desligar no botão de som. */
  ligada: boolean
  /** O áudio está tocando de fato (o navegador pode segurar o play até a primeira interação). */
  tocando: boolean
  /** Muda a cada pedido de play feito pelo botão (quando a música está ligada mas o navegador segurou). */
  pedidoDePlay: number
  alternar: () => void
  setTocando: (tocando: boolean) => void
}

export const useMusica = create<MusicaState>()((set, get) => ({
  ligada: lerMemoriaDaMusica().on !== false,
  tocando: false,
  pedidoDePlay: 0,
  alternar: () => {
    const { ligada: estava, tocando, pedidoDePlay } = get()
    if (estava && !tocando) {
      set({ pedidoDePlay: pedidoDePlay + 1 })
      return
    }
    const ligada = !estava
    gravarMemoriaDaMusica({ on: ligada })
    set({ ligada })
  },
  setTocando: (tocando) => set({ tocando }),
}))
