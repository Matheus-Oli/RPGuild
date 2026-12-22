import { useContext } from 'react'
import { ContextoDaFicha, type FichaAberta } from '../contexto'
import type { Mudanca } from '../remendo'

/** Se quem está vendo pode editar a ficha (o mestre vendo a de um jogador só lê). */
export function useEdicao(): boolean {
  return useContext(ContextoDaFicha)?.podeEditar ?? false
}

/** Id para um item novo das listas da ficha. */
export const novoId = () => crypto.randomUUID()

/** O `mudar` dos campos que o mestre também edita: o do dono, ou o do mestre na ficha de um jogador. */
export function useMudarComoMestre<D>(): (mudanca: Mudanca<D>) => void {
  const contexto = useContext(ContextoDaFicha) as FichaAberta<D> | null
  if (!contexto) return () => {}
  return contexto.podeEditar ? contexto.mudarDados : contexto.mudarComoMestre
}
