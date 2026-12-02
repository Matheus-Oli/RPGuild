import { recortarNaProporcao, TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'

/** Lado da foto de perfil depois do recorte. */
const LADO = 512

export const TIPOS_DE_FOTO = TIPOS_DE_IMAGEM

/** Recorta o quadrado do centro da imagem e reduz para até 512×512 (WebP ou JPEG). */
export function recortarEmQuadrado(arquivo: Blob): Promise<Blob> {
  return recortarNaProporcao(arquivo, 1, LADO)
}
