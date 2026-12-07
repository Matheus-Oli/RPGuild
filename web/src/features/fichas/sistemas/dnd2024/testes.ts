import { formulaDoD20, formulaValida } from '@/features/rolagens/formula'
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
import { magiaNaFicha, numerosDaFicha, type Catalogo, type Numeros } from './motor'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO } from './textos'

/**
 * O que a ficha de D&D 2024 rola, com os números do motor (`motor/`; provisórios sem catálogo). As chaves de perícia, atributo e salvaguarda são as do `data`
 * (o pedido de teste do mestre compara `type` e `key`); nos ataques e magias, o id do item.
 */

const d20 = (
  categoria: TesteDaFicha['categoria'],
  key: string,
  label: string,
  bonus: number,
): TesteDaFicha => ({ categoria, key, label, formula: formulaDoD20(bonus), usaD20: true })

export const testeDePericia = (n: Numeros, p: Pericia) =>
  d20('skill', p, NOME_DA_PERICIA[p], n.pericias[p].bonus.valor)

export const testeDeAtributo = (n: Numeros, a: Atributo) =>
  d20('ability', a, `Teste de ${NOME_DO_ATRIBUTO[a].nome}`, n.testesDeAtributo[a].valor)

export const testeDeSalvaguarda = (n: Numeros, a: Atributo) =>
  d20(
    'saving_throw',
    a,
    `Salvaguarda de ${NOME_DO_ATRIBUTO[a].nome}`,
    n.salvaguardas[a].bonus.valor,
  )

export const testeDeIniciativa = (n: Numeros) =>
  d20('initiative', 'initiative', 'Iniciativa', n.iniciativa.valor)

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

/** Tudo o que a ficha rola; com o catálogo, os bônus são os do motor. */
export function testes(d: DadosDnd2024, catalogo?: unknown): TesteDaFicha[] {
  const cat = catalogo as Catalogo | undefined
  const n = numerosDaFicha(d, cat)
  return [
    ...PERICIAS.map((p) => testeDePericia(n, p)),
    ...ATRIBUTOS.map((a) => testeDeAtributo(n, a)),
    ...ATRIBUTOS.map((a) => testeDeSalvaguarda(n, a)),
    testeDeIniciativa(n),
    ...d.attacks.flatMap((a) => [testeDeAcerto(a), testeDeDano(a)]),
    ...d.spellcasting.spells.map((m) => testeDeMagia(magiaNaFicha(m, cat, n.nivel))),
  ].filter((t): t is TesteDaFicha => t !== null)
}
