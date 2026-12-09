import type { Rolagem } from '@/lib/api/rolagens'
import { comNivel, sucesso } from '@/features/rolagens/niveis'
import type { Remendo } from '../../remendo'
import type { TesteDaFicha } from '../tipos'
import {
  CARACTERISTICAS,
  PERICIAS,
  type Caracteristica,
  type DadosCoc,
  type Pericia,
} from './dados'
import {
  perderSanidade,
  sanidadeAtual,
  trio,
  valorDaOutraPericia,
  valorDaPericia,
  type Trio,
} from './regras'
import { NOME_DA_CARACTERISTICA, NOME_DA_PERICIA, nomeDaOutraPericia } from './textos'

/**
 * O que a ficha de Call of Cthulhu rola: tudo é um d100 contra o valor (`alvo`). O servidor grava o
 * nível de sucesso com a rolagem; os dados de bônus e de penalidade vêm do seletor do painel
 * ROLAGENS (ou da bandeja). As chaves de perícia e característica são as do `data` (o pedido de
 * teste do mestre compara `type` e `key`); Sorte e Sanidade têm categoria própria (`luck` e
 * `sanity`), que não se força nem aceita Sorte gasta.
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
  alvo: t.valor,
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

export const testeDeSorte = (d: DadosCoc) => d100('luck', 'luck', 'Sorte', trio(d.luck.current))

/** O teste de Sanidade leva a INT: se a perda for de 5 ou mais, o servidor rola o teste de INT junto. */
export const testeDeSanidade = (d: DadosCoc): TesteDaFicha => ({
  ...d100('sanity', 'sanity', 'Teste de Sanidade', trio(sanidadeAtual(d))),
  alvoDeInt: d.characteristics.int,
})

/** Perícias que nunca ganham a marca de melhoria (o livro nem dá a caixinha a elas). */
const SEM_MARCA = new Set(['cthulhuMythos', 'creditRating'])

/**
 * A marca de melhoria automática: um sucesso numa perícia marca a caixinha dela. Não marca com
 * Sorte gasta, com dado de bônus, nas perícias sem caixinha nem no teste oposto (só o vencedor
 * marcaria, e isso o jogador marca à mão quando o card mostra quem venceu).
 */
export function depoisDeRolar(
  d: DadosCoc,
  r: Rolagem,
  { oposto }: { oposto: boolean },
): Remendo<DadosCoc> | null {
  const t = r.check
  // Teste de Sanidade com a perda (rolada pelo servidor): desconta e marca as insanidades.
  if (comNivel(t) && t.type === 'sanity' && t.sanityLoss)
    return perderSanidade(d, t.sanityLoss.amount, {
      entendeu: !!t.sanityLoss.intCheck && sucesso(t.sanityLoss.intCheck.level),
    })
  if (!comNivel(t) || t.type !== 'skill' || !sucesso(t.level) || t.luckSpent) return null
  if (SEM_MARCA.has(t.key) || r.results.some((termo) => termo.bonusDice)) return null
  if (oposto) return null
  if (d.skills[t.key as Pericia]) {
    if (d.skills[t.key as Pericia]?.improve) return null
    return {
      skills: { [t.key]: { ...d.skills[t.key as Pericia], improve: true } },
    } as Remendo<DadosCoc>
  }
  if (PERICIAS.some((p) => p.key === t.key))
    return { skills: { [t.key]: { value: null, improve: true } } } as Remendo<DadosCoc>
  const outra = d.otherSkills.find((o) => o.id === t.key)
  if (!outra || outra.improve) return null
  return {
    otherSkills: d.otherSkills.map((o) => (o.id === t.key ? { ...o, improve: true } : o)),
  } as Remendo<DadosCoc>
}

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
