import { formulaDoD20, formulaValida } from '@/features/rolagens/formula'
import { naturalDaRolagem } from '@/features/rolagens/regras'
import { avisar } from '@/lib/avisos'
import type { TesteDaFicha } from '../tipos'
import {
  ATRIBUTOS,
  PERICIAS,
  type Ataque,
  type Atributo,
  type DadosDnd2024,
  type Magia,
  type Pericia,
} from './dados'
import { ataqueNaFicha } from './homebrew'
import {
  bonusDoAtaque,
  danoDoAtaque,
  dobrarDados,
  magiaNaFicha,
  numerosDaFicha,
  type Catalogo,
  type Numero,
  type Numeros,
} from './motor'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO } from './textos'
import { ehCritico, useCriticos } from './uso/criticos'

/**
 * O que a ficha de D&D 2024 rola, com os números do motor (`motor/`; provisórios sem catálogo). As chaves de perícia, atributo e salvaguarda são as do `data`
 * (o pedido de teste do mestre compara `type` e `key`); nos ataques e magias, o id do item. Cada d20
 * leva as vantagens, desvantagens e falhas automáticas das condições, ativações e itens; os bônus
 * em dados (Bênção: +1d4) entram na fórmula.
 */

const d20 = (
  categoria: TesteDaFicha['categoria'],
  key: string,
  label: string,
  n: Numero,
): TesteDaFicha => ({
  categoria,
  key,
  label,
  formula: formulaDoD20(n.valor) + (n.dados ?? ''),
  usaD20: true,
  vantagens: n.d20?.vantagens,
  desvantagens: n.d20?.desvantagens,
  falhaAutomatica: n.d20?.falha,
})

export const testeDePericia = (n: Numeros, p: Pericia) =>
  d20('skill', p, NOME_DA_PERICIA[p], n.pericias[p].bonus)

export const testeDeAtributo = (n: Numeros, a: Atributo) =>
  d20('ability', a, `Teste de ${NOME_DO_ATRIBUTO[a].nome}`, n.testesDeAtributo[a])

export const testeDeSalvaguarda = (n: Numeros, a: Atributo) =>
  d20('saving_throw', a, `Salvaguarda de ${NOME_DO_ATRIBUTO[a].nome}`, n.salvaguardas[a].bonus)

export const testeDeIniciativa = (n: Numeros) =>
  d20('initiative', 'initiative', 'Iniciativa', n.iniciativa)

const nomeDoAtaque = (a: Ataque) => a.name.trim() || 'ataque'

/** O 20 natural é acerto e crítico, o 1 é erro (12.5): guarda o crítico e avisa. */
function aoRolarAtaque(id: string) {
  return (r: Parameters<NonNullable<TesteDaFicha['aoRolar']>>[0]) => {
    const natural = naturalDaRolagem(r)
    useCriticos.getState().marcar(id, natural === 20 ? 'natural' : null)
    if (natural === 20) avisar('Crítico! O 20 natural acerta e dobra os dados de dano.')
    else if (natural === 1) avisar('Erro automático (1 natural).', 'erro')
  }
}

export function testeDeAcerto(ataque: Ataque, n: Numeros): TesteDaFicha {
  const a = ataqueNaFicha(ataque, n)
  const b = bonusDoAtaque(n, a)
  return {
    categoria: 'attack',
    key: a.id,
    label: `Ataque · ${nomeDoAtaque(a)}`,
    formula: formulaDoD20(a.toHit + b.bonus) + b.dados,
    usaD20: true,
    vantagens: b.vantagens,
    desvantagens: b.desvantagens,
    falhaAutomatica: b.falha,
    detalhes: b.detalhes,
    aoRolar: aoRolarAtaque(a.id),
  }
}

/**
 * Dano do ataque: só com uma fórmula válida no campo (senão, não é clicável). Soma os bônus de dano
 * das ativações; com o ataque crítico, rola todos os dados duas vezes e os modificadores uma.
 */
export function testeDeDano(ataque: Ataque, n: Numeros): TesteDaFicha | null {
  const a = ataqueNaFicha(ataque, n)
  const { formula, extras } = danoDoAtaque(n, a)
  if (!formulaValida(formula)) return null
  const critico = ehCritico(a.id)
  return {
    categoria: 'damage',
    key: a.id,
    label: `Dano · ${nomeDoAtaque(a)}${critico ? ' (crítico)' : ''}`,
    formula: critico ? dobrarDados(formula) : formula,
    usaD20: false,
    detalhes: extras,
    aoRolar: () => useCriticos.getState().marcar(a.id, null),
  }
}

/** O ataque de uma magia (quando ela tem jogada de ataque): CD e bônus do atributo da classe. */
export function testeDeAtaqueDeMagia(m: Magia, n: Numeros, atributo: Atributo): TesteDaFicha {
  const base = n.conjuracao.porAtributo[atributo].ataque
  const b = bonusDoAtaque(n, { kind: 'spell', ability: atributo }, { semExaustao: true })
  return {
    categoria: 'attack',
    key: m.id,
    label: `Ataque · ${m.name.trim() || 'magia'}`,
    formula: formulaDoD20(base.valor + b.bonus) + (base.dados ?? '') + b.dados,
    usaD20: true,
    vantagens: [...(base.d20?.vantagens ?? []), ...b.vantagens],
    desvantagens: [...(base.d20?.desvantagens ?? []), ...b.desvantagens],
    falhaAutomatica: [...(base.d20?.falha ?? []), ...b.falha],
    detalhes: b.detalhes,
    aoRolar: aoRolarAtaque(m.id),
  }
}

/** Dano ou cura da magia: só com uma fórmula válida no campo; crítico dobra os dados. */
export function testeDeMagia(m: Magia): TesteDaFicha | null {
  const formula = m.damage.trim()
  if (!formulaValida(formula)) return null
  const critico = ehCritico(m.id)
  return {
    categoria: 'spell',
    key: m.id,
    label: `${m.name.trim() || 'Magia'}${critico ? ' (crítico)' : ''}`,
    formula: critico ? dobrarDados(formula) : formula,
    usaD20: false,
    aoRolar: () => useCriticos.getState().marcar(m.id, null),
  }
}

/** Tudo o que a ficha rola; com o catálogo, os bônus são os do motor. */
export function testes(d: DadosDnd2024, catalogo?: unknown): TesteDaFicha[] {
  const cat = catalogo as Catalogo | undefined
  const n = numerosDaFicha(d, cat)
  return [
    ...PERICIAS.map((p) => testeDePericia(n, p)),
    ...ATRIBUTOS.map((a) => testeDeAtributo(n, a)),
    ...ATRIBUTOS.map((a) => testeDeSalvaguarda(n, a)),
    testeDeIniciativa(n),
    ...d.attacks.flatMap((a) => [testeDeAcerto(a, n), testeDeDano(a, n)]),
    ...d.spellcasting.spells.map((m) => testeDeMagia(magiaNaFicha(m, cat, n.nivel))),
  ].filter((t): t is TesteDaFicha => t !== null)
}
