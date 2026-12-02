/** Lado da foto de perfil depois do recorte. */
const LADO = 512

export const TIPOS_DE_FOTO = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function paraBlob(canvas: HTMLCanvasElement, tipo: string): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, 0.9))
}

/**
 * Recorta o quadrado do centro da imagem e reduz para até 512×512, em WebP (ou JPEG, se o
 * navegador não gerar WebP). A orientação da câmera (EXIF) é aplicada antes.
 */
export async function recortarEmQuadrado(arquivo: Blob): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo)
  const menor = Math.min(imagem.width, imagem.height)
  const lado = Math.min(LADO, menor)
  const canvas = document.createElement('canvas')
  canvas.width = lado
  canvas.height = lado
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Sem canvas para recortar a foto.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    imagem,
    (imagem.width - menor) / 2,
    (imagem.height - menor) / 2,
    menor,
    menor,
    0,
    0,
    lado,
    lado,
  )
  imagem.close()

  const webp = await paraBlob(canvas, 'image/webp')
  if (webp?.type === 'image/webp') return webp
  const jpeg = await paraBlob(canvas, 'image/jpeg')
  if (!jpeg) throw new Error('Não foi possível gerar a foto recortada.')
  return jpeg
}
