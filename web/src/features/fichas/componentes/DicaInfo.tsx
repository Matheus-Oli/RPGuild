import { Info } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

const LARGURA = 290

interface Posicao {
  left: number
  top?: number
  bottom?: number
}

/**
 * O "i" das dicas da ficha (ícone `info` do Lucide). Abre ao passar o mouse, focar ou tocar;
 * fecha ao tirar o mouse, tocar fora ou apertar Esc. Texto para quem nunca jogou.
 */
export function DicaInfo({
  texto,
  className,
  tour,
}: {
  texto: string
  className?: string
  /** O `data-tour` do "i", quando um passo do tour o destaca. */
  tour?: string
}) {
  const [pos, setPos] = useState<Posicao | null>(null)
  const alvo = useRef<HTMLSpanElement>(null)
  const balao = useRef<HTMLSpanElement>(null)
  const ponteiro = useRef('mouse')
  const id = useId()

  const abrir = () => {
    const r = alvo.current?.getBoundingClientRect()
    if (!r) return
    const left = Math.min(
      Math.max(8, r.left + r.width / 2 - LARGURA / 2),
      window.innerWidth - LARGURA - 8,
    )
    setPos(
      r.bottom + 140 > window.innerHeight
        ? { left, bottom: window.innerHeight - r.top + 8 }
        : { left, top: r.bottom + 8 },
    )
  }
  const fechar = () => setPos(null)

  // Texto alto que passaria do fim da tela abre para cima, se lá houver mais espaço.
  useLayoutEffect(() => {
    const r = alvo.current?.getBoundingClientRect()
    if (!r || !balao.current || pos?.top === undefined) return
    const cabe = pos.top + balao.current.offsetHeight <= window.innerHeight - 8
    if (!cabe && r.top > window.innerHeight - r.bottom)
      setPos({ left: pos.left, bottom: window.innerHeight - r.top + 8 })
  }, [pos])

  useEffect(() => {
    if (!pos) return
    const fora = (e: PointerEvent) => {
      if (!alvo.current?.contains(e.target as Node)) setPos(null)
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setPos(null)
    const rolou = () => setPos(null)
    window.addEventListener('pointerdown', fora)
    window.addEventListener('keydown', tecla)
    window.addEventListener('scroll', rolou, true)
    return () => {
      window.removeEventListener('pointerdown', fora)
      window.removeEventListener('keydown', tecla)
      window.removeEventListener('scroll', rolou, true)
    }
  }, [pos])

  return (
    <>
      <span
        ref={alvo}
        role="button"
        tabIndex={0}
        className={cn('tt-i', className)}
        data-tour={tour}
        aria-label={`Mais informações: ${texto}`}
        aria-describedby={pos ? id : undefined}
        onPointerDown={(e) => {
          ponteiro.current = e.pointerType
          e.stopPropagation()
        }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && abrir()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && fechar()}
        onFocus={abrir}
        onBlur={fechar}
        onClick={(e) => {
          e.stopPropagation()
          if (ponteiro.current !== 'mouse') {
            if (pos) fechar()
            else abrir()
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (pos) fechar()
            else abrir()
          }
        }}
      >
        <Info aria-hidden="true" strokeWidth={1.8} />
      </span>
      {pos &&
        createPortal(
          <span ref={balao} id={id} role="tooltip" className="dica-pop" style={pos}>
            {texto}
          </span>,
          document.body,
        )}
    </>
  )
}
