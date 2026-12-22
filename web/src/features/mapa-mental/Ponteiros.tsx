import { useViewportStore, ViewportPortal } from '@xyflow/react'
import { MousePointer2 } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { useMembros } from '@/lib/api/campanhas'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { corDaPessoa } from './cores'
import type { Ponto } from './geometria'

/** Parado há tanto tempo, o ponteiro some: a pessoa pode ter fechado a página. */
const SOME_DEPOIS_DE_MS = 20_000

/** Os ponteiros dos outros, com o nome de cada um, andando ao vivo. */
export function Ponteiros({ campanhaId, mapaId }: { campanhaId: string; mapaId: string }) {
  const membros = useMembros(campanhaId).data
  const [ponteiros, setPonteiros] = useState<ReadonlyMap<string, Ponto & { em: number }>>(new Map())
  const zoom = useViewportStore((v) => v.transform[2])

  useEventoDaCampanha('MindMapCursorMoved', ({ mindMapId, userId, x, y }) => {
    if (mindMapId !== mapaId) return
    setPonteiros((antes) => {
      const novos = new Map(antes)
      if (x === null || y === null) novos.delete(userId)
      else novos.set(userId, { x, y, em: Date.now() })
      return novos
    })
  })

  const algum = ponteiros.size > 0
  useEffect(() => {
    if (!algum) return
    const limpar = window.setInterval(() => {
      const limite = Date.now() - SOME_DEPOIS_DE_MS
      setPonteiros((antes) =>
        [...antes.values()].some((p) => p.em < limite)
          ? new Map([...antes].filter(([, p]) => p.em >= limite))
          : antes,
      )
    }, 5000)
    return () => window.clearInterval(limpar)
  }, [algum])

  return (
    <ViewportPortal>
      {[...ponteiros].map(([userId, { x, y }]) => (
        <div
          key={userId}
          className="mm-ponteiro"
          style={
            {
              '--mm-cor': corDaPessoa(userId),
              transform: `translate(${x}px, ${y}px) scale(${1 / zoom})`,
            } as CSSProperties
          }
        >
          <MousePointer2 aria-hidden="true" size={20} strokeWidth={1.6} />
          <span>{membros?.find((m) => m.userId === userId)?.name ?? 'Alguém'}</span>
        </div>
      ))}
    </ViewportPortal>
  )
}
