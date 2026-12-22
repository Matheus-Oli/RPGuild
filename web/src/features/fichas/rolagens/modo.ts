import { comSituacional } from '@/features/rolagens/checkFu'
import type { ModoDaRolagem } from '@/lib/api/rolagens'
import type { TesteDaFicha } from '../sistemas/tipos'

/**
 * O modo final de um d20 (12.6): o seletor Normal/Vantagem/Desvantagem da bandeja, as vantagens e
 * desvantagens das condições, das ativações e dos itens contam todas juntas; com pelo menos uma de
 * cada, a rolagem fica normal (várias vantagens não somam).
 */
export interface TesteResolvido {
  mode: ModoDaRolagem
  /** "Vantagem: seletor; Desvantagem: Envenenado → normal"; vazio sem nenhuma. */
  resumo: string
  /** "Falha automática (Paralisado)"; vazio sem nenhuma. */
  falha: string
  /** O que vai para a API como descrição: o teste e os motivos. */
  descricao: string
}

export function resolverTeste(teste: TesteDaFicha, seletor: ModoDaRolagem): TesteResolvido {
  const vantagens = [...(seletor === 'advantage' ? ['seletor'] : []), ...(teste.vantagens ?? [])]
  const desvantagens = [
    ...(seletor === 'disadvantage' ? ['seletor'] : []),
    ...(teste.desvantagens ?? []),
  ]
  const mode: ModoDaRolagem = !teste.usaD20
    ? 'normal'
    : vantagens.length && !desvantagens.length
      ? 'advantage'
      : desvantagens.length && !vantagens.length
        ? 'disadvantage'
        : 'normal'
  const partes = [
    vantagens.length ? `Vantagem: ${vantagens.join(', ')}` : '',
    desvantagens.length ? `Desvantagem: ${desvantagens.join(', ')}` : '',
  ].filter(Boolean)
  const resumo =
    partes.length === 0
      ? ''
      : vantagens.length && desvantagens.length
        ? `${partes.join('; ')} → normal`
        : partes[0]
  const falha = teste.falhaAutomatica?.length
    ? `Falha automática (${teste.falhaAutomatica.join(', ')})`
    : ''
  // Na descrição: o que muda o resultado ("Falha automática") e o motivo da vantagem ou desvantagem.
  const descricao = [teste.label, falha, resumo].filter(Boolean).join(' · ')
  return { mode, resumo, falha, descricao: descricao.slice(0, 200) }
}

/**
 * Call of Cthulhu: os dados de bônus (`extras` positivo) ou de penalidade (negativo) para a API.
 * Só no teste com valor (o d100 contra a perícia); nos outros, nada.
 */
export function extrasDoD100(
  teste: Pick<TesteDaFicha, 'alvo' | 'categoria' | 'extrasDoTeste'>,
  extras: number,
): { bonusDice?: number; penaltyDice?: number } {
  const total = totalDeExtras(teste, extras)
  // O teste de Sanidade não leva dados de bônus nem de penalidade (livro, p. 154).
  if (teste.alvo == null || !total || teste.categoria === 'sanity') return {}
  return total > 0 ? { bonusDice: total } : { penaltyDice: -total }
}

/** Os do seletor somados aos do próprio teste (mirar, manobra...), de −2 a +2. */
export const totalDeExtras = (teste: Pick<TesteDaFicha, 'extrasDoTeste'>, extras: number) =>
  Math.max(-2, Math.min(2, extras + (teste.extrasDoTeste ?? 0)))

/** A fórmula que vai para a API: no Check do Fabula Ultima, com o modificador situacional. */
export const formulaDoTeste = (
  teste: Pick<TesteDaFicha, 'formula' | 'atributos'>,
  extras: number,
) => (teste.atributos ? comSituacional(teste.formula, extras) : teste.formula)

/** "1 dado de bônus", "2 dados de penalidade"; vazio sem eles. */
export function textoDosExtras(extras: number) {
  if (!extras) return ''
  const n = Math.abs(extras)
  return `${n} dado${n > 1 ? 's' : ''} de ${extras > 0 ? 'bônus' : 'penalidade'}`
}

/**
 * O texto do botão de rolar ao passar o mouse: a fórmula, a combinação de modos ("Vantagem:
 * seletor; Desvantagem: Envenenado → normal"), a falha automática e cada bônus com a origem. No
 * Call of Cthulhu, os dados de bônus ou de penalidade da próxima rolagem.
 */
export function tituloDoTeste(teste: TesteDaFicha, seletor: ModoDaRolagem, extras = 0) {
  const r = resolverTeste(teste, seletor)
  const d100 = teste.alvo != null ? textoDosExtras(totalDeExtras(teste, extras)) : ''
  const linha = [`Rolar ${formulaDoTeste(teste, extras)}`, d100, r.resumo, r.falha]
    .filter(Boolean)
    .join(' · ')
  return [linha, ...(teste.detalhes ?? [])].join('\n')
}
