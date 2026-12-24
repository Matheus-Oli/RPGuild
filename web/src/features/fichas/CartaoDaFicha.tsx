import { ChevronDown, GripVertical } from 'lucide-react'
import type { CSSProperties, PointerEventHandler, ReactNode, Ref } from 'react'
import { cn } from '@/lib/utils'
import { DicaInfo } from './componentes/DicaInfo'
import type { DefinicaoDeCard } from './sistemas/tipos'

interface CartaoDaFichaProps {
  card: DefinicaoDeCard
  recolhido: boolean
  aoRecolher: () => void
  organizando: boolean
  /** Controles extras do modo organizar (as setas do celular). */
  controles?: ReactNode
  /** Segurar a alça (no celular, para arrastar o card). */
  aoPegarAlca?: PointerEventHandler<HTMLElement>
  /** O `data-tour` do card (o tour da ficha). */
  tour?: string
  /** Marca o "i" deste card como o do passo "Ficou com dúvida?" do tour. */
  marcarDica?: boolean
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLElement>
}

/** A moldura de um card: título com o ícone e o "i", recolher e o conteúdo do sistema. */
export function CartaoDaFicha({
  card,
  recolhido,
  aoRecolher,
  organizando,
  controles,
  aoPegarAlca,
  tour,
  marcarDica,
  className,
  style,
  ref,
}: CartaoDaFichaProps) {
  const { Componente, NoCabecalho, Dica, icone: Icone } = card
  return (
    <section
      ref={ref}
      className={cn('fb', recolhido && 'recolhido', className)}
      style={style}
      aria-label={card.titulo}
      data-tour={tour}
    >
      <div className="fb-cab">
        {organizando && (
          <span className="fb-alca" aria-hidden="true" onPointerDown={aoPegarAlca}>
            <GripVertical size={16} strokeWidth={1.8} />
          </span>
        )}
        <span className="fb-ico" aria-hidden="true">
          <Icone size={16} strokeWidth={1.8} />
        </span>
        <h2>{card.titulo}</h2>
        {Dica ? (
          <Dica tour={marcarDica ? 'ficha-dica' : undefined} />
        ) : (
          <DicaInfo texto={card.dica} tour={marcarDica ? 'ficha-dica' : undefined} />
        )}
        {NoCabecalho && !recolhido && <NoCabecalho />}
        {controles}
        {card.recolhivel && (
          <button
            type="button"
            className="fb-tog"
            aria-expanded={!recolhido}
            aria-label={recolhido ? `Abrir ${card.titulo}` : `Recolher ${card.titulo}`}
            title={recolhido ? 'Abrir' : 'Recolher'}
            onClick={aoRecolher}
          >
            <ChevronDown aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        )}
      </div>
      {!recolhido && (
        <div className="fb-corpo">
          <Componente />
        </div>
      )}
    </section>
  )
}
