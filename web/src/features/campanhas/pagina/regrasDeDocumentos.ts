import type { NoDaArvore } from '@/lib/api/documentos'

/** No máximo 2 níveis de pastas: a raiz (0), uma pasta da raiz (1) e uma subpasta (2). */
export const NIVEL_MAXIMO_DE_PASTA = 2

export const NOME_DA_PASTA_MAXIMO = 80
export const TITULO_DO_DOCUMENTO_MAXIMO = 120

export interface AlvoDaExclusao {
  tipo: 'folder' | 'document'
  id: string
  nome: string
  /** Quantos itens a pasta tem dentro (para o aviso). */
  itens: number
}

/** Quantos itens tem uma pasta, contando as subpastas e o que há dentro delas. */
export function contarItens(nos: NoDaArvore[]): number {
  return nos.reduce((n, no) => n + 1 + (no.type === 'folder' ? contarItens(no.items) : 0), 0)
}
