import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * A pilha de botões flutuantes do canto inferior direito ("Rolagens" e, depois, a bandeja), de
 * baixo para cima: o primeiro filho fica embaixo, e um nunca cobre o outro. O "Tour" fica no canto
 * esquerdo. Vai num portal no `body`: dentro de um ancestral com `transform`, o `fixed` ficaria
 * preso nele.
 */
export function BotoesFlutuantes({ children }: { children: ReactNode }) {
  return createPortal(<div className="botoes-flutuantes">{children}</div>, document.body)
}
