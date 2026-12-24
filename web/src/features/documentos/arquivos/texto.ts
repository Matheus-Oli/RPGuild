import type { JSONContent } from '@tiptap/react'

/** Um nó do TipTap. */
export type No = JSONContent

export const ehBloco = (no: No) => no.type !== 'text' && no.type !== 'hardBreak'

/** O texto puro de um nó (as quebras de linha viram `\n`). */
export const textoPuro = (no: No): string =>
  no.type === 'text'
    ? (no.text ?? '')
    : no.type === 'hardBreak'
      ? '\n'
      : (no.content ?? []).map(textoPuro).join('')

export const temMarca = (no: No, tipo: string) => !!no.marks?.some((m) => m.type === tipo)

export const hrefDoLink = (no: No): string | null =>
  (no.marks?.find((m) => m.type === 'link')?.attrs?.href as string | undefined) ?? null

export const nivelDoTitulo = (no: No) =>
  Math.min(3, Math.max(1, Number(no.attrs?.level) || 1)) as 1 | 2 | 3

export interface CelulaNaGrade {
  no: No
  colunas: number
  linhas: number
}

/**
 * A tabela como uma grade cheia: cada casa tem a célula que começa ali ou null (a casa coberta por
 * uma célula mesclada). Todas as linhas saem com o mesmo número de colunas.
 */
export function gradeDaTabela(tabela: No): { grade: (CelulaNaGrade | null)[][]; colunas: number } {
  const linhas = tabela.content ?? []
  const grade: (CelulaNaGrade | null | undefined)[][] = linhas.map(() => [])
  linhas.forEach((linha, y) => {
    let x = 0
    for (const no of linha.content ?? []) {
      while (grade[y][x] !== undefined) x++
      const colunas = Math.max(1, Number(no.attrs?.colspan) || 1)
      const altura = Math.min(Math.max(1, Number(no.attrs?.rowspan) || 1), linhas.length - y)
      for (let dy = 0; dy < altura; dy++)
        for (let dx = 0; dx < colunas; dx++) grade[y + dy][x + dx] = null
      grade[y][x] = { no, colunas, linhas: altura }
      x += colunas
    }
  })
  const colunas = Math.max(1, ...grade.map((l) => l.length))
  const vazia = (): CelulaNaGrade => ({ no: { type: 'tableCell' }, colunas: 1, linhas: 1 })
  return {
    colunas,
    grade: grade.map((l) =>
      Array.from({ length: colunas }, (_, x) => (l[x] === undefined ? vazia() : l[x])),
    ),
  }
}

/** A primeira linha é de títulos (todas as células são `tableHeader`). */
export const temCabecalho = (tabela: No) => {
  const primeira = tabela.content?.[0]?.content ?? []
  return primeira.length > 0 && primeira.every((c) => c.type === 'tableHeader')
}
