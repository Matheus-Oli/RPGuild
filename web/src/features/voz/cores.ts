import type { Participante } from '@/lib/api/chamada'

/** Uma para cada pessoa que cabe na chamada, todas escuras o bastante para o texto claro por cima. */
const CORES = [
  '#2f6db0',
  '#a83232',
  '#2f7d4a',
  '#b3541e',
  '#7a4bb0',
  '#127a7a',
  '#b03a78',
  '#8f6a10',
]

const sorteio = (userId: string) =>
  [...userId].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 9973, 7) % CORES.length

/**
 * A cor de cada pessoa, por `userId`: a mesma em todos os navegadores. Se a cor já tem dono, quem chegou depois fica com
 * a próxima livre, então ninguém repete.
 */
export function coresDaChamada(pessoas: Participante[]): Record<string, string> {
  const cores: Record<string, string> = {}
  const usadas = new Set<number>()
  for (const { userId } of pessoas) {
    let i = sorteio(userId)
    while (usadas.has(i) && usadas.size < CORES.length) i = (i + 1) % CORES.length
    usadas.add(i)
    cores[userId] = CORES[i]
  }
  return cores
}
