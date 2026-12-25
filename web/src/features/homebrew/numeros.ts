/** Os números digitados nos formulários do Homebrew: vazio é null e o que não dá para ler é NaN. */

const ler = (padrao: RegExp) => (texto: string) => {
  const t = texto.trim().replace('−', '-').replace(',', '.')
  if (!t) return null
  return padrao.test(t) ? Number(t) : NaN
}

export const lerInteiro = ler(/^\d+$/)
/** Um bônus: "+1", "-2" ou "3". */
export const lerBonus = ler(/^[+-]?\d+$/)
export const lerDecimal = ler(/^\d+(\.\d+)?$/)

export const foraDaFaixa = (n: number | null, min: number, max: number) =>
  n !== null && !(n >= min && n <= max)

export const paraTexto = (n: number | null) => (n === null ? '' : String(n).replace('.', ','))

/** Zero aparece vazio no formulário. */
export const semZero = (n: number) => (n === 0 ? '' : paraTexto(n))

export const comSinal = (n: number) => (n < 0 ? `−${-n}` : `+${n}`)
