import { createContext, useContext } from 'react'
import type { Rolagem } from '@/lib/api/rolagens'
import type { TesteDaFicha } from '../sistemas/tipos'

/** O que os cards precisam para rolar: quem não é dono da ficha não rola. */
export interface RolarNaFicha {
  podeRolar: boolean
  /** Rola e devolve a rolagem quando os dados terminam de cair (null: não rolou). */
  rolar: (teste: TesteDaFicha) => Promise<Rolagem | null>
}

export const ContextoDasRolagens = createContext<RolarNaFicha>({
  podeRolar: false,
  rolar: () => Promise.resolve(null),
})

export const useRolarNaFicha = () => useContext(ContextoDasRolagens)
