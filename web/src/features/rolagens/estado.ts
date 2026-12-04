import { useEffect } from 'react'
import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import type { DestinoDosDados } from './destino'

interface EstadoDaBandeja {
  /** A campanha com a bandeja aberta nesta aba, ou null. */
  abertaEm: string | null
  /** O pote da bandeja aberta: enquanto existir, as rolagens da pessoa animam nele, não na tela. */
  pote: DestinoDosDados | null
  abrir: (campanhaId: string) => void
  fechar: () => void
  setPote: (pote: DestinoDosDados | null) => void
}

/** A bandeja da mesa desta aba (uma só, da campanha na tela). */
export const useBandeja = create<EstadoDaBandeja>()((set) => ({
  abertaEm: null,
  pote: null,
  abrir: (campanhaId) => set({ abertaEm: campanhaId }),
  fechar: () => set({ abertaEm: null }),
  setPote: (pote) => set({ pote }),
}))

/**
 * A bandeja de uma tela (ficha ou página da campanha): se está aberta e como abrir e fechar. Ao
 * sair da tela, ela fecha (e o `CloseTray` sai junto).
 */
export function useBandejaDaTela(campanhaId: string) {
  const aberta = useBandeja((s) => s.abertaEm === campanhaId)
  const { abrir, fechar } = useBandeja.getState()

  useEffect(() => () => useBandeja.getState().fechar(), [campanhaId])

  return {
    aberta,
    abrir: () => abrir(campanhaId),
    fechar,
    alternar: () => (aberta ? fechar() : abrir(campanhaId)),
  }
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
