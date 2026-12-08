export const TIPOS_DE_IMAGEM = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

/** Um retângulo da imagem, em pixels da imagem original (já na orientação da câmera). */
export interface AreaDaImagem {
  x: number
  y: number
  width: number
  height: number
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, 0.9))
}

/**
 * Recorta a `area` escolhida no editor, na proporção `largura / altura`, e reduz até
 * `larguraMaxima`, em WebP (ou JPEG, se o navegador não gerar WebP). A orientação da câmera (EXIF)
 * é aplicada antes, como no editor.
 */
export async function recortarArea(
  arquivo: Blob,
  area: AreaDaImagem,
  proporcao: number,
  larguraMaxima: number,
): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo)
  const largura = Math.round(Math.min(larguraMaxima, area.width))
  const altura = Math.round(largura / proporcao)

  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Sem canvas para recortar a imagem.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(imagem, area.x, area.y, area.width, area.height, 0, 0, largura, altura)
  imagem.close()

  const webp = await paraBlob(canvas, 'image/webp')
  if (webp?.type === 'image/webp') return webp
  const jpeg = await paraBlob(canvas, 'image/jpeg')
  if (!jpeg) throw new Error('Não foi possível gerar a imagem recortada.')
  return jpeg
}
