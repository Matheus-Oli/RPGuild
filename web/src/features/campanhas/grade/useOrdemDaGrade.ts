import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { chaveDaGrade, reordenarCampanhas, type CardDaCampanha } from '@/lib/api/campanhas'
import { avisar } from '@/lib/avisos'

const ERRO_DA_ORDEM = 'Não foi possível salvar a nova ordem. Tente de novo.'

/** Tira o `id` de onde está e põe na posição `destino`. */
function mover(ids: string[], id: string, destino: number): string[] {
  const resto = ids.filter((i) => i !== id)
  resto.splice(Math.max(0, Math.min(destino, resto.length)), 0, id)
  return resto
}

const mesmaOrdem = (a: string[], b: string[]) => a.every((id, i) => id === b[i])

/**
 * Arrastar os cards da grade pela alça (mouse, toque ou setas do teclado). Ao soltar, a ordem nova
 * entra na hora (otimista) e vai inteira para `PUT /api/campaigns/order`; se der erro, a ordem
 * volta e aparece o aviso.
 */
export function useOrdemDaGrade(cards: CardDaCampanha[] | undefined) {
  const queryClient = useQueryClient()
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [ordem, setOrdem] = useState<string[] | null>(null)

  const lista = useMemo(() => {
    if (!cards || !ordem) return cards
    const porId = new Map(cards.map((c) => [c.id, c]))
    return ordem.flatMap((id) => porId.get(id) ?? [])
  }, [cards, ordem])

  /** A ordem do arrasto some só depois que o cache já tem a nova (sem piscar a antiga). */
  const salvar = async (novaOrdem: string[]) => {
    const antes = queryClient.getQueryData<CardDaCampanha[]>(chaveDaGrade)
    const ids = antes?.map((c) => c.id) ?? []
    if (!antes || mesmaOrdem(novaOrdem, ids)) {
      setOrdem(null)
      return
    }
    await queryClient.cancelQueries({ queryKey: chaveDaGrade })
    const porId = new Map(antes.map((c) => [c.id, c]))
    queryClient.setQueryData(
      chaveDaGrade,
      novaOrdem.flatMap((id) => porId.get(id) ?? []),
    )
    setOrdem(null)
    try {
      await reordenarCampanhas(novaOrdem)
    } catch {
      queryClient.setQueryData(chaveDaGrade, antes)
      avisar(ERRO_DA_ORDEM, 'erro')
      void queryClient.invalidateQueries({ queryKey: chaveDaGrade })
    }
  }

  const terminar = (salvarOrdem: boolean) => {
    setArrastando(null)
    if (salvarOrdem && ordem) void salvar(ordem)
    else setOrdem(null)
  }

  const alca = (id: string) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (!cards || e.button !== 0) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      setArrastando(id)
      setOrdem(cards.map((c) => c.id))
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (arrastando !== id || !ordem) return
      const sob = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-campanha]')
      const alvo = sob?.dataset.campanha
      if (!alvo || alvo === id) return
      const nova = mover(ordem, id, ordem.indexOf(alvo))
      if (!mesmaOrdem(nova, ordem)) setOrdem(nova)
    },
    onPointerUp: () => arrastando === id && terminar(true),
    onPointerCancel: () => arrastando === id && terminar(false),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (!cards) return
      const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
      if (!passo) return
      e.preventDefault()
      const ids = cards.map((c) => c.id)
      void salvar(mover(ids, id, ids.indexOf(id) + passo))
    },
  })

  return { lista, arrastando, alca }
}
