/*
 * O que os materiais Pedra, Osso, Escovado e Brasa desenham na face do dado. O acaso é sempre o mesmo
 * para a mesma face, então o dado não muda de uma rolagem para outra.
 */

export type Pintura = (c: CanvasRenderingContext2D, lado: number, face: number) => void

/** Números de 0 a 1 que se repetem para a mesma semente. */
function acaso(semente: number) {
  let n = semente * 7919 + 13
  return () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
}

/** Fendas tortas, que afinam até o fim. */
function fendas(
  c: CanvasRenderingContext2D,
  lado: number,
  face: number,
  { cor, largura, quantas }: { cor: string; largura: number; quantas: number },
) {
  const PEDACOS = 14
  const sorte = acaso(face)
  c.strokeStyle = cor
  c.lineCap = 'round'
  for (let i = 0; i < quantas; i++) {
    let x = sorte() * lado
    let y = sorte() * lado
    let rumo = sorte() * 2 * Math.PI
    for (let p = 0; p < PEDACOS; p++) {
      c.lineWidth = (largura * (1.3 - p / PEDACOS) * lado) / 512
      c.beginPath()
      c.moveTo(x, y)
      rumo += (sorte() - 0.5) * 1.5
      x += Math.cos(rumo) * lado * 0.045
      y += Math.sin(rumo) * lado * 0.045
      c.lineTo(x, y)
      c.stroke()
    }
  }
}

export const pintarPedra: Pintura = (c, lado, face) => {
  const sorte = acaso(face)
  for (let i = 0; i < 5200; i++) {
    c.fillStyle =
      sorte() > 0.5
        ? `rgba(255,255,255,${0.05 + sorte() * 0.2})`
        : `rgba(0,0,0,${0.06 + sorte() * 0.28})`
    const grao = ((1 + sorte() * sorte() * 6) * lado) / 512
    c.fillRect(sorte() * lado, sorte() * lado, grao, grao)
  }
  fendas(c, lado, face, { cor: 'rgba(0,0,0,.35)', largura: 2.4, quantas: 5 })
}

export const pintarOsso: Pintura = (c, lado, face) => {
  c.globalCompositeOperation = 'multiply'
  const meio = lado / 2
  const borda = c.createRadialGradient(meio, meio, lado * 0.1, meio, meio, lado * 0.62)
  borda.addColorStop(0, '#ffffff')
  borda.addColorStop(1, '#a88752')
  c.fillStyle = borda
  c.fillRect(0, 0, lado, lado)
  fendas(c, lado, face, { cor: 'rgba(90,55,20,.5)', largura: 1.6, quantas: 7 })
}

export const pintarEscovado: Pintura = (c, lado, face) => {
  const sorte = acaso(face)
  for (let i = 0; i < 900; i++) {
    c.fillStyle =
      sorte() > 0.5 ? `rgba(255,255,255,${sorte() * 0.22})` : `rgba(0,0,0,${sorte() * 0.22})`
    c.fillRect(
      (sorte() - 0.3) * lado,
      sorte() * lado,
      lado * (0.2 + sorte() * 0.6),
      (lado / 512) * 1.4,
    )
  }
}

/** O carvão por baixo das fendas acesas. */
export const pintarCarvao: Pintura = (c, lado) => {
  c.fillStyle = 'rgba(14,10,10,.8)'
  c.fillRect(0, 0, lado, lado)
}

/** As fendas acesas da Brasa, por cima dos números (que também acendem). */
export const pintarBrasa =
  (cor: string): Pintura =>
  (c, lado, face) => {
    c.globalCompositeOperation = 'lighten'
    c.shadowColor = cor
    c.shadowBlur = lado * 0.03
    fendas(c, lado, face, { cor, largura: 5, quantas: 11 })
  }
