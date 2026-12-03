import { X } from 'lucide-react'
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

interface ModalProps extends Omit<ComponentProps<'div'>, 'role'> {
  aberto: boolean
  onFechar: () => void
  /** Id do título do modal (`aria-labelledby`). */
  rotuloId: string
  children: ReactNode
}

/**
 * Modal do protótipo (fundo escuro, cartão de papiro que cresce ao abrir). Fecha com Esc e com
 * clique fora; trava a rolagem da página e devolve o foco para onde estava ao fechar. Vai num
 * portal no `body`: dentro de uma seção com `translate` ou `overflow` (as da campanha), o fundo
 * `fixed` ficaria preso nela em vez de cobrir a página.
 */
export function Modal({ aberto, onFechar, rotuloId, children, className, ...props }: ModalProps) {
  const painel = useRef<HTMLDivElement>(null)
  const fechar = useRef(onFechar)

  useEffect(() => {
    fechar.current = onFechar
  }, [onFechar])

  useEffect(() => {
    if (!aberto) return
    const antes = document.activeElement as HTMLElement | null
    const raiz = document.documentElement
    raiz.classList.add('travado')
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current()
    window.addEventListener('keydown', tecla)
    const foco = window.setTimeout(() => {
      const alvo = painel.current?.querySelector<HTMLElement>('[data-autofoco], input, textarea')
      ;(alvo ?? painel.current)?.focus({ preventScroll: true })
    }, 60)
    return () => {
      window.clearTimeout(foco)
      window.removeEventListener('keydown', tecla)
      raiz.classList.remove('travado')
      antes?.focus?.({ preventScroll: true })
    }
  }, [aberto])

  return createPortal(
    <div
      className={cn('cv-fundo', aberto && 'aberta')}
      onClick={onFechar}
      aria-hidden={!aberto}
      inert={!aberto}
    >
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={rotuloId}
        tabIndex={-1}
        className={cn('cv', className)}
        onClick={(e) => e.stopPropagation()}
        {...props}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}

/** O X redondo do canto do modal. */
export function FecharModal({
  onClick,
  rotulo = 'Fechar',
  className,
}: {
  onClick: () => void
  rotulo?: string
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      onClick={onClick}
      className={cn('cv-fechar', className)}
    >
      <X aria-hidden="true" size={18} strokeWidth={1.8} />
    </button>
  )
}
