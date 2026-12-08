import { useContext } from 'react'
import { ContextoDaFicha } from '../contexto'

/** Se quem está vendo pode editar a ficha (o mestre vendo a de um jogador só lê). */
export function useEdicao(): boolean {
  return useContext(ContextoDaFicha)?.podeEditar ?? false
}

/** Id para um item novo das listas da ficha. */
export const novoId = () => crypto.randomUUID()
