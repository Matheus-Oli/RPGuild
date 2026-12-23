import type { ComoJoga } from '@/lib/api/me'

/** "Costuma jogar como", na ordem da tela. */
export const COMO_JOGA: { valor: ComoJoga; rotulo: string }[] = [
  { valor: 'gm', rotulo: 'Mestre' },
  { valor: 'player', rotulo: 'Jogador' },
  { valor: 'both', rotulo: 'Mestre e jogador' },
]

export const nomeDeComoJoga = (valor: ComoJoga) =>
  COMO_JOGA.find((c) => c.valor === valor)?.rotulo ?? null
