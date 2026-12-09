import { useCallback, useMemo } from 'react'
import { usePreferencias, useSalvarPreferencias, type CorDaBandeja } from '@/lib/api/preferencias'

/** Tamanho das imagens da bandeja (todas as cores têm o mesmo, então o `FELTRO` vale para todas). */
const LARGURA = 1059
const ALTURA = 884

export interface BandejaDeDados {
  /** O valor do back (`trayColor`); null é a original. */
  valor: CorDaBandeja | null
  nome: string
  /** Imagem grande (1059×884). */
  src: string
  /** Miniatura (240×200) para o seletor. */
  mini: string
}

const pasta = '/img/inicio/'

/**
 * As bandejas: a original (forro vermelho) e as oito cores. Para adicionar uma cor: aceite o valor no
 * back (`RegrasDePreferencias.CoresDaBandeja`), ponha os dois WebP em `public/img/inicio/` (1059×884
 * com o mesmo feltro da original e a miniatura de 240 px de largura), acrescente a entrada aqui e o
 * valor em `CorDaBandeja` (`lib/api/preferencias.ts`).
 */
export const BANDEJAS: BandejaDeDados[] = [
  {
    valor: null,
    nome: 'Original',
    src: `${pasta}bandeja-de-dados.webp`,
    mini: `${pasta}bandeja-de-dados-mini.webp`,
  },
  {
    valor: 'blue',
    nome: 'Azul',
    src: `${pasta}bandeja-de-dados-azul.webp`,
    mini: `${pasta}bandeja-de-dados-azul-mini.webp`,
  },
  {
    valor: 'white',
    nome: 'Branca',
    src: `${pasta}bandeja-de-dados-branca.webp`,
    mini: `${pasta}bandeja-de-dados-branca-mini.webp`,
  },
  {
    valor: 'gold',
    nome: 'Dourada',
    src: `${pasta}bandeja-de-dados-dourada.webp`,
    mini: `${pasta}bandeja-de-dados-dourada-mini.webp`,
  },
  {
    valor: 'black',
    nome: 'Preta',
    src: `${pasta}bandeja-de-dados-preta.webp`,
    mini: `${pasta}bandeja-de-dados-preta-mini.webp`,
  },
  {
    valor: 'pink',
    nome: 'Rosa',
    src: `${pasta}bandeja-de-dados-rosa.webp`,
    mini: `${pasta}bandeja-de-dados-rosa-mini.webp`,
  },
  {
    valor: 'purple',
    nome: 'Roxa',
    src: `${pasta}bandeja-de-dados-roxa.webp`,
    mini: `${pasta}bandeja-de-dados-roxa-mini.webp`,
  },
  {
    valor: 'green',
    nome: 'Verde',
    src: `${pasta}bandeja-de-dados-verde.webp`,
    mini: `${pasta}bandeja-de-dados-verde-mini.webp`,
  },
  {
    valor: 'red',
    nome: 'Vermelha',
    src: `${pasta}bandeja-de-dados-vermelha.webp`,
    mini: `${pasta}bandeja-de-dados-vermelha-mini.webp`,
  },
]

/** A bandeja de um valor do back; valor desconhecido ou null: a original. */
export const bandejaDoValor = (valor: string | null | undefined) =>
  BANDEJAS.find((b) => b.valor === valor) ?? BANDEJAS[0]

/**
 * A bandeja de quem nunca escolheu uma cor, nos sistemas com tema próprio (o pote da bandeja da
 * mesa com o tema ligado). Call of Cthulhu: a verde, que combina com o verde-musgo do dossiê.
 */
const BANDEJA_DOS_SISTEMAS: Record<string, CorDaBandeja> = { coc: 'green' }

/**
 * A imagem da bandeja hexagonal (a da Início e o pote da bandeja da mesa), na cor de quem vê. Sem
 * escolha, a do tema do `sistema` (se houver).
 */
export function useImagemDaBandeja(sistema: string | null = null) {
  const { trayColor } = usePreferencias()
  const valor = trayColor ?? (sistema ? (BANDEJA_DOS_SISTEMAS[sistema] ?? null) : null)
  const bandeja = useMemo(() => bandejaDoValor(valor), [valor])
  return { src: bandeja.src, largura: LARGURA, altura: ALTURA }
}

/** A cor da bandeja escolhida e como trocar (`PUT /api/me/preferences`, com a cor do dado como está). */
export function useCorDaBandeja() {
  const { diceColor, trayColor } = usePreferencias()
  const { mutate } = useSalvarPreferencias()
  const escolhida = useMemo(() => bandejaDoValor(trayColor), [trayColor])
  const escolher = useCallback(
    (valor: CorDaBandeja | null) => mutate({ diceColor, trayColor: valor }),
    [mutate, diceColor],
  )
  return { escolhida, escolher }
}

/** Hexágono do feltro, em frações da imagem (medido na imagem 1059×884): o limite do `Dados3D`. */
export const FELTRO: [number, number][] = [
  [0.241, 0.004],
  [0.755, 0.004],
  [0.989, 0.499],
  [0.753, 0.997],
  [0.246, 0.997],
  [0.024, 0.499],
]
