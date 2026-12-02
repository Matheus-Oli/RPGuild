import { create } from 'zustand'

export type TomDoAviso = 'ok' | 'erro'

interface AvisosState {
  /** Texto do aviso flutuante na tela, ou `null`. */
  texto: string | null
  tom: TomDoAviso
  /** Muda a cada aviso, para o mesmo texto aparecer de novo. */
  id: number
  mostrar: (texto: string, tom?: TomDoAviso) => void
  fechar: () => void
}

/** O aviso flutuante do protótipo ("Perfil atualizado.", "Sua conta foi excluída."...). */
export const useAvisos = create<AvisosState>()((set) => ({
  texto: null,
  tom: 'ok',
  id: 0,
  mostrar: (texto, tom = 'ok') => set((s) => ({ texto, tom, id: s.id + 1 })),
  fechar: () => set({ texto: null }),
}))

/** Mostra o aviso flutuante; `erro` troca o azul pelo vinho e o ✓ pelo alerta. */
export function avisar(texto: string, tom: TomDoAviso = 'ok'): void {
  useAvisos.getState().mostrar(texto, tom)
}
