import { CHEFES } from './chefes'
import { CRIATURAS_1 } from './criaturas1'
import { CRIATURAS_2 } from './criaturas2'
import type { GrupoDeNpc, ModeloDeNpc } from './modelo'
import { VILOES_HIGH } from './viloes-high'
import { VILOES_NATURAL } from './viloes-natural'
import { VILOES_TECHNO } from './viloes-techno'

/** O bestiário pronto (passo 19): criaturas do livro básico, Exemplos de Chefes e vilões dos Atlas. */
export const CRIATURAS: ModeloDeNpc[] = [...CRIATURAS_1, ...CRIATURAS_2]
export const GRUPOS_DE_CHEFES: GrupoDeNpc[] = CHEFES
export const VILOES: GrupoDeNpc[] = [...VILOES_HIGH, ...VILOES_NATURAL, ...VILOES_TECHNO]

export const NOME_DO_ATLAS = {
  high: 'Atlas High Fantasy',
  natural: 'Atlas Natural Fantasy',
  techno: 'Atlas Techno Fantasy',
} as const
