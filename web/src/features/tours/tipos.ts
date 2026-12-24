import type { NomeDoTour } from '@/lib/api/tours'

/** Um passo do tour: o elemento é achado pelo atributo `data-tour="..."` (nunca por classe CSS). */
export interface PassoDoTour {
  /** O valor do `data-tour` do elemento destacado. */
  alvo: string
  titulo: string
  texto: string
  /** O texto no celular (abaixo de 1024px), quando o elemento lá é outro (ex.: a barra de baixo). */
  textoNoCelular?: string
  /** O elemento é mais alto que a tela (uma seção): a página rola até o topo dele, não ao meio. */
  alto?: boolean
  /** Só no computador (a partir de 1024px): no celular o passo nem entra. */
  soNoPc?: boolean
  /**
   * A versão do tour em que este passo entrou. Quem já viu uma versão menor recebe sozinho só os
   * passos com `desde` maior que ela; sem `desde`, o passo é da primeira versão.
   */
  desde?: number
  /**
   * Deixa o elemento na tela antes de destacá-lo (trocar de aba, abrir uma seção). Roda quando a
   * pessoa chega ao passo; se o elemento não aparecer depois dele, o passo é pulado.
   */
  preparar?: () => Promise<void>
}

/**
 * Um tour guiado. O `id` é o nome da API; ao pôr passos novos, suba a `version` e marque-os com
 * `desde`: quem já viu o tour recebe só eles. Sem nenhum `desde` novo, o tour inteiro abre de novo.
 */
export interface Tour {
  id: NomeDoTour
  version: number
  steps: PassoDoTour[]
}
