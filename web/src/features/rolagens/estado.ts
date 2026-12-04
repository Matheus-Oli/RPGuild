import { useEffect } from 'react'
import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import type { DestinoDosDados } from './destino'

interface EstadoDaBandeja {
  /** A campanha com a bandeja aberta nesta aba, ou null. */
  abertaEm: string | null
  /** O pote da bandeja aberta: enquanto existir, as rolagens da pessoa animam nele, não na tela. */
  pote: DestinoDosDados | null
  /** Até quando a pessoa espera para rolar de novo pela bandeja (4 s, ou o `Retry-After`). */
  esperaAte: number
  abrir: (campanhaId: string) => void
  fechar: () => void
  setPote: (pote: DestinoDosDados | null) => void
  esperar: (ms: number) => void
}

/** A bandeja da mesa desta aba (uma só, da campanha na tela). */
export const useBandeja = create<EstadoDaBandeja>()((set) => ({
  abertaEm: null,
  pote: null,
  esperaAte: 0,
  abrir: (campanhaId) => set({ abertaEm: campanhaId }),
  fechar: () => set({ abertaEm: null }),
  setPote: (pote) => set({ pote }),
  esperar: (ms) => set({ esperaAte: Date.now() + ms }),
}))

/** A bandeja de uma campanha: se está aberta e como abrir e fechar. */
export function useBandejaDaTela(campanhaId: string) {
  const aberta = useBandeja((s) => s.abertaEm === campanhaId)
  const { abrir, fechar } = useBandeja.getState()

  return {
    aberta,
    abrir: () => abrir(campanhaId),
    fechar,
    alternar: () => (aberta ? fechar() : abrir(campanhaId)),
  }
}

/**
 * Para a tela (ficha ou página da campanha): ao sair dela, a bandeja fecha (o painel desmonta e o
 * `CloseTray` sai junto).
 */
export function useFecharBandejaAoSair(campanhaId: string) {
  useEffect(() => () => useBandeja.getState().fechar(), [campanhaId])
}

const CHAVE_DO_SOM = 'rpguild-som-dados'

interface SomDosDados {
  ligado: boolean
  alternar: () => void
}

/** O som dos dados (pote e tela da ficha): preferência de cada pessoa, salva no navegador. */
export const useSomDosDados = create<SomDosDados>()((set, get) => ({
  ligado: lerJson(CHAVE_DO_SOM, true),
  alternar: () => {
    const ligado = !get().ligado
    gravarJson(CHAVE_DO_SOM, ligado)
    set({ ligado })
  },
}))
