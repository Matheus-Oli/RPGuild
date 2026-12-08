import { createContext, useContext } from 'react'
import type { ModoDaRolagem, Rolagem } from '@/lib/api/rolagens'
import type { TesteDaFicha } from '../sistemas/tipos'

/** O que os cards precisam para rolar: quem não é dono da ficha não rola. */
export interface RolarNaFicha {
  podeRolar: boolean
  /** O seletor Normal/Vantagem/Desvantagem da bandeja (entra na dica do botão de rolar). */
  modo: ModoDaRolagem
  /** Rola e devolve a rolagem quando os dados terminam de cair (null: não rolou). */
  rolar: (teste: TesteDaFicha) => Promise<Rolagem | null>
}

export const ContextoDasRolagens = createContext<RolarNaFicha>({
  podeRolar: false,
  modo: 'normal',
  rolar: () => Promise.resolve(null),
})

export const useRolarNaFicha = () => useContext(ContextoDasRolagens)
