import type { No } from './texto'

export interface ImagemPronta {
  dados: Uint8Array<ArrayBuffer>
  tipo: 'png' | 'jpg'
  /** Tamanho em pixels do documento (o que a pessoa escolheu ao redimensionar, ou o natural). */
  largura: number
  altura: number
}

/** Quantas imagens são buscadas ao mesmo tempo. */
const POR_VEZ = 4

const coletar = (no: No, achadas: No[] = []): No[] => {
  if (no.type === 'image' && typeof no.attrs?.src === 'string') achadas.push(no)
  no.content?.forEach((f) => coletar(f, achadas))
  return achadas
}

/** PNG e JPEG vão como estão; WebP e GIF viram JPEG, que o Word e o PDF sabem mostrar. */
async function preparar(src: string): Promise<ImagemPronta> {
  const resposta = await fetch(src)
  if (!resposta.ok) throw new Error(`Imagem indisponível (${resposta.status}).`)
  const blob = await resposta.blob()
  const bitmap = await createImageBitmap(blob)
  try {
    const { width: largura, height: altura } = bitmap
    const direto = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : null
    let arquivo: Blob = blob
    if (!direto) {
      const canvas = document.createElement('canvas')
      canvas.width = largura
      canvas.height = altura
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Sem canvas.')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, largura, altura)
      ctx.drawImage(bitmap, 0, 0)
      const jpeg = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.88))
      if (!jpeg) throw new Error('Não foi possível converter a imagem.')
      arquivo = jpeg
    }
    return {
      dados: new Uint8Array(await arquivo.arrayBuffer()),
      tipo: direto ?? 'jpg',
      largura,
      altura,
    }
  } finally {
    bitmap.close()
  }
}

/** As imagens do conteúdo, prontas para o arquivo. A que falhar fica de fora (e é contada). */
export async function carregarImagens(
  conteudo: No,
): Promise<{ imagens: Map<string, ImagemPronta>; falharam: number }> {
  const fila = [...new Set(coletar(conteudo).map((n) => n.attrs!.src as string))]
  const imagens = new Map<string, ImagemPronta>()
  let falharam = 0
  const trabalhar = async () => {
    for (let src = fila.shift(); src; src = fila.shift()) {
      try {
        imagens.set(src, await preparar(src))
      } catch {
        falharam++
      }
    }
  }
  await Promise.all(Array.from({ length: POR_VEZ }, trabalhar))
  return { imagens, falharam }
}

/** O tamanho da imagem no arquivo, na unidade de `maximo`, sem passar da largura da página. */
export function tamanhoNoArquivo(no: No, imagem: ImagemPronta, maximo: number, porPixel: number) {
  const proporcao = imagem.altura / imagem.largura
  const largura = Math.min(maximo, (Number(no.attrs?.width) || imagem.largura) * porPixel)
  return { largura, altura: largura * proporcao }
}

export function emDataUrl(imagem: ImagemPronta): Promise<string> {
  return new Promise((ok, falha) => {
    const leitor = new FileReader()
    leitor.onload = () => ok(leitor.result as string)
    leitor.onerror = () => falha(leitor.error ?? new Error('Falha ao ler a imagem.'))
    leitor.readAsDataURL(
      new Blob([imagem.dados], { type: imagem.tipo === 'png' ? 'image/png' : 'image/jpeg' }),
    )
  })
}
