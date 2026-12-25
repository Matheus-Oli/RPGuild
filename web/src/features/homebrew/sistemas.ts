import type { TipoDoSistema } from './tipos'
import { TIPOS_DO_COC } from './coc/tipos'
import { TIPOS_DO_DND } from './dnd2024/tipos'
import { TIPOS_DO_FU } from './fu/tipos'

/** Os tipos de criação de cada sistema, na ordem das abas. */
const TIPOS: Record<string, TipoDoSistema[]> = {
  coc: TIPOS_DO_COC,
  dnd2024: TIPOS_DO_DND,
  fu: TIPOS_DO_FU,
}

export const tiposDoSistema = (sistema: string) => TIPOS[sistema] ?? []
