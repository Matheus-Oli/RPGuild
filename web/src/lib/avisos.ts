import { create } from 'zustand'

export type TomDoAviso = 'ok' | 'erro'

/** Botão do aviso (ex.: "Desfazer" depois de excluir um item da ficha). */
export interface AcaoDoAviso {
  rotulo: string
  aoClicar: () => void
}

interface AvisosState {
  /** Texto do aviso flutuante na tela, ou `null`. */
  texto: string | null
  tom: TomDoAviso
  acao: AcaoDoAviso | null
  /** Muda a cada aviso, para o mesmo texto aparecer de novo. */
  id: number
  mostrar: (texto: string, tom?: TomDoAviso, acao?: AcaoDoAviso) => void
  fechar: () => void
}

/** O aviso flutuante do protótipo ("Perfil atualizado.", "Sua conta foi excluída."...). */
export const useAvisos = create<AvisosState>()((set) => ({
  texto: null,
  tom: 'ok',
  acao: null,
  id: 0,
  mostrar: (texto, tom = 'ok', acao) =>
    set((s) => ({ texto, tom, acao: acao ?? null, id: s.id + 1 })),
  fechar: () => set({ texto: null, acao: null }),
}))

/** Mostra o aviso flutuante; `erro` troca o azul pelo vinho e o ✓ pelo alerta. */
export function avisar(texto: string, tom: TomDoAviso = 'ok'): void {
  useAvisos.getState().mostrar(texto, tom)
}

/** Aviso com o botão "Desfazer" (fica mais tempo na tela). Clicar desfaz e fecha o aviso. */
export function avisarComDesfazer(texto: string, desfazer: () => void): void {
  useAvisos.getState().mostrar(texto, 'ok', { rotulo: 'Desfazer', aoClicar: desfazer })
}
