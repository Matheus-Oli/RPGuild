import { create } from 'zustand'
import type { Tocador } from '@/lib/api/musicas'

/** O vídeo do YouTube na janelinha: numa troca, o que toca ainda fica até sumir. */
export interface VideoDaMesa {
  tocador: Tocador
  entrada: { inicio: number; ms: number }
  /** O vídeo está sumindo (`desde` no relógio deste navegador). */
  saida: { desde: number; ms: number } | null
}

export const useVideoDaMesa = create<{ video: VideoDaMesa | null }>()(() => ({ video: null }))
