import dejavu from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'
import dejavuNegrito from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url'
import garamond from '@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff?url'
import garamondItalico from '@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff?url'
import garamondNegrito from '@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff?url'
import garamondNegritoItalico from '@fontsource/eb-garamond/files/eb-garamond-latin-700-italic.woff?url'
import pdfMake from 'pdfmake/build/pdfmake'
import type { Content, ContentText, Decoration, TableCell } from 'pdfmake/interfaces'
import { tamanhoNoArquivo, type ImagemPronta } from './imagens'
import {
  gradeDaTabela,
  hrefDoLink,
  nivelDoTitulo,
  temCabecalho,
  temMarca,
  textoPuro,
  type CelulaNaGrade,
  type No,
} from './texto'

const VINHO = '#7a2430'
const LINHA = '#b9a98a'
/** A4 com margem de 2 cm, em pontos. */
const MARGEM = 57
const LARGURA = 595 - 2 * MARGEM

/** A EB Garamond do site só traz o alfabeto latino; o resto (setas, símbolos, grego, cirílico) vai na DejaVu. */
const FORA_DA_GARAMOND =
  /[^\n\u0020-\u007e\u00a0-\u00ff\u0131\u0152\u0153\u2013\u2014\u2018-\u201e\u2020-\u2022\u2026\u2039\u203a\u20ac\u2122\u2212]+/gu

/** Emoji colorido não existe em nenhuma das duas: some, em vez de virar um quadrado vazio. */
const EMOJI = /[\u{1f000}-\u{1faff}]|\ufe0f|\u200d/gu

const RECUO_DA_CELULA = 6
/** A largura média de uma letra da Garamond, com folga para o negrito, em relação ao tamanho. */
const LETRA = 0.55

interface Contexto {
  imagens: Map<string, ImagemPronta>
  largura: number
}

/** O texto em pedaços, cada um na fonte que tem as letras dele. */
function porFonte(original: string, estilo: Partial<ContentText>): ContentText[] {
  const texto = original.replace(EMOJI, '')
  const saida: ContentText[] = []
  let fim = 0
  for (const m of texto.matchAll(FORA_DA_GARAMOND)) {
    if (m.index > fim) saida.push({ ...estilo, text: texto.slice(fim, m.index) })
    saida.push({ ...estilo, text: m[0], font: 'DejaVu' })
    fim = m.index + m[0].length
  }
  if (fim < texto.length) saida.push({ ...estilo, text: texto.slice(fim) })
  return saida
}

function trechos(nos: No[]): ContentText[] {
  return nos.flatMap((no) => {
    if (no.type === 'hardBreak') return [{ text: '\n' }]
    const link = hrefDoLink(no)
    const riscos: Decoration[] = [
      ...(temMarca(no, 'underline') || link ? (['underline'] as const) : []),
      ...(temMarca(no, 'strike') ? (['lineThrough'] as const) : []),
    ]
    return porFonte(no.text ?? '', {
      ...(temMarca(no, 'bold') ? { bold: true } : {}),
      ...(temMarca(no, 'italic') ? { italics: true } : {}),
      ...(riscos.length ? { decoration: riscos } : {}),
      ...(link ? { link, color: '#1f4e79' } : {}),
    })
  })
}

/** Parágrafo vazio também ocupa uma linha, como no editor. */
const linha = (no: No) => (no.content?.length ? trechos(no.content) : '\u00a0')

const temImagem = (no: No): boolean => no.type === 'image' || !!no.content?.some(temImagem)

/**
 * A largura de cada coluna, pelo texto dela: a maior palavra cabe inteira e o resto do espaço vai
 * para quem tem mais texto. Com colunas demais para a página, a letra diminui (até 7).
 */
