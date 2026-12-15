import { createContext, useContext } from 'react'
import type { ModoDaRolagem, Rolagem } from '@/lib/api/rolagens'
import type { TesteDaFicha } from '../sistemas/tipos'

/** Call of Cthulhu: a rolagem força outra, fracassada. */
export interface OpcoesDeRolar {
  forcar?: { rolagemId: string; nota: string }
}

/** O que os cards precisam para rolar: quem não é dono da ficha não rola. */
export interface RolarNaFicha {
  podeRolar: boolean
  /** O seletor Normal/Vantagem/Desvantagem da bandeja (entra na dica do botão de rolar). */
  modo: ModoDaRolagem
  /**
   * Da próxima rolagem. Call of Cthulhu: dados de bônus (positivo) ou de penalidade (negativo).
   * Fabula Ultima: o modificador situacional (−2, 0 ou +2).
   */
  extras: number
  /** Rola e devolve a rolagem quando os dados terminam de cair (null: não rolou). */
  rolar: (teste: TesteDaFicha, opcoes?: OpcoesDeRolar) => Promise<Rolagem | null>
}

export const ContextoDasRolagens = createContext<RolarNaFicha>({
  podeRolar: false,
  modo: 'normal',
  extras: 0,
  rolar: () => Promise.resolve(null),
})

export const useRolarNaFicha = () => useContext(ContextoDasRolagens)
