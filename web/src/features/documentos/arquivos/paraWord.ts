import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type IParagraphOptions,
} from 'docx'
import { tamanhoNoArquivo, type ImagemPronta } from './imagens'
import { gradeDaTabela, hrefDoLink, nivelDoTitulo, temCabecalho, temMarca, type No } from './texto'

const FONTE = 'Georgia'
const VINHO = '7A2430'
/** A largura útil do A4 com margem de 2 cm, em pixels (96 por polegada) e em twips. */
const LARGURA_PX = 642
const LARGURA_TWIPS = 9638
/** O recuo de cada nível de lista ou de citação, em twips (0,63 cm). */
const RECUO = 360

const NIVEIS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3]

interface Contexto {
  imagens: Map<string, ImagemPronta>
  /** O começo de cada lista numerada: cada uma tem a própria contagem. */
  numeradas: number[]
  recuo: number
  citacao: boolean
  negrito: boolean
}

function trechos(nos: No[], ctx: Contexto) {
  return nos.map((no) => {
    if (no.type === 'hardBreak') return new TextRun({ break: 1 })
    const href = hrefDoLink(no)
    const run = new TextRun({
      text: no.text ?? '',
      bold: ctx.negrito || temMarca(no, 'bold') || undefined,
      italics: temMarca(no, 'italic') || undefined,
      strike: temMarca(no, 'strike') || undefined,
      underline: temMarca(no, 'underline') || href ? {} : undefined,
      color: href ? '1F4E79' : undefined,
    })
    return href ? new ExternalHyperlink({ link: href, children: [run] }) : run
  })
}

const paragrafo = (ctx: Contexto, opcoes: IParagraphOptions) =>
  new Paragraph({
    indent: ctx.recuo ? { left: ctx.recuo } : undefined,
    border: ctx.citacao
      ? { left: { style: BorderStyle.SINGLE, size: 12, space: 8, color: VINHO } }
      : undefined,
    ...opcoes,
  })

function itens(no: No, ctx: Contexto): (Paragraph | Table)[] {
  const numerada = no.type === 'orderedList'
  if (numerada) ctx.numeradas.push(Number(no.attrs?.start ?? 1))
  const reference = numerada ? `lista-${ctx.numeradas.length - 1}` : 'marcadores'
  const recuo = ctx.recuo + RECUO
  return (no.content ?? []).flatMap((item) => {
    const [primeiro, ...resto] = item.content ?? []
    const abre = primeiro?.type === 'paragraph'
    return [
      paragrafo(ctx, {
        children: abre ? trechos(primeiro.content ?? [], ctx) : [],
        numbering: { reference, level: 0 },
        indent: { left: recuo, hanging: RECUO },
        spacing: { after: 60 },
      }),
      ...blocos(abre ? resto : (item.content ?? []), { ...ctx, recuo }),
    ]
  })
}

function tabela(no: No, ctx: Contexto): (Paragraph | Table)[] {
  const { grade, colunas } = gradeDaTabela(no)
  if (!grade.length) return []
  const largura = Math.floor(LARGURA_TWIPS / colunas)
  const cabecalho = temCabecalho(no)
  return [
    new Table({
      width: { size: largura * colunas, type: WidthType.DXA },
      columnWidths: Array.from({ length: colunas }, () => largura),
      rows: grade.map(
        (linha, y) =>
          new TableRow({
            tableHeader: cabecalho && y === 0,
            cantSplit: true,
            // A célula mesclada na vertical é escrita uma vez: o `docx` completa as linhas de baixo.
            children: linha.flatMap((c) => {
              if (!c) return []
              const titulo = c.no.type === 'tableHeader'
              const dentro = blocos(c.no.content ?? [], {
                ...ctx,
                recuo: 0,
                citacao: false,
                negrito: titulo,
              })
              // O Word exige que a célula termine num parágrafo.
              if (!(dentro.at(-1) instanceof Paragraph)) dentro.push(new Paragraph({}))
              return [
                new TableCell({
                  children: dentro,
                  columnSpan: c.colunas,
                  rowSpan: c.linhas,
                  width: { size: largura * c.colunas, type: WidthType.DXA },
                  margins: { top: 40, bottom: 40, left: 100, right: 100 },
                  shading: titulo ? { fill: 'EFE6D2' } : undefined,
                }),
              ]
            }),
          }),
      ),
    }),
    new Paragraph({ spacing: { after: 60 } }),
  ]
}

function blocos(nos: No[], ctx: Contexto): (Paragraph | Table)[] {
  return nos.flatMap((no): (Paragraph | Table)[] => {
    switch (no.type) {
      case 'heading':
        return [
          paragrafo(ctx, {
            heading: NIVEIS[nivelDoTitulo(no) - 1],
            children: trechos(no.content ?? [], ctx),
          }),
        ]
      case 'bulletList':
      case 'orderedList':
        return itens(no, ctx)
      case 'blockquote':
        return blocos(no.content ?? [], { ...ctx, recuo: ctx.recuo + RECUO, citacao: true })
      case 'image': {
        const imagem = ctx.imagens.get(String(no.attrs?.src))
        if (!imagem) return []
        const { largura, altura } = tamanhoNoArquivo(no, imagem, LARGURA_PX, 1)
        return [
          paragrafo(ctx, {
            children: [
              new ImageRun({
                type: imagem.tipo,
                data: imagem.dados,
                transformation: { width: Math.round(largura), height: Math.round(altura) },
              }),
            ],
          }),
        ]
      }
      case 'table':
        return tabela(no, ctx)
      default:
        return [paragrafo(ctx, { children: trechos(no.content ?? [], ctx) })]
    }
  })
}

const estiloDeTitulo = (size: number, before: number) => ({
  run: { font: FONTE, size, bold: true, color: VINHO },
  paragraph: { spacing: { before, after: 100 }, keepNext: true },
})

/** O documento em Word (.docx). */
export function paraWord(
  titulo: string,
  conteudo: No,
  imagens: Map<string, ImagemPronta>,
): Promise<Blob> {
  const ctx: Contexto = { imagens, numeradas: [], recuo: 0, citacao: false, negrito: false }
  const corpo = blocos(conteudo.content ?? [], ctx)
  const nivel = (format: (typeof LevelFormat)[keyof typeof LevelFormat], text: string) => ({
    level: 0,
    format,
    text,
    alignment: AlignmentType.LEFT,
  })
  return Packer.toBlob(
    new Document({
      title: titulo,
      creator: 'RPGuild',
      styles: {
        default: {
          document: { run: { font: FONTE, size: 22 }, paragraph: { spacing: { after: 120 } } },
          title: estiloDeTitulo(44, 0),
          heading1: estiloDeTitulo(32, 280),
          heading2: estiloDeTitulo(27, 220),
          heading3: estiloDeTitulo(23, 180),
        },
      },
      numbering: {
        config: [
          { reference: 'marcadores', levels: [nivel(LevelFormat.BULLET, '•')] },
          ...ctx.numeradas.map((start, i) => ({
            reference: `lista-${i}`,
            levels: [{ ...nivel(LevelFormat.DECIMAL, '%1.'), start }],
          })),
        ],
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 },
              margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
            },
          },
          children: [
            new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(titulo)] }),
            ...corpo,
          ],
        },
      ],
    }),
  )
}
