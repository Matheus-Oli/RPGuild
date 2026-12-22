import { useState } from 'react'
import { formulaValida } from './formula'

/** O `check.type` do pedido de dados livres; a `key` é a fórmula ("2d6+3"). */
export const TIPO_LIVRE = 'free'

export const MAXIMO_DE_DADOS_LIVRES = 12

export const LADOS = [4, 6, 8, 10, 12, 20, 100] as const
export type Lado = (typeof LADOS)[number]
const SEM_DADOS = Object.fromEntries(LADOS.map((l) => [l, 0])) as Record<Lado, number>

/** A fórmula dos dados livres: "2d6+1d20+3". */
function formulaLivre(dados: Record<Lado, number>, modificador: number) {
  const termos = LADOS.filter((l) => dados[l] > 0).map((l) => `${dados[l]}d${l}`)
  if (!termos.length) return ''
  const mod = modificador ? `${modificador > 0 ? '+' : '-'}${Math.abs(modificador)}` : ''
  return termos.join('+') + mod
}

/** Os dados livres que a pessoa monta (até 12 dados e modificador), para rolar ou para pedir. */
export function useDadosLivres() {
  const [dados, setDados] = useState(SEM_DADOS)
  const [modificador, setModificador] = useState('')
  const total = LADOS.reduce((s, l) => s + dados[l], 0)
  const formula = formulaLivre(dados, Number.parseInt(modificador.replace('−', '-'), 10) || 0)
  return {
    dados,
    modificador,
    total,
    formula,
    valida: !!formula && formulaValida(formula),
    mudarDado: (lado: Lado, passo: 1 | -1) =>
      setDados((d) => {
        if (passo > 0 && total >= MAXIMO_DE_DADOS_LIVRES) return d
        return { ...d, [lado]: Math.max(0, d[lado] + passo) }
      }),
    mudarModificador: (texto: string) => setModificador(texto.replace(/[^0-9+\-−]/g, '')),
    limpar: () => {
      setDados(SEM_DADOS)
      setModificador('')
    },
  }
}

export type DadosLivres = ReturnType<typeof useDadosLivres>
