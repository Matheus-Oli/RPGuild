import { createContext, useContext } from 'react'
import type { Ficha } from '@/lib/api/fichas'
import type { Mudanca } from './remendo'

/** A ficha aberta na tela, já lida pelo sistema da campanha. */
export interface FichaAberta<D = unknown> {
  ficha: Ficha
  /** O `data` lido pela definição do sistema (com os padrões no que faltar). */
  dados: D
  /** Só o dono edita; o mestre vendo a ficha de um jogador só lê. */
  podeEditar: boolean
  /** Muda o `data` (salva sozinho, ~600 ms depois). Listas vão inteiras. */
  mudarDados: (mudanca: Mudanca<D>) => void
  /** Quem vê é o mestre da campanha (pode ser a ficha de um jogador). */
  mestre: boolean
  /**
   * O mestre vendo a ficha de um jogador: muda só o que a API deixa o mestre mudar (Fabula Ultima: os
   * status, em `data.statuses`). O dono usa `mudarDados`.
   */
  mudarComoMestre: (remendo: Mudanca<D>) => void
  /** Muda o `notes` (a aba Anotações). */
  mudarNotas: (mudanca: Mudanca<Record<string, unknown>>) => void
  /**
   * Os cards estão no assistente de criação (rascunho na memória, sem ficha na API): escondem as
   * ações de jogo (lançar, invocar), que gastariam MP do rascunho.
   */
  naCriacao?: boolean
}

export const ContextoDaFicha = createContext<FichaAberta | null>(null)

/** A ficha aberta, com o tipo do `data` do sistema (`useFichaAberta<DadosDnd2024>()`). */
export function useFichaAberta<D>(): FichaAberta<D> {
  const ficha = useContext(ContextoDaFicha)
  if (!ficha) throw new Error('useFichaAberta fora da página da ficha')
  return ficha as FichaAberta<D>
}
