/**
 * A regra de fórmula da API (`FormulaDeDados`), só para o front decidir se um campo da ficha é
 * clicável. A palavra final é sempre a da API (400 com `position` e `reason`).
 *
 * - `NdM`: N de 1 a 50 (omitido = 1), M em 2, 3, 4, 6, 8, 10, 12, 20 e 100.
 * - Modificadores do termo, nesta ordem: `rX` (X de 1 a M−1), `!`, `khX` / `klX` (X de 1 a N).
 * - Inteiros, `+ - *` só entre dois termos e parênteses. Até 100 caracteres e 50 dados.
 * - Sem diferença de maiúsculas e minúsculas; espaços ignorados.
 */

const LADOS = new Set([2, 3, 4, 6, 8, 10, 12, 20, 100])
export const TAMANHO_MAXIMO_DA_FORMULA = 100
const MAXIMO_DE_DADOS = 50
const MAIOR_INTEIRO = 2 ** 31 - 1

export function formulaValida(texto: string): boolean {
  if (!texto || texto.length > TAMANHO_MAXIMO_DA_FORMULA) return false
  const s = texto.replace(/\s+/g, '').toLowerCase()
  if (!s) return false
  let i = 0
  let dados = 0

  const numero = (): number | null => {
    const m = /^\d+/.exec(s.slice(i))
    if (!m) return null
    i += m[0].length
    const n = Number(m[0])
    return n > MAIOR_INTEIRO ? null : n
  }

  const termo = (): boolean => {
    if (s[i] === '(') {
      i++
      if (!expressao() || s[i] !== ')') return false
      i++
      return true
    }
    const comNumero = /^\d/.test(s.slice(i))
    const n = numero()
    if (comNumero && n === null) return false
    if (s[i] !== 'd') return n !== null
    i++
    const qtd = n ?? 1
    if (qtd < 1 || qtd > MAXIMO_DE_DADOS) return false
    const lados = numero()
    if (lados === null || !LADOS.has(lados)) return false
    dados += qtd
    if (s[i] === 'r') {
      i++
      const x = numero()
      if (x === null || x < 1 || x > lados - 1) return false
    }
    if (s[i] === '!') i++
    if (s.startsWith('kh', i) || s.startsWith('kl', i)) {
      i += 2
      const x = numero()
      if (x === null || x < 1 || x > qtd) return false
    }
    return true
  }

  const expressao = (): boolean => {
    if (!termo()) return false
    while (i < s.length && /[+\-*]/.test(s[i])) {
      i++
      if (!termo()) return false
    }
    return true
  }

  return expressao() && i === s.length && dados <= MAXIMO_DE_DADOS
}

/** "1d20+3", "1d20−1" vira "1d20-1", "1d20" sem bônus: a fórmula de um d20 com modificador. */
export const formulaDoD20 = (bonus: number) =>
  bonus === 0 ? '1d20' : `1d20${bonus > 0 ? '+' : '-'}${Math.abs(bonus)}`

/** Tamanho máximo da perda de Sanidade (a mesma regra da API, `PerdaDeSanidade`). */
export const TAMANHO_MAXIMO_DA_PERDA = 40

/**
 * A perda de Sanidade do Call of Cthulhu no formato do livro: "sucesso/fracasso", com um número ou
 * uma fórmula de cada lado ("1/1d6", "0/1d3", "1d4/1d10", "1/1d4+1").
 */
export function perdaDeSanidadeValida(texto: string): boolean {
  if (!texto.trim() || texto.length > TAMANHO_MAXIMO_DA_PERDA) return false
  const partes = texto.replace(/\s+/g, '').split('/')
  return partes.length === 2 && partes.every((p) => p !== '' && formulaValida(p))
}
