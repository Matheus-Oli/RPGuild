import { useMinhaOficina, useSalvos, type LevarDaOficina } from '@/lib/api/oficina'

export const NADA_DA_OFICINA: LevarDaOficina = { items: [], saves: [] }

export const totalDaOficina = (l: LevarDaOficina) => l.items.length + l.saves.length

/** O que a pessoa tem daquele sistema para levar a uma campanha; undefined enquanto carrega. */
export function useDaOficina(sistema: string) {
  const minhas = useMinhaOficina().data
  const salvas = useSalvos().data
  const doSistema = <T extends { system: string; name: string }>(lista: T[]) =>
    lista.filter((i) => i.system === sistema).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return minhas && salvas ? { items: doSistema(minhas), saves: doSistema(salvas) } : undefined
}
