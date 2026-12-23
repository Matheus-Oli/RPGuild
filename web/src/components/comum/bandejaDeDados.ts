import { useCallback, useMemo } from 'react'
import { usePreferencias, useSalvarPreferencias, type CorDaBandeja } from '@/lib/api/preferencias'

/** O formato da bandeja: o tamanho das imagens e onde os dados batem. */
export interface FormatoDaBandeja {
  id: 'hexagono' | 'estrela'
  nome: string
  largura: number
  altura: number
  /**
   * O contorno do feltro, no sentido horário a partir do topo, em frações da área dos dados
   * (`.bandeja-dados` e `.bj-dados3d`: 6% para dentro nos lados, 7,1% em cima e 7% embaixo). É o
   * limite do `Dados3D`; pode ter reentrâncias.
   */
  contorno: [number, number][]
  /** Quanto os dados param antes da borda (`folga` do `Dados3D`). */
  folga: number
  /** O tamanho dos dados em relação ao hexágono (`reducao` do `Dados3D`): na estrela cabe menos. */
  reducao: number
}

const HEXAGONO: FormatoDaBandeja = {
  id: 'hexagono',
  nome: 'Hexágono',
  largura: 1059,
  altura: 884,
  contorno: [
    [0.241, 0.004],
    [0.755, 0.004],
    [0.989, 0.499],
    [0.753, 0.997],
    [0.246, 0.997],
    [0.024, 0.499],
  ],
  folga: 0.07,
  reducao: 1,
}

const ESTRELA: FormatoDaBandeja = {
  id: 'estrela',
  nome: 'Estrela',
  largura: 1059,
  altura: 1035,
  contorno: [
    [0.5, 0.066],
    [0.678, 0.342],
    [0.928, 0.4],
    [0.774, 0.619],
    [0.843, 0.937],
    [0.5, 0.79],
    [0.157, 0.937],
    [0.226, 0.619],
    [0.072, 0.4],
    [0.322, 0.342],
  ],
  folga: 0.045,
  reducao: 0.8,
}

export interface BandejaDeDados {
  /** O valor do back (`trayColor`). */
  valor: CorDaBandeja
  /** A cor; o formato está em `formato`. */
  nome: string
  formato: FormatoDaBandeja
  /** Imagem grande, do tamanho do formato. */
  src: string
  /** Miniatura (240 px de largura) para o seletor. */
  mini: string
}

const bandeja = (
  valor: CorDaBandeja,
  nome: string,
  arquivo: string,
  formato: FormatoDaBandeja,
): BandejaDeDados => ({
  valor,
  nome,
  formato,
  src: `/img/inicio/${arquivo}.webp`,
  mini: `/img/inicio/${arquivo}-mini.webp`,
})

/** A de quem não escolheu nenhuma (`trayColor` null). */
const PADRAO = bandeja('red', 'Vermelha', 'bandeja-de-dados-vermelha', HEXAGONO)

/**
 * As bandejas, por formato. Para adicionar uma cor: aceite o valor no back
 * (`RegrasDePreferencias.CoresDaBandeja`), ponha os dois WebP em `public/img/inicio/` (do tamanho do
 * formato, com o feltro no mesmo lugar, e a miniatura de 240 px de largura), acrescente a entrada
 * aqui e o valor em `CorDaBandeja` (`lib/api/preferencias.ts`). Para um formato novo, meça o feltro
 * na imagem e acrescente um `FormatoDaBandeja`: as paredes e o recorte seguem o contorno.
 */
export const BANDEJAS: BandejaDeDados[] = [
  bandeja('blue', 'Azul', 'bandeja-de-dados-azul', HEXAGONO),
  bandeja('white', 'Branca', 'bandeja-de-dados-branca', HEXAGONO),
  bandeja('gold', 'Dourada', 'bandeja-de-dados-dourada', HEXAGONO),
  bandeja('black', 'Preta', 'bandeja-de-dados-preta', HEXAGONO),
  bandeja('pink', 'Rosa', 'bandeja-de-dados-rosa', HEXAGONO),
  bandeja('purple', 'Roxa', 'bandeja-de-dados-roxa', HEXAGONO),
  bandeja('green', 'Verde', 'bandeja-de-dados-verde', HEXAGONO),
  PADRAO,
  bandeja('star-yellow', 'Amarela', 'bandeja-estrela-amarela', ESTRELA),
  bandeja('star-black', 'Preta', 'bandeja-estrela-preta', ESTRELA),
  bandeja('star-white', 'Branca', 'bandeja-estrela-branca', ESTRELA),
  bandeja('star-blue', 'Azul', 'bandeja-estrela-azul', ESTRELA),
  bandeja('star-red', 'Vermelha', 'bandeja-estrela-vermelha', ESTRELA),
  bandeja('star-green', 'Verde', 'bandeja-estrela-verde', ESTRELA),
]

/** As bandejas separadas por formato, na ordem do seletor. */
export const BANDEJAS_POR_FORMATO = [HEXAGONO, ESTRELA].map((formato) => ({
  formato,
  bandejas: BANDEJAS.filter((b) => b.formato === formato),
}))

/** A bandeja de um valor do back; valor desconhecido ou null: a padrão. */
export const bandejaDoValor = (valor: string | null | undefined) =>
  BANDEJAS.find((b) => b.valor === valor) ?? PADRAO

/** A bandeja de quem vê (a da Início e o pote da bandeja da mesa). */
export function useBandejaEscolhida() {
  const { trayColor } = usePreferencias()
  return useMemo(() => bandejaDoValor(trayColor), [trayColor])
}

/** A cor da bandeja escolhida e como trocar (`PUT /api/me/preferences`, com a cor do dado como está). */
export function useCorDaBandeja() {
  const { diceColor } = usePreferencias()
  const { mutate } = useSalvarPreferencias()
  const escolhida = useBandejaEscolhida()
  const escolher = useCallback(
    (valor: CorDaBandeja) => mutate({ diceColor, trayColor: valor }),
    [mutate, diceColor],
  )
  return { escolhida, escolher }
}
