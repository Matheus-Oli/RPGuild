const BARRAS = 44

/**
 * As alturas (%) das barras da onda de uma música. É um desenho, sempre o mesmo para o mesmo id:
 * ler o som de verdade exigiria baixar e decodificar o arquivo todo, e do YouTube nem dá.
 */
export function desenhoDaOnda(id: string): number[] {
  let semente = 2166136261
  for (const letra of id) semente = Math.imul(semente ^ letra.charCodeAt(0), 16777619)
  return Array.from({ length: BARRAS }, (_, i) => {
    semente = Math.imul(semente ^ (semente >>> 15), 2246822519) + 0x9e3779b9
    const acaso = ((semente ^ (semente >>> 13)) >>> 0) / 2 ** 32
    const corpo = 0.55 + 0.45 * Math.sin((i / (BARRAS - 1)) * Math.PI)
    return Math.round(18 + 82 * corpo * acaso)
  })
}
