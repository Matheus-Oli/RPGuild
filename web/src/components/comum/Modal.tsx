import { X } from 'lucide-react'
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

interface ModalProps extends Omit<ComponentProps<'div'>, 'role'> {
  aberto: boolean
  onFechar: () => void
  /** Id do título do modal (`aria-labelledby`). */
  rotuloId: string
  /** No celular e no tablet, sobe de baixo (bottom sheet). */
  folha?: boolean
  children: ReactNode
}

/** Os modais abertos, do de baixo para o de cima: o Esc fecha só o de cima. */
const abertos: { camada: number }[] = []

/** O `z-index` do primeiro modal (o mesmo de `.cv-fundo`); cada um aberto por cima sobe um. */
const CAMADA_BASE = 70

/**
 * Modal do protótipo (fundo escuro, cartão de papiro que cresce ao abrir). Fecha com Esc e com
 * clique fora (só se o toque começou fora: se a tela troca o elemento tocado no meio do clique, o
 * navegador manda o clique para o fundo e o modal não pode fechar por isso); trava a rolagem da página e devolve o foco para onde estava ao fechar. Vai num
 * portal no `body`: dentro de uma seção com `translate` ou `overflow` (as da campanha), o fundo
 * `fixed` ficaria preso nela em vez de cobrir a página. Um modal aberto por cima de outro (ex.:
 * Excluir campanha, dentro das Configurações) fecha sozinho com o Esc e mantém a página travada.
 * Quem abriu por último fica na frente: a ordem no `body` não serve, porque um modal montado junto
 * com o que o contém (o editor de imagem da "Nova campanha") entra antes dele e ficaria atrás.
 */
export function Modal({
  aberto,
  onFechar,
  rotuloId,
  folha,
  children,
  className,
  ...props
}: ModalProps) {
  const fundo = useRef<HTMLDivElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const fechar = useRef(onFechar)
  /** O toque começou no fundo: só então o clique no fundo fecha (ver `onClick` do fundo). */
  const comecouNoFundo = useRef(false)

  useEffect(() => {
    fechar.current = onFechar
  }, [onFechar])

  useEffect(() => {
    if (!aberto) return
    const antes = document.activeElement as HTMLElement | null
    const raiz = document.documentElement
    const eu = { camada: (abertos.at(-1)?.camada ?? CAMADA_BASE - 1) + 1 }
    abertos.push(eu)
    // Não volta ao fechar: o modal some na frente, com a transição.
    if (fundo.current) fundo.current.style.zIndex = String(eu.camada)
    raiz.classList.add('travado')
    const tecla = (e: KeyboardEvent) =>
      e.key === 'Escape' && abertos.at(-1) === eu && fechar.current()
    window.addEventListener('keydown', tecla)
    const foco = window.setTimeout(() => {
      // O `data-autofoco` ganha de um campo que venha antes dele (ex.: a barra de zoom do editor).
      const alvo =
        painel.current?.querySelector<HTMLElement>('[data-autofoco]') ??
        painel.current?.querySelector<HTMLElement>('input, textarea')
      ;(alvo ?? painel.current)?.focus({ preventScroll: true })
    }, 60)
    return () => {
      window.clearTimeout(foco)
      window.removeEventListener('keydown', tecla)
      abertos.splice(abertos.indexOf(eu), 1)
      if (abertos.length === 0) raiz.classList.remove('travado')
      antes?.focus?.({ preventScroll: true })
    }
  }, [aberto])

  return createPortal(
    <div
      ref={fundo}
      className={cn('cv-fundo', aberto && 'aberta')}
      onPointerDown={(e) => {
        comecouNoFundo.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && comecouNoFundo.current) onFechar()
        comecouNoFundo.current = false
      }}
      aria-hidden={!aberto}
      inert={!aberto}
    >
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={rotuloId}
        tabIndex={-1}
        className={cn('cv', folha && 'cv-folha', className)}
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
