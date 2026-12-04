/** A imagem da bandeja hexagonal (a da Início e o pote da bandeja da mesa). */
export const IMAGEM_DA_BANDEJA = {
  src: '/img/inicio/bandeja-de-dados.webp',
  largura: 1059,
  altura: 884,
} as const

/** Hexágono do feltro, em frações da imagem (medido na imagem 1059×884): o limite do `Dados3D`. */
export const FELTRO: [number, number][] = [
  [0.241, 0.004],
  [0.755, 0.004],
  [0.989, 0.499],
  [0.753, 0.997],
  [0.246, 0.997],
  [0.024, 0.499],
]
