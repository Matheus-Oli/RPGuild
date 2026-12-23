import type { CSSProperties } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { useArraste } from '@/features/musica/useArraste'
import type { Tocador, Transicao } from '@/lib/api/musicas'

const TIPOS: { valor: Transicao; rotulo: string; explicacao: string }[] = [
  { valor: 'cross', rotulo: 'Cruzar', explicacao: 'Uma some enquanto a outra entra.' },
  { valor: 'fade', rotulo: 'Sumir e entrar', explicacao: 'Uma some e só então a outra entra.' },
  { valor: 'cut', rotulo: 'Corte seco', explicacao: 'A próxima começa na hora.' },
]

const segundos = (ms: number) =>
  `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`

/** Como uma música dá lugar à outra: vale para a campanha toda. */
export function TransicaoDasMusicas({
  tocador,
  temVideo,
  onMudar,
}: {
  tocador: Tocador
  temVideo: boolean
  onMudar: (tipo: Transicao, duracaoMs: number) => Promise<void>
}) {
  const { transition, transitionMs } = tocador
  const { mostrado, eventos } = useArraste(transitionMs, (ms) => onMudar(transition, ms))
  const tipo = TIPOS.find((t) => t.valor === transition)

  return (
    <div className="mu-transicao">
      <b>Transição entre músicas</b>
      <Escolha
        compacta
        rotulo="Transição entre músicas"
        opcoes={TIPOS}
        valor={transition}
        aoMudar={(v) => void onMudar(v as Transicao, transitionMs)}
      />
      {transition !== 'cut' && (
        <div className="mu-duracao">
          <input
            type="range"
            className="mu-fina"
            min={0}
            max={10000}
            step={500}
            value={mostrado}
            aria-label="Duração da transição"
            aria-valuetext={segundos(mostrado)}
            style={{ '--parte': `${mostrado / 100}%` } as CSSProperties}
            {...eventos}
          />
          <span className="tabular-nums">{segundos(mostrado)}</span>
        </div>
      )}
      <small className="text-muted-foreground">
        {tipo?.explicacao}
        {transition === 'cross' &&
          temVideo &&
          ' Com um vídeo do YouTube não dá para cruzar: um some e o outro entra.'}
      </small>
    </div>
  )
}
