import type { BlockContent, List, PhrasingContent, Root, RootContent, TableRow } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { ehBloco, gradeDaTabela, hrefDoLink, nivelDoTitulo, temMarca, type No } from './texto'

const html = (value: string): PhrasingContent => ({ type: 'html', value })

/** De fora para dentro. O sublinhado não existe no Markdown: vai como `<u>`, que a importação lê. */
const MARCAS = ['link', 'bold', 'italic', 'strike', 'underline'] as const

const mesmaMarca = (a: No, b: No, marca: string) =>
  temMarca(a, marca) && temMarca(b, marca) && (marca !== 'link' || hrefDoLink(a) === hrefDoLink(b))

const envolver = (marca: string, no: No, filhos: PhrasingContent[]): PhrasingContent[] => {
  switch (marca) {
    case 'link':
      return [{ type: 'link', url: hrefDoLink(no) ?? '', children: filhos as never }]
    case 'bold':
      return [{ type: 'strong', children: filhos }]
    case 'italic':
      return [{ type: 'emphasis', children: filhos }]
    case 'strike':
      return [{ type: 'delete', children: filhos }]
    default:
      return [html('<u>'), ...filhos, html('</u>')]
  }
}

/** Espaço na borda de um trecho com marca sai dele: `**assim **` não vira negrito no Markdown. */
function semEspacoNaBorda(nos: No[]): No[] {
  return nos.flatMap((no) => {
    if (no.type !== 'text' || !no.marks?.length) return [no]
    const [, antes, meio, depois] = /^(\s*)([\s\S]*?)(\s*)$/.exec(no.text ?? '')!
    if (!antes && !depois) return [no]
    return [
      ...(antes ? [{ type: 'text', text: antes }] : []),
      ...(meio ? [{ ...no, text: meio }] : []),
      ...(depois ? [{ type: 'text', text: depois }] : []),
    ]
  })
}

function emLinha(nos: No[], naTabela: boolean, desde = 0): PhrasingContent[] {
  const saida: PhrasingContent[] = []
  for (let i = 0; i < nos.length;) {
    const no = nos[i]
    if (no.type === 'hardBreak') {
      saida.push(naTabela ? html('<br>') : { type: 'break' })
      i++
      continue
    }
    const marca = MARCAS.findIndex((m, n) => n >= desde && temMarca(no, m))
    if (marca < 0) {
      saida.push({ type: 'text', value: no.text ?? '' })
      i++
      continue
    }
    let fim = i + 1
    while (fim < nos.length && mesmaMarca(no, nos[fim], MARCAS[marca])) fim++
    saida.push(...envolver(MARCAS[marca], no, emLinha(nos.slice(i, fim), naTabela, marca + 1)))
    i = fim
  }
  return saida
}

const frase = (no: No, naTabela = false) => emLinha(semEspacoNaBorda(no.content ?? []), naTabela)

const imagem = (no: No): PhrasingContent => ({
  type: 'image',
  url: String(no.attrs?.src ?? ''),
  alt: String(no.attrs?.alt ?? ''),
})

/** A célula do Markdown é uma linha só: os blocos dela se juntam com `<br>`. */
function naCelula(nos: No[], marcador = ''): PhrasingContent[] {
  const partes = nos.flatMap((no): PhrasingContent[][] => {
    if (no.type === 'image') return [[imagem(no)]]
    if (no.type === 'bulletList' || no.type === 'orderedList')
      return (no.content ?? []).map((item, i) =>
        naCelula(item.content ?? [], no.type === 'bulletList' ? '• ' : `${i + 1}) `),
      )
    if (no.content?.some(ehBloco)) return [naCelula(no.content)]
    return [frase(no, true)]
  })
  const juntas = partes.flatMap((p, i) => (i === 0 ? p : [html('<br>'), ...p]))
  return marcador ? [{ type: 'text', value: marcador }, ...juntas] : juntas
}

function tabela(no: No): RootContent {
  const linhas = gradeDaTabela(no).grade.map((linha): TableRow => ({
    type: 'tableRow',
    children: linha.map((c) => ({
      type: 'tableCell',
      children: naCelula(c?.no.content ?? []),
    })),
  }))
  return { type: 'table', children: linhas }
}

function lista(no: No): List {
  return {
    type: 'list',
    ordered: no.type === 'orderedList',
    start: no.type === 'orderedList' ? Number(no.attrs?.start ?? 1) : null,
    spread: false,
    children: (no.content ?? []).map((item) => ({
      type: 'listItem',
      spread: false,
      children: blocos(item.content ?? []) as BlockContent[],
    })),
  }
}

function blocos(nos: No[]): RootContent[] {
  return nos.flatMap((no): RootContent[] => {
    switch (no.type) {
      case 'heading':
        return [{ type: 'heading', depth: nivelDoTitulo(no), children: frase(no) }]
      case 'bulletList':
      case 'orderedList':
        return [lista(no)]
      case 'blockquote':
        return [{ type: 'blockquote', children: blocos(no.content ?? []) as BlockContent[] }]
      case 'image':
        return [{ type: 'paragraph', children: [imagem(no)] }]
      case 'table':
        return no.content?.length ? [tabela(no)] : []
      default:
        return no.content?.length ? [{ type: 'paragraph', children: frase(no) }] : []
    }
  })
}

/** O documento em Markdown (GFM). As imagens continuam sendo links para o endereço delas. */
export function paraMarkdown(titulo: string, conteudo: No): string {
  const raiz: Root = {
    type: 'root',
    children: [
      { type: 'heading', depth: 1, children: [{ type: 'text', value: titulo }] },
      ...blocos(conteudo.content ?? []),
    ],
  }
  return unified()
    .use(remarkGfm)
    .use(remarkStringify, { bullet: '-', emphasis: '*', rule: '-' })
    .stringify(raiz)
}