function medirColunas(grade: (CelulaNaGrade | null)[][], colunas: number, largura: number) {
  const palavra = Array.from({ length: colunas }, () => 3)
  const texto = Array.from({ length: colunas }, () => 3)
  for (const linha of grade)
    linha.forEach((c, x) => {
      if (!c || c.colunas > 1) return
      for (const t of (c.no.content ?? []).map(textoPuro)) {
        const maior = Math.max(0, ...t.split(/\s+/).map((p) => p.length))
        palavra[x] = Math.max(palavra[x], Math.min(maior + 1, 24))
        texto[x] = Math.max(texto[x], Math.min(t.length, 60))
      }
      if (temImagem(c.no)) palavra[x] = texto[x] = 24
    })
  const livre = largura - colunas * (2 * RECUO_DA_CELULA + 1)
  const soma = (v: number[]) => v.reduce((a, b) => a + b, 0)
  const fonte = Math.max(7, Math.min(12, livre / (soma(palavra) * LETRA)))
  const minimos = palavra.map((n) => n * LETRA * fonte)
  const sobra = livre - soma(minimos)
  if (sobra < 0) return { fonte, larguras: minimos.map((m) => (m * livre) / soma(minimos)) }
  const faltam = texto.map((n, i) => Math.max(0, n * LETRA * fonte - minimos[i]))
  const falta = soma(faltam)
  return {
    fonte,
    larguras: minimos.map((m, i) =>
      falta > sobra ? m + (faltam[i] * sobra) / falta : m + faltam[i] + (sobra - falta) / colunas,
    ),
  }
}

function tabela(no: No, ctx: Contexto): Content[] {
  const { grade, colunas } = gradeDaTabela(no)
  if (!grade.length) return []
  const { fonte, larguras } = medirColunas(grade, colunas, ctx.largura)
  // Linha curta não se divide entre duas páginas; a comprida precisa poder.
  const curtas = grade.every((l) =>
    l.every((c) => !c || (textoPuro(c.no).length < 400 && !temImagem(c.no))),
  )
  return [
    {
      margin: [0, 2, 0, 10],
      fontSize: fonte,
      table: {
        widths: larguras,
        dontBreakRows: curtas,
        headerRows: temCabecalho(no) && grade[0].every((c) => !c || c.linhas === 1) ? 1 : 0,
        body: grade.map((l) =>
          l.map((c, x): TableCell => {
            if (!c) return {}
            const titulo = c.no.type === 'tableHeader'
            return {
              stack: blocos(c.no.content ?? [], {
                ...ctx,
                largura:
                  larguras.slice(x, x + c.colunas).reduce((a, b) => a + b, 0) +
                  (c.colunas - 1) * (2 * RECUO_DA_CELULA + 1),
              }),
              colSpan: c.colunas,
              rowSpan: c.linhas,
              ...(titulo ? { bold: true, fillColor: '#efe6d2' } : {}),
            }
          }),
        ),
      },
      layout: {
        hLineColor: () => LINHA,
        vLineColor: () => LINHA,
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        paddingTop: () => 3,
        paddingBottom: () => 0,
        paddingLeft: () => RECUO_DA_CELULA,
        paddingRight: () => RECUO_DA_CELULA,
      },
    },
  ]
}

function blocos(nos: No[], ctx: Contexto): Content[] {
  return nos.flatMap((no): Content[] => {
    switch (no.type) {
      case 'heading':
        return [{ text: linha(no), style: `titulo${nivelDoTitulo(no)}` }]
      case 'bulletList':
      case 'orderedList': {
        const itens = (no.content ?? []).map((item) => ({
          stack: blocos(item.content ?? [], { ...ctx, largura: ctx.largura - 16 }),
        }))
        const margin: [number, number, number, number] = [0, 0, 0, 2]
        return no.type === 'bulletList'
          ? [{ ul: itens, margin }]
          : [{ ol: itens, start: Number(no.attrs?.start ?? 1), margin }]
      }
      case 'blockquote':
        return [
          {
            margin: [0, 2, 0, 8],
            color: '#5a4a3a',
            table: {
              widths: ['*'],
              body: [[{ stack: blocos(no.content ?? [], { ...ctx, largura: ctx.largura - 14 }) }]],
            },
            layout: {
              hLineWidth: () => 0,
              vLineWidth: (i) => (i === 0 ? 1.6 : 0),
              vLineColor: () => VINHO,
              paddingLeft: () => 12,
              paddingTop: () => 2,
              paddingBottom: () => 0,
            },
          },
        ]
      case 'image': {
        const src = String(no.attrs?.src)
        const imagem = ctx.imagens.get(src)
        if (!imagem) return []
        const { largura, altura } = tamanhoNoArquivo(no, imagem, ctx.largura, 0.75)
        // Uma imagem mais alta que a página diminui até caber nela.
        const escala = Math.min(1, 700 / altura)
        return [{ image: src, width: largura * escala, margin: [0, 4, 0, 8] }]
      }
      case 'table':
        return tabela(no, ctx)
      default:
        return [{ text: linha(no), margin: [0, 0, 0, 6] }]
    }
  })
}

