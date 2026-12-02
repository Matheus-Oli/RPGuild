export const TIPOS_DE_IMAGEM = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function paraBlob(canvas: HTMLCanvasElement, tipo: string): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, 0.9))
}

/**
 * Recorta o centro da imagem na proporção `largura / altura` e reduz até `larguraMaxima`, em WebP
 * (ou JPEG, se o navegador não gerar WebP). A orientação da câmera (EXIF) é aplicada antes.
 */
export async function recortarNaProporcao(
  arquivo: Blob,
  proporcao: number,
  larguraMaxima: number,
): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo)
  const cabeLargura = imagem.width / imagem.height > proporcao
  const origemAltura = cabeLargura ? imagem.height : imagem.width / proporcao
  const origemLargura = cabeLargura ? imagem.height * proporcao : imagem.width
  const largura = Math.round(Math.min(larguraMaxima, origemLargura))
  const altura = Math.round(largura / proporcao)

  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Sem canvas para recortar a imagem.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    imagem,
    (imagem.width - origemLargura) / 2,
    (imagem.height - origemAltura) / 2,
    origemLargura,
    origemAltura,
    0,
    0,
    largura,
    altura,
  )
  imagem.close()

  const webp = await paraBlob(canvas, 'image/webp')
  if (webp?.type === 'image/webp') return webp
  const jpeg = await paraBlob(canvas, 'image/jpeg')
  if (!jpeg) throw new Error('Não foi possível gerar a imagem recortada.')
  return jpeg
}
