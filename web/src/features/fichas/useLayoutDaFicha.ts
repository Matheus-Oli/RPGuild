import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  apagarLayoutDaFicha,
  chaveDoLayoutDaFicha,
  salvarLayoutDaFicha,
  useLayoutDaFicha as useLayoutSalvo,
} from '@/lib/api/fichas'
import { avisar } from '@/lib/avisos'
import { lerLayoutSalvo, type LayoutDoCelular, type LayoutDoPC, type LayoutSalvo } from './layout'

const ESPERA_MS = 600

/**
 * O layout de quem está vendo a ficha (`GET/PUT/DELETE /api/characters/{id}/layout`). Mudar
 * entra na hora no cache e salva ~600 ms depois; restaurar o padrão de uma parte salva já.
 * Se as duas partes ficarem vazias, o layout é apagado (`DELETE`).
 */
export function useLayoutDaFicha(fichaId: string) {
  const qc = useQueryClient()
  const consulta = useLayoutSalvo(fichaId)
  const salvo = useMemo(() => lerLayoutSalvo(consulta.data), [consulta.data])
  const timer = useRef(0)
  const sujo = useRef(false)

  const gravar = useCallback(() => {
    window.clearTimeout(timer.current)
    if (!sujo.current) return
    sujo.current = false
    const atual = lerLayoutSalvo(qc.getQueryData(chaveDoLayoutDaFicha(fichaId)))
    const pedido =
      atual.desktop || atual.mobile
        ? salvarLayoutDaFicha(fichaId, atual)
        : apagarLayoutDaFicha(fichaId)
    pedido.catch(() => avisar('Não foi possível salvar a organização da ficha.', 'erro'))
  }, [qc, fichaId])

  const trocar = useCallback(
    (mudar: (atual: LayoutSalvo) => LayoutSalvo, agora = false) => {
      const chave = chaveDoLayoutDaFicha(fichaId)
      const novo = mudar(lerLayoutSalvo(qc.getQueryData(chave)))
      const limpo = novo.desktop || novo.mobile ? novo : null
      qc.setQueryData(chave, limpo)
      sujo.current = true
      window.clearTimeout(timer.current)
      if (agora) gravar()
      else timer.current = window.setTimeout(gravar, ESPERA_MS)
    },
    [qc, fichaId, gravar],
  )

  // Saiu da página com mudança na fila: grava agora.
  const gravarRef = useRef(gravar)
  useEffect(() => {
    gravarRef.current = gravar
  }, [gravar])
  useEffect(() => () => gravarRef.current(), [])

  return {
    carregado: !consulta.isPending,
    salvo,
    mudarPC: (desktop: LayoutDoPC) => trocar((l) => ({ ...l, desktop })),
    mudarCelular: (mobile: LayoutDoCelular) => trocar((l) => ({ ...l, mobile })),
    restaurarPC: () => trocar(({ mobile }) => ({ version: 1, mobile }), true),
    restaurarCelular: () => trocar(({ desktop }) => ({ version: 1, desktop }), true),
  }
}
