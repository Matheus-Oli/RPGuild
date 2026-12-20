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
    texto: 'A 1 dia de viagem: quando você ou um aliado paga um custo em zenit, ele cai à metade.',
  },
  {
    a: 15,
    texto:
      'A 1 dia de viagem: vocês descansam sem gastar zenit e os testes de viagem na área nunca usam dado maior que d8.',
  },
  {
    a: 20,
    texto: 'A 1 dia de viagem: um vilão que gasta Ultima Points na área gasta o dobro.',
  },
]

export const efeitosLiberados = (prosperidade: number) =>
  EFEITOS_DA_PROSPERIDADE.filter((e) => prosperidade >= e.a)

/** Usos dos pontos (resumo do que está nas Skills). */
export const pontosAtuais = (d: DadosFu, max: number) => Math.min(d.commerce.points, max)
