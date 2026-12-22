import type { LucideIcon } from 'lucide-react'

export function Botao({
  icone: Icone,
  rotulo,
  texto,
  ...props
}: {
  icone: LucideIcon
  /** O que o botão faz (dica e leitor de tela). */
  rotulo: string
  /** Aparece ao lado do ícone, no PC. */
  texto?: string
  onClick: () => void
  disabled?: boolean
  'aria-pressed'?: boolean
  'aria-expanded'?: boolean
}) {
  return (
    <button type="button" className="mm-botao" title={rotulo} aria-label={rotulo} {...props}>
      <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
      {texto && <span className="max-lg:hidden">{texto}</span>}
    </button>
  )
}
