import type { NoDoMapaMental } from '@/lib/api/mapasMentais'

export interface Ponto {
  x: number
  y: number
}

export interface Caixa extends Ponto {
  width: number
  height: number
}

export type Lado = 'esquerda' | 'direita' | 'cima' | 'baixo'

/** Px da letra do texto solto e do traço do desenho, por `size`. */
export const LETRAS = [17, 24, 34, 48] as const
export const TRACOS = [2, 4, 7, 12] as const
export const TAMANHOS = ['Pequeno', 'Médio', 'Grande', 'Enorme'] as const

/** O espaço das barras em volta do quadro. */
export const FOLGA_DAS_BARRAS = { top: '84px', bottom: '130px', x: '72px' } as const

/** O balão de comentário tem sempre este tamanho, e a ponta dele fica embaixo à esquerda (px). */
export const TAMANHO_DO_BALAO = 34

/** O limite da API para `points`. */
const PONTOS_MAXIMO = 12_000

export const centro = (c: Caixa): Ponto => ({ x: c.x + c.width / 2, y: c.y + c.height / 2 })

export const contem = (c: Caixa, p: Ponto) =>
  p.x >= c.x && p.x <= c.x + c.width && p.y >= c.y && p.y <= c.y + c.height

export const encosta = (a: Caixa, b: Caixa, folga = 0) =>
  a.x < b.x + b.width + folga &&
  a.x + a.width + folga > b.x &&
  a.y < b.y + b.height + folga &&
  a.y + a.height + folga > b.y

/** A menor caixa em volta de todas. Null sem nenhuma. */
export function caixaDeTodas(caixas: Caixa[]): Caixa | null {
  if (!caixas.length) return null
  const x = Math.min(...caixas.map((c) => c.x))
  const y = Math.min(...caixas.map((c) => c.y))
  return {
    x,
    y,
    width: Math.max(...caixas.map((c) => c.x + c.width)) - x,
    height: Math.max(...caixas.map((c) => c.y + c.height)) - y,
  }
}

export const caixaEntre = (a: Ponto, b: Ponto): Caixa => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
})

/** De que lado de cada item a linha sai e chega: o que olha para o outro. */
export function ladosDaLigacao(de: Caixa, para: Caixa): [Lado, Lado] {
  const [a, b] = [centro(de), centro(para)]
  // O vão entre os dois em cada direção (negativo: um está na frente do outro).
  const vaoX = Math.abs(a.x - b.x) - (de.width + para.width) / 2
  const vaoY = Math.abs(a.y - b.y) - (de.height + para.height) / 2
  if (vaoX >= vaoY) return a.x <= b.x ? ['direita', 'esquerda'] : ['esquerda', 'direita']
  return a.y <= b.y ? ['baixo', 'cima'] : ['cima', 'baixo']
}

/** O meio do lado do item. No triângulo, o lado inclinado fica para dentro da caixa. */
export function pontoDoLado(c: Caixa, lado: Lado, forma: string | null): Ponto {
  const meio = centro(c)
  const dentro = forma === 'triangulo' ? c.width / 4 : 0
  if (lado === 'esquerda') return { x: c.x + dentro, y: meio.y }
  if (lado === 'direita') return { x: c.x + c.width - dentro, y: meio.y }
  return { x: meio.x, y: lado === 'cima' ? c.y : c.y + c.height }
}

/** Ramer-Douglas-Peucker: tira os pontos que quase não mudam o traço. */
function simplificar(pontos: Ponto[], folga: number): Ponto[] {
  const ficam = new Set([0, pontos.length - 1])
  const fila: [number, number][] = [[0, pontos.length - 1]]
  while (fila.length) {
    const [i, j] = fila.pop()!
    const [a, b] = [pontos[i], pontos[j]]
    const comprimento = Math.hypot(b.x - a.x, b.y - a.y)
    let maior = 0
    let onde = -1
    for (let k = i + 1; k < j; k++) {
      const p = pontos[k]
      const longe = comprimento
        ? Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / comprimento
        : Math.hypot(p.x - a.x, p.y - a.y)
      if (longe > maior) [maior, onde] = [longe, k]
    }
    if (maior > folga) {
      ficam.add(onde)
      fila.push([i, onde], [onde, j])
    }
  }
  return pontos.filter((_, i) => ficam.has(i))
}

/** O traço feito à mão no formato da API: a caixa dele e os pontos dentro dela. */
export function guardarTraco(
  traco: Ponto[],
  folga: number,
): Pick<NoDoMapaMental, 'x' | 'y' | 'width' | 'height' | 'points'> {
  const x = Math.floor(Math.min(...traco.map((p) => p.x)))
  const y = Math.floor(Math.min(...traco.map((p) => p.y)))
  const width = Math.max(1, Math.ceil(Math.max(...traco.map((p) => p.x)) - x))
  const height = Math.max(1, Math.ceil(Math.max(...traco.map((p) => p.y)) - y))
  let points: string
  do {
    points = simplificar(traco, folga)
      .map((p) => `${Math.round((p.x - x) * 10) / 10} ${Math.round((p.y - y) * 10) / 10}`)
      .join(' ')
    folga *= 2
  } while (points.length > PONTOS_MAXIMO)
  // Um toque sem arrastar é um pingo: uma linha precisa de dois pontos.
  return {
    x,
    y,
    width,
    height,
    points: points.includes(' ', points.indexOf(' ') + 1) ? points : `${points} ${points}`,
  }
}

export function lerTraco(points: string): Ponto[] {
  const numeros = points.split(' ').map(Number)
  return Array.from({ length: Math.floor(numeros.length / 2) }, (_, i) => ({
    x: numeros[2 * i],
    y: numeros[2 * i + 1],
  }))
}

/** O `d` do traço, com curvas passando pelo meio de cada par de pontos. */
export function curva(pontos: Ponto[]) {
  if (!pontos.length) return ''
  const [primeiro, ...resto] = pontos
  let d = `M${primeiro.x} ${primeiro.y}`
  resto.forEach((p, i) => {
    const proximo = resto[i + 1]
    d += proximo
      ? `Q${p.x} ${p.y} ${(p.x + proximo.x) / 2} ${(p.y + proximo.y) / 2}`
      : `L${p.x} ${p.y}`
  })
  return d
}
