import { useFichaAberta } from '../../contexto'
import type { DadosDnd2024 } from './dados'
import { numerosDaFicha } from './motor'
import { useCatalogoDaFicha } from './useCatalogoDaFicha'

/** A ficha aberta, com o `data` do D&D 2024. */
export const useDnd = () => useFichaAberta<DadosDnd2024>()

/**
 * Os números da ficha aberta: os do motor quando ela tem `ref` e o catálogo chegou; até lá (e na
 * ficha customizada), os provisórios. Sem esqueleto nem spinner: troca quando o catálogo chega.
 */
export function useNumeros() {
  const { dados } = useDnd()
  return numerosDaFicha(dados, useCatalogoDaFicha(dados))
}

/** O catálogo da ficha aberta (undefined: ficha sem `ref` ou ainda carregando). */
export function useCatalogo() {
  return useCatalogoDaFicha(useDnd().dados)
}
