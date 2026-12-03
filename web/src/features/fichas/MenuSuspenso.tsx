import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface MenuSuspensoProps {
  aberto: boolean
  onFechar: () => void
  /** Abre para a esquerda, alinhado pela direita do botão. */
  aDireita?: boolean
  rotulo: string
  children: ReactNode
}

/** Menu pequeno sob um botão (retrato e ⋯ da ficha). Fecha com clique fora, Esc ou ao escolher. */
export function MenuSuspenso({ aberto, onFechar, aDireita, rotulo, children }: MenuSuspensoProps) {
  const menu = useRef<HTMLDivElement>(null)
  const fechar = useRef(onFechar)

  useEffect(() => {
    fechar.current = onFechar
  }, [onFechar])

  useEffect(() => {
    if (!aberto) return
    menu.current?.querySelector('button')?.focus()
    const fora = (e: PointerEvent) => {
      const ancora = menu.current?.parentElement
      if (ancora && !ancora.contains(e.target as Node)) fechar.current()
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current()
    window.addEventListener('pointerdown', fora)
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('pointerdown', fora)
      window.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  if (!aberto) return null
  return (
    <div
      ref={menu}
      role="menu"
      aria-label={rotulo}
      className={cn('fx-menu', aDireita && 'dir')}
      onClick={onFechar}
    >
      {children}
    </div>
  )
}