const ehTitulo = (no: { style?: unknown }) =>
  typeof no.style === 'string' && no.style.startsWith('titulo')

function emDataUrl(imagem: ImagemPronta): Promise<string> {
  return new Promise((ok, falha) => {
    const leitor = new FileReader()
    leitor.onload = () => ok(leitor.result as string)
    leitor.onerror = () => falha(leitor.error ?? new Error('Falha ao ler a imagem.'))
    leitor.readAsDataURL(
      new Blob([imagem.dados], { type: imagem.tipo === 'png' ? 'image/png' : 'image/jpeg' }),
    )
  })
}

/** O documento em PDF (A4), com texto de verdade: dá para buscar e copiar. */
export async function paraPdf(
  titulo: string,
  conteudo: No,
  imagens: Map<string, ImagemPronta>,
): Promise<Blob> {
  const endereco = (caminho: string) => new URL(caminho, window.location.href).href
  // São 1,4 MB: só é baixada quando o texto tem alguma letra que a Garamond não tem.
  const precisaDaDejaVu = `${titulo}${JSON.stringify(conteudo)}`.search(FORA_DA_GARAMOND) >= 0
  pdfMake.setFonts({
    Garamond: {
      normal: endereco(garamond),
      italics: endereco(garamondItalico),
      bold: endereco(garamondNegrito),
      bolditalics: endereco(garamondNegritoItalico),
    },
    ...(precisaDaDejaVu
      ? {
          DejaVu: {
            normal: endereco(dejavu),
            italics: endereco(dejavu),
            bold: endereco(dejavuNegrito),
            bolditalics: endereco(dejavuNegrito),
          },
        }
      : {}),
  })
  const prontas = await Promise.all(
    [...imagens].map(async ([src, i]) => [src, await emDataUrl(i)] as const),
  )
  const estilo = (fontSize: number, antes: number) => ({
    fontSize,
    bold: true,
    color: VINHO,
    margin: [0, antes, 0, 5] as [number, number, number, number],
  })
  return pdfMake
    .createPdf({
      info: { title: titulo, creator: 'RPGuild' },
      pageSize: 'A4',
      pageMargins: MARGEM,
      defaultStyle: { font: 'Garamond', fontSize: 12, lineHeight: 1.15 },
      styles: {
        titulo: estilo(24, 0),
        titulo1: estilo(18, 12),
        titulo2: estilo(15, 9),
        titulo3: estilo(13, 7),
      },
      images: Object.fromEntries(prontas),
      footer: (pagina, total) => ({
        text: `${pagina} de ${total}`,
        alignment: 'center',
        fontSize: 9,
        color: '#7d6f5c',
        margin: [0, 22, 0, 0],
      }),
      // Um título (ou um título e o subtítulo dele) nunca fica sozinho no pé da página.
      pageBreakBefore: (no, { getFollowingNodesOnPage }) =>
        ehTitulo(no) && getFollowingNodesOnPage().every(ehTitulo),
      content: [
        { text: porFonte(titulo, {}), style: 'titulo' },
        ...blocos(conteudo.content ?? [], { imagens, largura: LARGURA }),
      ],
    })
    .getBlob()
}
