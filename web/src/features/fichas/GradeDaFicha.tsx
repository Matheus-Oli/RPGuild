import { useMemo } from 'react'
import ReactGridLayout, { useContainerWidth, type Layout } from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import { cn } from '@/lib/utils'
import { CartaoDaFicha } from './CartaoDaFicha'
import {
  COLUNAS,
  LARGURA_ESTREITA,
  posicoesDoPC,
  posicoesEstreitas,
  recolhidosValidos,
  type LayoutDoPC,
} from './layout'
import type { QualquerSistema } from './sistemas/registro'

interface GradeDaFichaProps {
  def: QualquerSistema
  salvo?: LayoutDoPC
  organizando: boolean
  aoMudar: (layout: LayoutDoPC) => void
}

const semOcultos = () => [] as string[]

/** A grade do PC (react-grid-layout, 12 colunas). Fora do modo organizar, nada se mexe. */
export function GradeDaFicha({ def, salvo, organizando, aoMudar }: GradeDaFichaProps) {
  const { width, containerRef, mounted } = useContainerWidth()
  const usarOcultos = def.useCardsOcultos ?? semOcultos
  const ocultos = usarOcultos().join(',')
  const posicoes = useMemo(
    () => posicoesDoPC(def, salvo).filter((p) => !ocultos.split(',').includes(p.i)),
    [def, salvo, ocultos],
  )
  const recolhidos = useMemo(() => recolhidosValidos(def, salvo?.collapsed), [def, salvo])

  // Organizando, a grade é a de verdade: o que a pessoa arrasta é o que fica salvo.
  const estreita = mounted && width < LARGURA_ESTREITA && !organizando
  const layout: Layout = (estreita ? posicoesEstreitas(posicoes) : posicoes).map((p) => {
    const card = def.cards.find((c) => c.id === p.i)
    return recolhidos.includes(p.i)
      ? { ...p, h: 1, minH: 1, isResizable: false }
      : { ...p, minW: estreita ? undefined : card?.minimo.w, minH: card?.minimo.h }
  })

  // Card recolhido ocupa 1 linha na grade, mas guarda a altura de aberto.
  const guardar = (novo: Layout, recolhidosNovos = recolhidos) =>
    aoMudar({
      items: novo.map(({ i, x, y, w, h }) => ({
        i,
        x,
        y,
        w,
        h: recolhidos.includes(i) ? (posicoes.find((p) => p.i === i)?.h ?? h) : h,
      })),
      collapsed: recolhidosNovos,
    })

  const alternar = (id: string) =>
    guardar(
      posicoes,
      recolhidos.includes(id) ? recolhidos.filter((r) => r !== id) : [...recolhidos, id],
    )

  return (
    <div ref={containerRef} className={cn('fg', organizando && 'org')}>
      {mounted && (
        <ReactGridLayout
          width={width}
          layout={layout}
          gridConfig={{ cols: COLUNAS, rowHeight: 32, margin: [12, 12], containerPadding: [0, 0] }}
          dragConfig={{
            enabled: organizando,
            handle: '.fb-cab',
            cancel: '.fb-tog, .tt-i',
          }}
          resizeConfig={{ enabled: organizando, handles: ['se'] }}
          onDragStop={(novo) => guardar(novo)}
          onResizeStop={(novo) => guardar(novo)}
        >
          {def.cards
            .filter((card) => !ocultos.split(',').includes(card.id))
            .map((card) => (
              <div key={card.id}>
                <CartaoDaFicha
                  card={card}
                  recolhido={recolhidos.includes(card.id)}
                  aoRecolher={() => alternar(card.id)}
                  organizando={organizando}
                  tour={card.tour}
                  marcarDica={card.id === def.abas[0]?.cards[0]}
                />
              </div>
            ))}
        </ReactGridLayout>
      )}
    </div>
  )
}
