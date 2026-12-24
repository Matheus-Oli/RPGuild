import pdfMake from 'pdfmake/build/pdfmake'
import type { Content } from 'pdfmake/interfaces'
import { carregarImagens, emDataUrl } from '@/features/documentos/arquivos/imagens'
import type { OpcoesDeRegras } from '@/lib/api/campanhas'
import { carregarLetras, letrasDoPdf } from './fontes'
import type { Pincel } from './pincel'

export interface Retrato {
  src: string
  largura: number
  altura: number
}

/** O que a folha usa além do `data`. */
export interface ContextoDaFolha {
  nome: string
  jogador: string
  retrato: Retrato | null
  anotacoes: string
  catalogo: unknown
  regras: OpcoesDeRegras
}

export type DesenharFolha<D> = (dados: D, contexto: ContextoDaFolha) => Pincel[]

/** A ficha em PDF, com a cara de uma ficha de papel do sistema. */
export async function folhaEmPdf<D>(
  desenhar: DesenharFolha<D>,
  dados: D,
  { retratoUrl, ...resto }: Omit<ContextoDaFolha, 'retrato'> & { retratoUrl: string | null },
): Promise<{ arquivo: Blob; falharam: number }> {
  const [{ imagens, falharam }] = await Promise.all([
    carregarImagens({
      type: 'doc',
      content: retratoUrl ? [{ type: 'image', attrs: { src: retratoUrl } }] : [],
    }),
    carregarLetras(),
  ])
  const imagem = retratoUrl ? imagens.get(retratoUrl) : undefined
  const paginas = desenhar(dados, {
    ...resto,
    retrato: imagem
      ? { src: await emDataUrl(imagem), largura: imagem.largura, altura: imagem.altura }
      : null,
  })
  pdfMake.setFonts(letrasDoPdf())
  const { largura, altura } = paginas[0]
  const arquivo = await pdfMake
    .createPdf({
      info: { title: resto.nome, creator: 'RPGuild' },
      pageSize: { width: largura, height: altura },
      pageMargins: 0,
      defaultStyle: { font: 'Garamond' },
      content: paginas.map((p, i): Content => ({
        svg: p.svg(),
        width: largura,
        absolutePosition: { x: 0, y: 0 },
        ...(i ? { pageBreak: 'before' } : {}),
      })),
    })
    .getBlob()
  return { arquivo, falharam }
}
