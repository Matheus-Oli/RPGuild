import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'

const CHAVE = 'rpguild-musica-da-mesa'

interface Memoria {
  volume: number
  mudo: boolean
}

interface VolumeDaMesa extends Memoria {
  setVolume: (volume: number) => void
  alternarMudo: () => void
}

const inicial = lerJson<Partial<Memoria>>(CHAVE, {})

/**
 * O volume e o mudo da música da mesa: são só desta pessoa (ficam no navegador) e valem para todas
 * as campanhas. O mestre não mexe no volume de ninguém.
 */
export const useVolumeDaMesa = create<VolumeDaMesa>()((set, get) => ({
  volume: typeof inicial.volume === 'number' ? Math.min(1, Math.max(0, inicial.volume)) : 0.6,
  mudo: inicial.mudo === true,
  setVolume: (volume) => {
    // Subir o volume tira do mudo, como num controle de volume comum.
    const novo = { volume, mudo: volume === 0 ? get().mudo : false }
    gravarJson(CHAVE, novo)
    set(novo)
  },
  alternarMudo: () => {
    const novo = { volume: get().volume || 0.6, mudo: !get().mudo }
    gravarJson(CHAVE, novo)
    set(novo)
  },
}))
