import { TIPOS_DE_IMAGEM } from './recortarImagem'

/** O maior lado da foto que sobe (px) e o peso dela. O Storage é pequeno: cabem umas 2 mil fotos por GB. */
const LADO_MAXIMO = 1600
const PESO_MAXIMO = 500 * 1024
/** O GIF sobe como veio, para não perder a animação. */
const GIF_MAXIMO = 1024 * 1024
/** Um arquivo maior que isto pode travar o navegador do celular ao abrir. */
const ORIGINAL_MAXIMO = 30 * 1024 * 1024
const QUALIDADES = [0.82, 0.7, 0.58, 0.45]

/** A foto não serve: a mensagem vai direto para a pessoa. */
export class FotoRecusada extends Error {}

export interface FotoPronta {
  imagem: Blob
  width: number
  height: number
}

function gerar(canvas: HTMLCanvasElement, tipo: string, qualidade: number): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, qualidade))
}

function desenhar(foto: ImageBitmap, lado: number): HTMLCanvasElement {
  const escala = Math.min(1, lado / Math.max(foto.width, foto.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(foto.width * escala))
  canvas.height = Math.max(1, Math.round(foto.height * escala))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new FotoRecusada('Não foi possível preparar essa foto. Tente outra.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(foto, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** O Safari não gera WebP: vai JPEG, que não tem transparência (o fundo vira branco). */
function comFundoBranco(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}

/**
 * Reduz a foto no navegador antes de subir: até 1600 px no maior lado e 500 KB, em WebP (ou JPEG).
 * Gerar de novo também tira os dados escondidos do arquivo, como o lugar onde a foto foi feita.
 */
export async function prepararFoto(arquivo: File): Promise<FotoPronta> {
  if (!TIPOS_DE_IMAGEM.includes(arquivo.type)) {
    throw new FotoRecusada('Use uma imagem PNG, JPEG, WebP ou GIF.')
  }
  const ehGif = arquivo.type === 'image/gif'
  if (ehGif && arquivo.size > GIF_MAXIMO) {
    throw new FotoRecusada('O GIF passa de 1 MB. Escolha um menor.')
  }
  if (arquivo.size > ORIGINAL_MAXIMO) {
    throw new FotoRecusada('A foto passa de 30 MB. Escolha uma menor.')
  }

  const foto = await createImageBitmap(arquivo).catch(() => {
    throw new FotoRecusada('Não foi possível ler essa imagem. Tente outra.')
  })
  try {
    if (ehGif) return { imagem: arquivo, width: foto.width, height: foto.height }
    // Uma foto cheia de detalhe pode não caber nem na pior qualidade: aí ela diminui.
    for (let lado = LADO_MAXIMO; lado >= 400; lado /= 2) {
      const canvas = desenhar(foto, lado)
      const { width, height } = canvas
      let tipo = 'image/webp'
      for (const qualidade of QUALIDADES) {
        let imagem = await gerar(canvas, tipo, qualidade)
        if (tipo === 'image/webp' && imagem?.type !== tipo) {
          tipo = 'image/jpeg'
          comFundoBranco(canvas)
          imagem = await gerar(canvas, tipo, qualidade)
        }
        if (imagem && imagem.size <= PESO_MAXIMO) return { imagem, width, height }
      }
    }
    throw new FotoRecusada('Não foi possível reduzir essa foto. Tente outra.')
  } finally {
    foto.close()
  }
}
