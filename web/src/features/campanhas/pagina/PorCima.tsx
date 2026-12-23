import { Repeat, X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useArraste } from '@/features/musica/useArraste'
import {
  pararPorCima,
  pararTudo,
  tocarPorCima,
  type SomPorCima,
  type Tocador,
} from '@/lib/api/musicas'
import { cn } from '@/lib/utils'

function LinhaDoSom({
  campanhaId,
  som,
  aplicar,
}: {
  campanhaId: string
  som: SomPorCima
  aplicar: (resposta: Promise<Tocador>) => Promise<void>
}) {
  const { track, volume, loop } = som
  const mudar = (novo: { volume: number; loop: boolean }) =>
    aplicar(tocarPorCima(campanhaId, track.id, novo))
  const { mostrado, eventos } = useArraste(volume, (v) => mudar({ volume: v, loop }))
  return (
    <li>
      <span className="mu-corta" title={track.name}>
        {track.name}
      </span>
      <button
        type="button"
        className={cn('mu-icone', loop && 'ligado')}
        aria-pressed={loop}
        aria-label={`Repetir ${track.name}`}
        title={
          loop
            ? 'Repetindo. Clique para tocar só até o fim.'
            : 'Toca só até o fim. Clique para repetir.'
        }
        onClick={() => void mudar({ volume, loop: !loop })}
      >
        <Repeat aria-hidden="true" size={15} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        className="mu-icone"
        aria-label={`Parar ${track.name}`}
        title="Parar este som"
        onClick={() => void aplicar(pararPorCima(campanhaId, track.id))}
      >
        <X aria-hidden="true" size={16} strokeWidth={1.8} />
      </button>
      <input
        type="range"
        className="mu-fina"
        min={0}
        max={100}
        step={5}
        value={mostrado}
        aria-label={`Volume de ${track.name} (para todos)`}
        aria-valuetext={`${mostrado}%`}
        style={{ '--parte': `${mostrado}%` } as CSSProperties}
        {...eventos}
      />
    </li>
  )
}

/** Os sons que tocam por cima da principal: volume (para todos), repetir e parar. */
export function PorCima({
  campanhaId,
  sons,
  aplicar,
}: {
  campanhaId: string
  sons: SomPorCima[]
  aplicar: (resposta: Promise<Tocador>) => Promise<void>
}) {
  if (!sons.length) return null
  return (
    <div className="mu-por-cima">
      <div className="flex items-center justify-between gap-3">
        <b>Por cima</b>
        <button
          type="button"
          className="mu-alternar perigo"
          onClick={() => void aplicar(pararTudo(campanhaId))}
        >
          Parar tudo
        </button>
      </div>
      <ul>
        {sons.map((s) => (
          <LinhaDoSom key={s.track.id} campanhaId={campanhaId} som={s} aplicar={aplicar} />
        ))}
      </ul>
    </div>
  )
}
