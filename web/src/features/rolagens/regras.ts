import { dadosDaRolagem, type Rolagem } from '@/lib/api/rolagens'

/** Acima disso, o dado 3D não aparece (só o alerta): a tela vira uma chuva de dados. */
const MAXIMO_DE_DADOS_NO_3D = 20

/**
 * A notação do dice-box-threejs com o resultado do servidor: `1d8+1d6@3,5`. Os dados vão na
 * ordem em que foram lançados (descartados e explosões contam), agrupados por tipo na ordem em que
 * aparecem (a biblioteca junta os grupos do mesmo tipo e lança grupo por grupo). Null quando não há
 * dado para mostrar (só constantes, valores ocultos ou dados demais).
 */
export function notacaoDoDado3D(r: Rolagem): string | null {
  const grupos = new Map<number, number[]>()
  for (const termo of r.results) {
    if (!termo.sides || !termo.dice?.length) continue
    const valores = grupos.get(termo.sides) ?? []
    valores.push(...termo.dice.map((d) => d.value))
    grupos.set(termo.sides, valores)
  }
  const todos = [...grupos.values()].flat()
  if (!todos.length || todos.length > MAXIMO_DE_DADOS_NO_3D) return null
  const tipos = [...grupos].map(([lados, valores]) => `${valores.length}d${lados}`).join('+')
  return `${tipos}@${todos.join(',')}`
}

/** 20 ou 1 natural num d20 que valeu (não descartado). O 20 ganha do 1. */
export function naturalDaRolagem(r: Rolagem): 20 | 1 | null {
  const d20 = dadosDaRolagem(r).filter((d) => d.lados === 20 && !d.dropped)
  if (d20.some((d) => d.value === 20)) return 20
  if (d20.some((d) => d.value === 1)) return 1
  return null
}

/** A fórmula como foi rolada, com a vantagem ou a desvantagem escrita ("2d20kh1+5 · vantagem"). */
export function formulaDaRolagem(r: Rolagem): string {
  if (r.mode === 'advantage') return `${r.finalFormula} · vantagem`
  if (r.mode === 'disadvantage') return `${r.finalFormula} · desvantagem`
  return r.finalFormula
}

/** O que foi rolado: a descrição, a chave do teste ou "Rolagem". */
export const testeDaRolagem = (r: Rolagem) => r.description ?? r.check?.key ?? 'Rolagem'
