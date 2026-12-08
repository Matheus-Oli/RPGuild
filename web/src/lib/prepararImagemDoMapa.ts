import { LIMITE_DA_IMAGEM } from './api/uploads'
import type { AreaDaImagem } from './recortarImagem'

/** Tipos aceitos para o mapa (sem GIF). */
export const TIPOS_DO_MAPA = ['image/jpeg', 'image/png', 'image/webp']

/** O lado menor mínimo da imagem do mapa (e do recorte dela). */
export const LADO_MENOR_MINIMO = 800
const LADO_MAIOR_MAXIMO = 3000
const QUALIDADES = [0.85, 0.8, 0.75, 0.7, 0.65, 0.6]
const MENSAGEM_DO_LADO_MENOR = 'A imagem precisa ter pelo menos 800 px no lado menor.'

/** A imagem não serve para o mapa: a mensagem vai direto para a pessoa. */
export class ImagemDoMapaRecusada extends Error {}

function paraWebp(canvas: HTMLCanvasElement, qualidade: number): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, 'image/webp', qualidade))
}

/**
 * Confere a imagem escolhida antes de abrir o editor: só JPG, PNG ou WebP, com pelo menos 800 px no
 * lado menor (o recorte não pode ficar menor que isso).
 */
export async function conferirImagemDoMapa(arquivo: Blob): Promise<void> {
  if (!TIPOS_DO_MAPA.includes(arquivo.type)) {
    throw new ImagemDoMapaRecusada('Use uma imagem JPG, PNG ou WebP.')
  }
  const imagem = await createImageBitmap(arquivo)
  const ladoMenor = Math.min(imagem.width, imagem.height)
  imagem.close()
  if (ladoMenor < LADO_MENOR_MINIMO) throw new ImagemDoMapaRecusada(MENSAGEM_DO_LADO_MENOR)
}

/**
 * Prepara o recorte do mapa no navegador: recusa se o lado menor tiver menos de 800 px, reduz até
 * 3000 px no lado maior (mantendo a proporção) e converte para WebP, baixando a qualidade de 0.85
 * até 0.6 enquanto passar de 5 MB. A orientação da câmera (EXIF) é aplicada antes, como no editor.
 */
export async function prepararImagemDoMapa(arquivo: Blob, area: AreaDaImagem): Promise<Blob> {
  if (!TIPOS_DO_MAPA.includes(arquivo.type)) {
    throw new ImagemDoMapaRecusada('Use uma imagem JPG, PNG ou WebP.')
  }
  if (Math.min(area.width, area.height) < LADO_MENOR_MINIMO) {
    throw new ImagemDoMapaRecusada(MENSAGEM_DO_LADO_MENOR)
  }

  const imagem = await createImageBitmap(arquivo)
  try {
    const escala = Math.min(1, LADO_MAIOR_MAXIMO / Math.max(area.width, area.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(area.width * escala)
    canvas.height = Math.round(area.height * escala)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Sem canvas para preparar a imagem.')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      imagem,
      area.x,
      area.y,
      area.width,
      area.height,
      0,
      0,
      canvas.width,
      canvas.height,
    )

    for (const qualidade of QUALIDADES) {
      const webp = await paraWebp(canvas, qualidade)
      if (!webp || webp.type !== 'image/webp') throw new Error('O navegador não gerou WebP.')
      if (webp.size <= LIMITE_DA_IMAGEM) return webp
    }
    throw new ImagemDoMapaRecusada('A imagem é grande demais, mesmo compactada (máx. 5 MB).')
  } finally {
    imagem.close()
  }
}
