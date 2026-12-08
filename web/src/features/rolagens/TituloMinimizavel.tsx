import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMinimizada, useMinimizadas, type ParteDaBandeja } from './estado'

/** O rótulo de uma parte da bandeja como botão de minimizar: a seta vira quando ela fecha. */
export function TituloMinimizavel({
  parte,
  controla,
  children,
}: {
  parte: ParteDaBandeja
  /** Id do que some ao minimizar (`aria-controls`). */
  controla: string
  children: string
}) {
  const minimizada = useMinimizada(parte)
  return (
    <button
      type="button"
      className={cn('lb bj-min', minimizada && 'fechada')}
      aria-expanded={!minimizada}
      aria-controls={controla}
      title={minimizada ? `Mostrar: ${children}` : `Minimizar: ${children}`}
      onClick={() => useMinimizadas.getState().alternar(parte)}
    >
      {children}
      <ChevronDown aria-hidden="true" size={15} strokeWidth={2} />
    </button>
  )
}
