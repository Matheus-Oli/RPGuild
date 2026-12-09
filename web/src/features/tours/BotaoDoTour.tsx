import { CircleHelp } from 'lucide-react'
import { createPortal } from 'react-dom'

/**
 * O botão fixo "Tour" (canto inferior esquerdo) das telas com tour: abre o tour de novo quando a
 * pessoa quiser, mesmo já visto. Fica no canto esquerdo para não cobrir os botões flutuantes do
 * canto direito (na página da campanha, no celular, os dois sobem para cima da barra de baixo). Vai num portal no `body`: dentro de um ancestral com `transform`, o `fixed`
 * ficaria preso nele.
 */
export function BotaoDoTour({ onClick }: { onClick: () => void }) {
  return createPortal(
    <button
      type="button"
      aria-label="Ver tour desta tela"
      title="Ver tour desta tela"
      onClick={onClick}
      className="botao-do-tour fixed bottom-4 left-4 z-[34] inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[rgb(var(--tinta-rgb)/0.2)] bg-[rgb(var(--papiro-rgb)/0.92)] pr-3 pl-2.5 font-cinzel text-xs font-bold tracking-[0.08em] text-tinta shadow-[0_6px_16px_rgb(var(--tinta-rgb)/0.15)] transition-colors hover:bg-[#efe6da] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
    >
      <CircleHelp aria-hidden="true" size={18} strokeWidth={1.8} />
      Tour
    </button>,
    document.body,
  )
}
