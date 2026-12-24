import { CircleHelp, X } from 'lucide-react'
import { createPortal } from 'react-dom'

interface BotaoDoTourProps {
  onAbrir: () => void
  /** O X: tira o botão de todas as telas (volta em Perfil, Preferências). */
  onFechar: () => void
}

const PARTE =
  'inline-flex h-full cursor-pointer items-center transition-colors hover:bg-folha focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-azul'

/**
 * O botão fixo "Tour" (canto inferior esquerdo) das telas com tour: abre o tour de novo quando a
 * pessoa quiser, mesmo já visto, e tem um X para sair da tela. Fica no canto esquerdo para não cobrir os botões flutuantes do
 * canto direito (na página da campanha, no celular, os dois sobem para cima da barra de baixo). Vai num portal no `body`: dentro de um ancestral com `transform`, o `fixed`
 * ficaria preso nele.
 */
export function BotaoDoTour({ onAbrir, onFechar }: BotaoDoTourProps) {
  return createPortal(
    <div className="botao-do-tour fixed bottom-4 left-4 z-[34] inline-flex h-9 items-center overflow-hidden rounded-full border border-[rgb(var(--tinta-rgb)/0.2)] bg-[rgb(var(--papiro-rgb)/0.92)] text-tinta shadow-[0_6px_16px_rgb(var(--sombra-rgb)/0.15)]">
      <button
        type="button"
        aria-label="Ver tour desta tela"
        title="Ver tour desta tela"
        onClick={onAbrir}
        className={`${PARTE} gap-1.5 rounded-l-full pr-1.5 pl-2.5 font-cinzel text-xs font-bold tracking-[0.08em]`}
      >
        <CircleHelp aria-hidden="true" size={18} strokeWidth={1.8} />
        Tour
      </button>
      <button
        type="button"
        aria-label="Fechar o botão do tour"
        title="Fechar"
        onClick={onFechar}
        className={`${PARTE} w-9 justify-center rounded-r-full`}
      >
        <X aria-hidden="true" size={15} strokeWidth={2} />
      </button>
    </div>,
    document.body,
  )
}
