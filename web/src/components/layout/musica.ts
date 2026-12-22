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
  /** Escolha da pessoa (salva no navegador). Vem desligada; só toca se ela ligar no botão de som. */
  ligada: boolean
  /** O áudio está tocando de fato (o navegador pode segurar o play até a primeira interação). */
  tocando: boolean
  /** Muda a cada pedido de play feito pelo botão (quando a música está ligada mas o navegador segurou). */
  pedidoDePlay: number
  alternar: () => void
  setTocando: (tocando: boolean) => void
  /** A música da mesa de uma campanha está tocando: a trilha do site pausa enquanto isso. */
  mesaTocando: boolean
}

export const useMusica = create<MusicaState>()((set, get) => ({
  ligada: lerMemoriaDaMusica().on === true,
  tocando: false,
  pedidoDePlay: 0,
  mesaTocando: false,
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
