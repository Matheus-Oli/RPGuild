import { formulaDoD20, formulaValida } from '@/features/rolagens/formula'
import type { TesteDaFicha } from '../tipos'
import { iniciativa, pericia, salvaguarda, testeDoAtributo } from './calculos'
import {
  ATRIBUTOS,
  PERICIAS,
  type Ataque,
  type Atributo,
  type DadosDnd2024,
  type Magia,
  type Pericia,
} from './dados'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO } from './textos'

/**
 * O que a ficha de D&D 2024 rola, com os números de `calculos.ts` (v2). As chaves de perícia, atributo e salvaguarda são as do `data`
 * (o pedido de teste do mestre compara `type` e `key`); nos ataques e magias, o id do item.
 */

const d20 = (
  categoria: TesteDaFicha['categoria'],
  key: string,
  label: string,
  bonus: number,
): TesteDaFicha => ({ categoria, key, label, formula: formulaDoD20(bonus), usaD20: true })

export const testeDePericia = (d: DadosDnd2024, p: Pericia) =>
  d20('skill', p, NOME_DA_PERICIA[p], pericia(d, p))

export const testeDeAtributo = (d: DadosDnd2024, a: Atributo) =>
  d20('ability', a, `Teste de ${NOME_DO_ATRIBUTO[a].nome}`, testeDoAtributo(d, a))

export const testeDeSalvaguarda = (d: DadosDnd2024, a: Atributo) =>
  d20('saving_throw', a, `Salvaguarda de ${NOME_DO_ATRIBUTO[a].nome}`, salvaguarda(d, a))

export const testeDeIniciativa = (d: DadosDnd2024) =>
  d20('initiative', 'initiative', 'Iniciativa', iniciativa(d))

const nomeDoAtaque = (a: Ataque) => a.name.trim() || 'ataque'

export const testeDeAcerto = (a: Ataque) =>
  d20('attack', a.id, `Ataque · ${nomeDoAtaque(a)}`, a.toHit)

/** Dano do ataque: só com uma fórmula válida no campo (senão, não é clicável). */
export function testeDeDano(a: Ataque): TesteDaFicha | null {
  const formula = a.damage.trim()
  if (!formulaValida(formula)) return null
  return {
    categoria: 'damage',
    key: a.id,
    label: `Dano · ${nomeDoAtaque(a)}`,
    formula,
    usaD20: false,
  }
}

/** Dano ou cura da magia: só com uma fórmula válida no campo. */
export function testeDeMagia(m: Magia): TesteDaFicha | null {
  const formula = m.damage.trim()
  if (!formulaValida(formula)) return null
  return {
    categoria: 'spell',
    key: m.id,
    label: m.name.trim() || 'Magia',
    formula,
    usaD20: false,
  }
}

export function testes(d: DadosDnd2024): TesteDaFicha[] {
  return [
    ...PERICIAS.map((p) => testeDePericia(d, p)),
    ...ATRIBUTOS.map((a) => testeDeAtributo(d, a)),
    ...ATRIBUTOS.map((a) => testeDeSalvaguarda(d, a)),
    testeDeIniciativa(d),
    ...d.attacks.flatMap((a) => [testeDeAcerto(a), testeDeDano(a)]),
    ...d.spellcasting.spells.map(testeDeMagia),
  ].filter((t): t is TesteDaFicha => t !== null)
}
