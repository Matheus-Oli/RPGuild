import { useCallback, useEffect, useRef } from 'react'
import { moverPonteiro } from '@/lib/tempo-real/campanha'
import type { Ponto } from './geometria'

const ENTRE_AVISOS_MS = 80

/** Conta à mesa onde está o ponteiro, sem mandar cada pixel. */
export function useMandarPonteiro(campanhaId: string, mapaId: string) {
  const espera = useRef(0)
  const ultimo = useRef<Ponto | null>(null)
  const mandar = useCallback(
    (ponto: Ponto | null) => {
      ultimo.current = ponto && { x: Math.round(ponto.x), y: Math.round(ponto.y) }
      if (espera.current) return
      moverPonteiro(campanhaId, mapaId, ultimo.current)
      const enviado = ultimo.current
      espera.current = window.setTimeout(() => {
        espera.current = 0
        if (ultimo.current !== enviado) moverPonteiro(campanhaId, mapaId, ultimo.current)
      }, ENTRE_AVISOS_MS)
    },
    [campanhaId, mapaId],
  )
  useEffect(
    () => () => {
      window.clearTimeout(espera.current)
      moverPonteiro(campanhaId, mapaId, null)
    },
    [campanhaId, mapaId],
  )
  return mandar
}
