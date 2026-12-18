import type { TipoDoClock } from '@/lib/api/clocks'
import { cn } from '@/lib/utils'

const CENTRO = 50
const RAIO = 44

function ponto(angulo: number) {
  const rad = ((angulo - 90) * Math.PI) / 180
  return `${(CENTRO + RAIO * Math.cos(rad)).toFixed(3)} ${(CENTRO + RAIO * Math.sin(rad)).toFixed(3)}`
}

/** A fatia `i` de `n`, a partir do topo, no sentido do relógio. */
function fatia(i: number, n: number) {
  const passo = 360 / n
  const inicio = i * passo
  const fim = inicio + passo
  return `M ${CENTRO} ${CENTRO} L ${ponto(inicio)} A ${RAIO} ${RAIO} 0 0 1 ${ponto(fim)} Z`
}

/**
 * O Clock desenhado como no livro: um círculo em seções, as preenchidas pintadas a partir do topo
 * (azul no Progresso, vinho na Ameaça). Só desenho: o texto "3/6" fica com quem usa.
 */
export function RelogioDoClock({
  secoes,
  preenchidas,
  tipo,
  className,
}: {
  secoes: number
  preenchidas: number
  tipo: TipoDoClock
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn('ck-relogio', tipo === 'threat' && 'ameaca', className)}
      aria-hidden="true"
    >
      {Array.from({ length: secoes }, (_, i) => (
        <path key={i} d={fatia(i, secoes)} className={cn('ck-fatia', i < preenchidas && 'cheia')} />
      ))}
      <circle cx={CENTRO} cy={CENTRO} r={RAIO} className="ck-aro" />
      <circle cx={CENTRO} cy={CENTRO} r={3} className="ck-pino" />
    </svg>
  )
}
