import { dadosDaRolagem, type Rolagem } from '@/lib/api/rolagens'
import { cn } from '@/lib/utils'

/** Os dados lançados (os valores só vêm para quem pode vê-los), com o descartado riscado. */
export function Faces({ rolagem, className }: { rolagem: Rolagem; className?: string }) {
  const dados = dadosDaRolagem(rolagem)
  if (dados.length === 0) return null
  return (
    <span className={cn('rl-faces', className)}>
      {dados.map((d, i) => (
        <span
          key={i}
          className={cn(
            'rl-face num',
            d.dropped && 'fora',
            !d.dropped && d.lados > 1 && d.value === d.lados && 'max',
            !d.dropped && d.lados > 1 && d.value === 1 && 'min',
          )}
          aria-label={d.dropped ? `${d.value}, descartado` : undefined}
        >
          {d.value}
        </span>
      ))}
    </span>
  )
}
