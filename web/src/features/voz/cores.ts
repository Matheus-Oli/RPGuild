import type { Participante } from '@/lib/api/chamada'
import { useConversas } from '@/lib/api/conversas'

/** Mais do que cabe na chamada (8), todas escuras o bastante para o texto claro por cima. */
const CORES = [
  '#2f6db0',
  '#a83232',
  '#2f7d4a',
  '#b3541e',
  '#7a4bb0',
  '#127a7a',
  '#b03a78',
  '#8f6a10',
  '#4a59b8',
  '#5f7320',
  '#8a4a5c',
  '#3d6675',
]

const sorteio = (userId: string) =>
  [...userId].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 9973, 7) % CORES.length

/** A cor de cada pessoa, por `userId`: a mesma em todos os navegadores e, até 12 pessoas, sem repetir. */
export function coresDe(pessoas: { userId: string }[]): Record<string, string> {
  const cores: Record<string, string> = {}
  const usadas = new Set<number>()
  const ids = [...new Set(pessoas.map((p) => p.userId))].sort()
  for (const userId of ids) {
    let i = sorteio(userId)
    while (usadas.has(i) && usadas.size < CORES.length) i = (i + 1) % CORES.length
    usadas.add(i)
    cores[userId] = CORES[i]
  }
  return cores
}

/** As cores de quem está na chamada: as mesmas do chat de texto da campanha. */
export function useCoresDaChamada(
  campanhaId: string | undefined,
  pessoas: Participante[],
): Record<string, string> {
  const conversa = useConversas().data?.find((c) => c.campaignId === campanhaId)
  return coresDe([...(conversa?.members ?? []), ...pessoas])
}
