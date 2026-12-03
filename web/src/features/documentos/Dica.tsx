import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Dica "morna" do protótipo: a primeira espera um pouco; enquanto o grupo está quente, as
// vizinhas abrem na hora.
let quente = false
let esfriar = 0

interface DicaProps {
  texto: ReactNode
  /** O atalho ao lado do texto ("Ctrl B"). */
  atalho?: string
  children: ReactNode
  className?: string
}

/** Dica escura acima do controle, ao passar o mouse ou focar. No celular não aparece. */
export function Dica({ texto, atalho, children, className }: DicaProps) {
  const [aberta, setAberta] = useState(false)
  const [rapida, setRapida] = useState(false)
  const espera = useRef(0)

  useEffect(() => () => window.clearTimeout(espera.current), [])

  const mostrar = (foco: boolean) => {
    window.clearTimeout(espera.current)
    window.clearTimeout(esfriar)
    const abrir = () => {
      setRapida(quente)
      setAberta(true)
      quente = true
    }
    if (quente || foco) abrir()
    else espera.current = window.setTimeout(abrir, 550)
  }

  const esconder = () => {
    window.clearTimeout(espera.current)
    setAberta(false)
    window.clearTimeout(esfriar)
    esfriar = window.setTimeout(() => (quente = false), 350)
  }

  return (
    <span
      className={cn('wt', aberta && 'on', rapida && 'rapido', className)}
      onMouseEnter={() => mostrar(false)}
      onMouseLeave={esconder}
      onFocus={() => mostrar(true)}
      onBlur={esconder}
    >
      {children}
      <span className="wt-tip" role="tooltip" aria-hidden="true">
        {texto}
        {atalho && <span className="wt-k">{atalho}</span>}
      </span>
    </span>
  )
}
