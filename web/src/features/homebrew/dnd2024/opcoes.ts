import { ATRIBUTOS } from '@/features/fichas/sistemas/dnd2024/dados'
import { NOME_DO_ATRIBUTO, NOME_DO_TIPO_DE_DANO } from '@/features/fichas/sistemas/dnd2024/textos'

export const OPCOES_DE_ATRIBUTO = ATRIBUTOS.map((a) => ({
  valor: a,
  rotulo: NOME_DO_ATRIBUTO[a].nome,
}))

export const OPCOES_DE_DANO = Object.entries(NOME_DO_TIPO_DE_DANO).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}))
