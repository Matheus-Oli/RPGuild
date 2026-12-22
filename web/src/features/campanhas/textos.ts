import type { Papel, Sistema } from '@/lib/api/campanhas'

/** Nome curto do sistema nas etiquetas ("D&D 2024"); o nome completo fica no seletor. */
const SIGLAS: Record<string, string> = {
  dnd2024: 'D&D 2024',
  ordem2: 'Ordem Paranormal 2',
  t20: 'Tormenta 20',
  coc: 'Call of Cthulhu',
  deadlands: 'Deadlands',
  fu: 'Fabula Ultima',
}

export function siglaDoSistema(sistema: Sistema): string {
  return SIGLAS[sistema.slug] ?? sistema.name
}

/** Rótulo curto da dica do avatar: "Mestre · você", "Jogador". */
export function papelNaDica(papel: Papel, ehVoce: boolean): string {
  return `${papel === 'gm' ? 'Mestre' : 'Jogador'}${ehVoce ? ' · você' : ''}`
}

/** "Ana", "Ana e Bia", "Ana, Bia e Caio". */
export function listaDeNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}
