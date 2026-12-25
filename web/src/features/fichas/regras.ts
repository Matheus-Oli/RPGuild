import type { Ficha } from '@/lib/api/fichas'
/** Volta para a seção Fichas da página da campanha. */
export const linkDasFichas = (campanhaId: string) => `/campanhas/${campanhaId}#sec-fichas`

/** Personagem pronto que está com um jogador (com o mestre, ele é o dono e nada trava). */
export const prontaComJogador = (ficha: Pick<Ficha, 'isReady' | 'isNpc'>) =>
  ficha.isReady && !ficha.isNpc
