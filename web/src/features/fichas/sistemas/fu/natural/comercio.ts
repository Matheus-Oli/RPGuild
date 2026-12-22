import type { DadosFu } from '../dados'

/**
 * Os Pontos de Comércio do Merchant (Atlas Natural Fantasy, p. 158–163). Começa com 2; o máximo é
 * NP em Winds of Commerce + 3. Depois de descansar onde há comércio, recebe NP + 1. Os assentamentos
 * ajudados (Por um Futuro Melhor) têm prosperidade, que libera efeitos aos 10, 15 e 20 ou mais. Efeitos nossos, resumidos.
 */

export const PONTOS_INICIAIS_DE_COMERCIO = 2

export const maximoDePontos = (npVentos: number) => npVentos + 3

/** O que se ganha ao descansar onde há comércio. */
export const ganhoDoDescanso = (npVentos: number) => npVentos + 1

export const EFEITOS_DA_PROSPERIDADE: { a: number; texto: string }[] = [
  {
    a: 10,
    texto:
      'A 1 dia de viagem: quando você ou um aliado paga um custo em zênites, ele cai à metade.',
  },
  {
    a: 15,
    texto:
      'A 1 dia de viagem: vocês descansam sem gastar zênites e os testes de viagem na área nunca usam dado maior que d8.',
  },
  {
    a: 20,
    texto: 'A 1 dia de viagem: um vilão que gasta Pontos de Ultima na área gasta o dobro.',
  },
]

/** Prosperidade a partir da qual os custos em zenit caem à metade, e a partir da qual descansar é de graça. */
export const PROSPERIDADE_DA_METADE = 10
export const PROSPERIDADE_DO_DESCANSO = 15

/**
 * Um custo em zenit no povoado atual da ficha (Atlas Natural Fantasy, p. 168): com prosperidade 10 ou
 * mais, cai à metade (para baixo); com 15 ou mais, descansar não custa nada (`descanso`).
 */
export function custoEmZenit(d: Pick<DadosFu, 'settlement'>, custo: number, descanso = false) {
  const p = d.settlement.prosperity
  if (descanso && p >= PROSPERIDADE_DO_DESCANSO) return 0
  return p >= PROSPERIDADE_DA_METADE ? Math.floor(custo / 2) : custo
}

export const efeitosLiberados = (prosperidade: number) =>
  EFEITOS_DA_PROSPERIDADE.filter((e) => prosperidade >= e.a)

/** Usos dos pontos (resumo do que está nas Skills). */
export const pontosAtuais = (d: DadosFu, max: number) => Math.min(d.commerce.points, max)
