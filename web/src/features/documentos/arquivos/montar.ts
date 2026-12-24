import type { No } from './texto'

/** Peças para montar um documento por código (a ficha baixada usa os mesmos arquivos do documento). */

const texto = (text: string, negrito = false): No[] =>
  text ? [{ type: 'text', text, ...(negrito ? { marks: [{ type: 'bold' }] } : {}) }] : []

const paragrafo = (content: No[]): No => ({ type: 'paragraph', content })

export const titulo = (level: 1 | 2 | 3, nome: string): No => ({
  type: 'heading',
  attrs: { level },
  content: texto(nome),
})

/** O texto que a pessoa escreveu, um parágrafo por linha; vazio não aparece. */
export const textoLivre = (t: string): No[] =>
  t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => paragrafo(texto(l)))

type Valor = string | number | null | undefined | false

const temValor = (v: Valor): v is string | number =>
  v !== null && v !== undefined && v !== false && String(v).trim() !== ''

/** "Rótulo: valor", com o rótulo em negrito; sem valor, não aparece. */
export const campo = (rotulo: string, valor: Valor): No[] =>
  temValor(valor)
    ? [paragrafo([...texto(`${rotulo}: `, true), ...texto(String(valor).trim())])]
    : []

export const lista = (itens: Valor[]): No[] => {
  const cheios = itens.filter(temValor)
  return cheios.length
    ? [
        {
          type: 'bulletList',
          content: cheios.map((i) => ({
            type: 'listItem',
            content: [paragrafo(texto(String(i).trim()))],
          })),
        },
      ]
    : []
}

export function tabela(cabecalho: string[], linhas: Valor[][]): No[] {
  if (!linhas.length) return []
  const celula = (type: string, v: Valor): No => ({
    type,
    content: [paragrafo(texto(temValor(v) ? String(v).trim() : ''))],
  })
  return [
    {
      type: 'table',
      content: [
        { type: 'tableRow', content: cabecalho.map((c) => celula('tableHeader', c)) },
        ...linhas.map((l) => ({
          type: 'tableRow',
          content: l.map((v) => celula('tableCell', v)),
        })),
      ],
    },
  ]
}

/** Uma parte da ficha: o título só aparece se houver algo dentro. */
export const secao = (nome: string, ...partes: No[][]): No[] => {
  const dentro = partes.flat()
  return dentro.length ? [titulo(1, nome), ...dentro] : []
}

export const subsecao = (nome: string, ...partes: No[][]): No[] => {
  const dentro = partes.flat()
  return dentro.length ? [titulo(2, nome), ...dentro] : []
}

/** Junta com " · " só o que tem valor. */
export const juntar = (...partes: Valor[]) => partes.filter(temValor).join(' · ')
