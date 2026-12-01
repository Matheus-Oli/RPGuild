import { create } from 'zustand'

interface HeroState {
  /** Altura do hero da Início enquanto ele está na tela; `null` nas outras páginas. */
  altura: number | null
  setAltura: (altura: number | null) => void
}

/** O menu fica transparente sobre o hero da Início e ganha fundo depois dele. */
export const useHero = create<HeroState>()((set) => ({
  altura: null,
  setAltura: (altura) => set({ altura }),
}))
