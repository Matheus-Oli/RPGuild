import { useCallback, useRef } from 'react'
import type { Rolagem } from '@/lib/api/rolagens'

/**
 * Onde o dado 3D de uma rolagem cai: na tela inteira (`DadosNaTela`, bandeja fechada) ou, no R2,
 * no pote da bandeja. `animar` resolve quando os dados param (na hora, se não houver animação).
 */
export interface DestinoDosDados {
  animar: (rolagem: Rolagem) => Promise<void>
}

/** Espera depois de um resultado aparecer antes de lançar a próxima rolagem da fila. */
const ESPERA_ENTRE_ROLAGENS = 1200

const esperar = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

/**
 * Fila das rolagens da própria pessoa: uma anima por vez; as novas esperam a anterior parar e o
 * resultado dela aparecer. O destino vem em cada rolagem, para dar para trocar (tela ou pote).
 */
export function useFilaDosDados() {
  const fila = useRef<Promise<void>>(Promise.resolve())

  return useCallback(
    (rolagem: Rolagem, destino: DestinoDosDados | null, aoParar: (rolagem: Rolagem) => void) => {
      fila.current = fila.current.then(async () => {
        try {
          await destino?.animar(rolagem)
        } catch {
          // sem animação: o resultado aparece do mesmo jeito
        }
        aoParar(rolagem)
        await esperar(ESPERA_ENTRE_ROLAGENS)
      })
    },
    [],
  )
}
