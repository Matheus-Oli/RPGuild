import { createContext, useContext } from 'react'
import type { EditorDoQuadro } from './EditorDoQuadro'

/** Os selos do item que abrem alguma coisa. */
export type Selo = 'nota' | 'link' | 'comentarios'

/** Quem abriu a conversa de um item. */
export type Autores = ReadonlyMap<string, { nome: string; userId: string | null }>

export interface QuadroNaTela {
  editor: EditorDoQuadro
  podeEditar: boolean
  autores?: Autores
  aoAbrirSelo?: (id: string, selo: Selo) => void
}

export const ContextoDoQuadro = createContext<QuadroNaTela | null>(null)

/** O quadro em volta de um item ou de uma ligação. */
export const useQuadro = () => useContext(ContextoDoQuadro)!
