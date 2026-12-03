import { useFichaAberta } from '../../contexto'
import type { DadosDnd2024 } from './dados'

/** A ficha aberta, com o `data` do D&D 2024. */
export const useDnd = () => useFichaAberta<DadosDnd2024>()
