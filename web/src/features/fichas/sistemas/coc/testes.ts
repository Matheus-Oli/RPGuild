import type { TesteDaFicha } from '../tipos'
import {
  CARACTERISTICAS,
  PERICIAS,
  type Caracteristica,
  type DadosCoc,
  type Pericia,
} from './dados'
import { sanidadeAtual, trio, valorDaOutraPericia, valorDaPericia, type Trio } from './regras'
import { NOME_DA_CARACTERISTICA, NOME_DA_PERICIA, nomeDaOutraPericia } from './textos'

/**
 * O que a ficha de Call of Cthulhu rola: tudo é um d100 contra o valor (passa se tirar igual ou
 * menos). As chaves de perícia e característica são as do `data` (o pedido de teste do mestre
 * compara `type` e `key`). Os níveis de sucesso, os dados de bônus e de penalidade e o "forçar"
 * entram no passo 2.
 */

const d100 = (
  categoria: TesteDaFicha['categoria'],
  key: string,
  label: string,
  t: Trio,
): TesteDaFicha => ({
  categoria,
  key,
  label,
  formula: '1d100',
  usaD20: false,
  detalhes: [
    `Normal: ${t.valor} ou menos`,
    `Difícil: ${t.metade} ou menos`,
    `Extremo: ${t.quinto} ou menos`,
  ],
})

export const testeDeCaracteristica = (d: DadosCoc, c: Caracteristica) =>
  d100('ability', c, NOME_DA_CARACTERISTICA[c].nome, trio(d.characteristics[c]))

export const testeDePericia = (d: DadosCoc, p: Pericia) =>
  d100('skill', p, NOME_DA_PERICIA[p], trio(valorDaPericia(d, p)))

export const testeDeOutraPericia = (d: DadosCoc, id: string): TesteDaFicha | null => {
  const o = d.otherSkills.find((x) => x.id === id)
  if (!o) return null
  return d100('skill', o.id, nomeDaOutraPericia(o.group, o.name), trio(valorDaOutraPericia(o)))
}

export const testeDeSorte = (d: DadosCoc) => d100('other', 'luck', 'Sorte', trio(d.luck.current))

export const testeDeSanidade = (d: DadosCoc) =>
  d100('other', 'sanity', 'Teste de Sanidade', trio(sanidadeAtual(d)))

/** Tudo o que a ficha rola, para a bandeja ("Da ficha") e o pedido de teste do mestre. */
export function testes(d: DadosCoc): TesteDaFicha[] {
  return [
    ...CARACTERISTICAS.map((c) => testeDeCaracteristica(d, c)),
    testeDeSorte(d),
    testeDeSanidade(d),
    // As da era moderna só com valor: a bandeja não sabe a época da campanha.
    ...PERICIAS.filter((p) => p.epoca === 'any' || d.skills[p.key]?.value != null).map((p) =>
      testeDePericia(d, p.key),
    ),
    ...d.otherSkills.flatMap((o) => testeDeOutraPericia(d, o.id) ?? []),
  ]
}
