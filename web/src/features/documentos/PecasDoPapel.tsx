import { lazy, Suspense, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { PaperCrumpleState } from '@/components/reactbits/PaperCrumple'
import { cn } from '@/lib/utils'
import { carregarPapel, type Cena, type EstadoDaLixeira } from './useAmassar'

const PaperCrumple = lazy(carregarPapel)

interface OrelhaProps {
  onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void
  onPointerEnter: () => void
  onFocus: () => void
}

/** A orelha do canto da folha, com a dica "Puxe para amassar". */
export function Orelha(props: OrelhaProps) {
  return (
    <button
      type="button"
      className="dv-orelha"
      aria-label="Amassar o papel e arrastar até a lixeira para excluir"
      {...props}
    >
      <span className="wt-tip" role="tooltip" aria-hidden="true">
        Puxe para amassar
      </span>
    </button>
  )
}

/** A lixeira do rodapé, onde o papel amassado é solto. */
export function Lixeira({
  estado,
  ref,
}: {
  estado: EstadoDaLixeira
  ref: RefObject<HTMLDivElement | null>
}) {
  return (
    <div
      ref={ref}
      className={cn('dv-lixo', estado !== 'parada' && estado)}
      role="img"
      aria-label="Lixeira: amasse o papel e solte aqui para excluir"
    >
      <svg
        aria-hidden="true"
        width="34"
        height="38"
        viewBox="0 0 34 38"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="dv-tampa">
          <path d="M3 9h28" />
          <path d="M12 9V5.5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 22 5.5V9" />
        </g>
        <path d="M6 12l2 21a2.5 2.5 0 0 0 2.5 2.3h13a2.5 2.5 0 0 0 2.5-2.3l2-21" />
        <path d="M13.5 17v13" />
        <path d="M20.5 17v13" />
      </svg>
    </div>
  )
}

interface CenaDoPapelProps extends Cena {
  raiz: RefObject<HTMLDivElement | null>
  onStateChange: (estado: PaperCrumpleState) => void
  onError: () => void
}

/** O PaperCrumple por cima da tela, com a foto da folha no mesmo lugar dela. */
export function CenaDoPapel({
  src,
  papel,
  cena,
  sumindo,
  raiz,
  onStateChange,
  onError,
}: CenaDoPapelProps) {
  // No body: nenhum ancestral com transform muda a referência do position: fixed.
  return createPortal(
    <div
      ref={raiz}
      aria-hidden="true"
      className={cn('dv-cena', sumindo && 'sumindo')}
      style={sumindo ? { transformOrigin: `${sumindo.x}px ${sumindo.y}px` } : undefined}
    >
      <Suspense
        fallback={<img src={src} alt="" className="fixed rounded-md" style={{ ...papel }} />}
      >
        <PaperCrumple
          src={src}
          alt="O documento amassado"
          width={papel.width}
          height={papel.height}
          sceneHeight={cena.height}
          imageFit="cover"
          releaseBehavior="restore"
          crumpleAmount={0.9}
          crumpleDuration={0.5}
          releaseDuration={0.4}
          foldCount={7}
          paperColor="#efe4cd"
          paperTexture={0.08}
          dragRadius={Math.hypot(cena.width, cena.height)}
          returnToOrigin
          onStateChange={onStateChange}
          onError={onError}
          style={{ position: 'fixed', left: cena.left, top: cena.top, width: cena.width }}
        />
      </Suspense>
    </div>,
    document.body,
  )
}
