import { createContext, useContext } from 'react'
import type { TesteDaFicha } from '../sistemas/tipos'

/** O que os cards precisam para rolar: quem não é dono da ficha não rola. */
export interface RolarNaFicha {
  podeRolar: boolean
  rolar: (teste: TesteDaFicha) => void
}

export const ContextoDasRolagens = createContext<RolarNaFicha>({
  podeRolar: false,
  rolar: () => {},
})

export const useRolarNaFicha = () => useContext(ContextoDasRolagens)
