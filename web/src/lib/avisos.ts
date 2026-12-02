import { create } from 'zustand'

interface AvisosState {
  /** Texto do aviso flutuante na tela, ou `null`. */
  texto: string | null
  /** Muda a cada aviso, para o mesmo texto aparecer de novo. */
  id: number
  mostrar: (texto: string) => void
  fechar: () => void
}

/** O aviso flutuante do protótipo ("Perfil atualizado.", "Sua conta foi excluída."...). */
export const useAvisos = create<AvisosState>()((set) => ({
  texto: null,
  id: 0,
  mostrar: (texto) => set((s) => ({ texto, id: s.id + 1 })),
  fechar: () => set({ texto: null }),
}))

export function avisar(texto: string): void {
  useAvisos.getState().mostrar(texto)
}
