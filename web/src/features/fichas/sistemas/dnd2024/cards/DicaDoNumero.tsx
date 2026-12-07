import { DicaInfo } from '../../../componentes/DicaInfo'
import { explicar, type Numero, type Numeros } from '../motor'

/**
 * O "i" de um número calculado pelo motor: de onde ele vem ("CA 16 = Cota de Malha 16 + Escudo
 * 2") e os lembretes (efeitos com `when`). Só com o catálogo; nos provisórios, nada. `texto`
 * entra depois da conta (a dica de sempre do termo).
 */
export function DicaDoNumero({
  numeros,
  nome,
  numero,
  sinal,
  unidade,
  texto,
}: {
  numeros: Numeros
  nome: string
  numero: Numero
  sinal?: boolean
  unidade?: string
  texto?: string
}) {
  if (!numeros.doCatalogo) return texto ? <DicaInfo texto={texto} /> : null
  const conta = explicar(nome, numero, { sinal, unidade })
  return <DicaInfo texto={texto ? `${conta}\n\n${texto}` : conta} />
}
