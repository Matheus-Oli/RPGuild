import { createContext, useContext } from 'react'

/** A criação aberta é de um "personagem pronto" (o mestre cria para um jogador usar). */
export const ContextoDaPronta = createContext(false)

/** O título do assistente e do formulário simples. */
export function useTituloDaCriacao(npc: boolean): string {
  const pronta = useContext(ContextoDaPronta)
  return pronta ? 'Novo personagem pronto' : npc ? 'Novo NPC' : 'Nova ficha'
}
