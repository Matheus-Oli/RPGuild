import { useFichaAberta } from '../../contexto'
import type { DadosFu } from './dados'

/** A ficha aberta, com o `data` do Fabula Ultima. */
export const useFu = () => useFichaAberta<DadosFu>()
