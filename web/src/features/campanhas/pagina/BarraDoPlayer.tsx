import { Blend, Pause, Play, Repeat1, SkipBack, SkipForward, Square } from 'lucide-react'
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'
import { CapaDaMusica } from '@/features/musica/CapaDaMusica'
import { ControleDeVolume } from '@/features/musica/ControleDeVolume'
import { useSonsPorCima } from '@/features/musica/sonsPorCima'
import { tempo } from '@/features/musica/tempo'
import { useArraste } from '@/features/musica/useArraste'
import { mudarTransicao, pontoAtual, type Musica, type Tocador } from '@/lib/api/musicas'
import { cn } from '@/lib/utils'
import { PorCima } from './PorCima'
import { TransicaoDasMusicas } from './TransicaoDasMusicas'
import type { ControleDoTocador } from './useControleDoTocador'

/** Passado este ponto, "Anterior" recomeça a música em vez de voltar uma (ms). */
const VOLTA_AO_COMECO_MS = 3000

/** O ponto da música, atualizado na tela a cada meio segundo enquanto toca. */
function usePontoNaTela(tocador: Tocador) {
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tocador.playing) return
    const id = window.setInterval(() => setTique((n) => n + 1), 500)
    return () => window.clearInterval(id)
  }, [tocador])
  return tocador.track ? pontoAtual(tocador) : 0
}

/** O ponto da música: arrastar (ou usar as setas) muda para todos ao soltar. */
function Progresso({
  musica,
  tocador,
  onIrPara,
}: {
  musica: Musica
  tocador: Tocador
  onIrPara: (ms: number) => Promise<void>
}) {
  const { mostrado, eventos } = useArraste(usePontoNaTela(tocador), onIrPara)
  return (
    <div className="mu-progresso">
      <span>{tempo(mostrado)}</span>
      <input
        type="range"
        className="mu-fina"
        min={0}
        max={musica.durationMs}
        step={1000}
        value={mostrado}
        aria-label="Ponto da música (para todos)"
        aria-valuetext={tempo(mostrado)}
        style={{ '--parte': `${(mostrado / musica.durationMs) * 100}%` } as CSSProperties}
        {...eventos}
      />
      <span>{tempo(musica.durationMs)}</span>
    </div>
  )
}

/** A barra do mestre: o que ele faz aqui vale para a mesa toda (menos o volume, que é só dele). */
export function BarraDoPlayer({
  campanhaId,
  tocador: t,
  lista,
  controle,
  children,
}: {
  campanhaId: string
  tocador: Tocador
  lista: Musica[]
  controle: ControleDoTocador
  /** A prévia do mestre, no alto da barra. */
  children?: ReactNode
}) {
  const { aplicar, mandar, andar, tocarOuPausar } = controle
  const [transicaoAberta, setTransicaoAberta] = useState(false)
  const idDaTransicao = useId()
  const musica = t.track
  const sons = useSonsPorCima(t)
  const repetindo = t.repeat === 'one'

  return (
    <section className="mu-player" aria-label="Player da mesa">
      {transicaoAberta && (
        <div id={idDaTransicao} className="mu-player-transicao">
          <TransicaoDasMusicas
            tocador={t}
            temVideo={lista.some((m) => m.youtubeId)}
            onMudar={(tipo, ms) => aplicar(mudarTransicao(campanhaId, tipo, ms))}
          />
        </div>
      )}
      {children}
      <PorCima campanhaId={campanhaId} sons={sons} aplicar={aplicar} />
      <div className="mu-player-musica">
        {musica && <CapaDaMusica />}
        <span className="min-w-0">
          <b className="mu-corta" title={musica?.name}>
            {musica?.name ?? 'Nada tocando'}
          </b>
          <span className="mu-player-estado">
            {!musica ? 'Escolha uma música da lista' : t.playing ? 'Tocando na mesa' : 'Pausada'}
          </span>
        </span>
      </div>
      <div className="mu-player-centro">
        <div className="mu-controles">
          <button
            type="button"
            className="mu-icone"
            aria-label="Parar a música"
            title="Parar"
            disabled={!musica}
            onClick={() => void mandar({ trackId: null, playing: false })}
          >
            <Square aria-hidden="true" size={16} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="mu-icone"
            aria-label="Anterior"
            title="Anterior"
            disabled={!musica}
            onClick={() =>
              lista.length < 2 || pontoAtual(t) > VOLTA_AO_COMECO_MS
                ? void mandar({ positionMs: 0 })
                : andar(-1)
            }
          >
            <SkipBack aria-hidden="true" size={19} strokeWidth={1.8} fill="currentColor" />
          </button>
          <button
            type="button"
            className="mu-tocar"
            aria-label={t.playing ? 'Pausar' : 'Tocar'}
            title={t.playing ? 'Pausar' : 'Tocar'}
            disabled={!lista.length}
            onClick={tocarOuPausar}
          >
            {t.playing ? (
              <Pause aria-hidden="true" size={17} strokeWidth={1.8} fill="currentColor" />
            ) : (
              <Play aria-hidden="true" size={17} strokeWidth={1.8} fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            className="mu-icone"
            aria-label="Próxima"
            title="Próxima"
            disabled={!musica || lista.length < 2}
            onClick={() => andar(1)}
          >
            <SkipForward aria-hidden="true" size={19} strokeWidth={1.8} fill="currentColor" />
          </button>
          <button
            type="button"
            className={cn('mu-icone', repetindo && 'ligado')}
            aria-pressed={repetindo}
            aria-label="Repetir esta música"
            title={
              repetindo
                ? 'Repetindo esta música. Clique para seguir a lista.'
                : 'Seguindo a lista. Clique para repetir só esta música.'
            }
            disabled={!musica}
            onClick={() => void mandar({ repeat: repetindo ? 'all' : 'one' })}
          >
            <Repeat1 aria-hidden="true" size={17} strokeWidth={1.8} />
          </button>
        </div>
        {musica && (
          <Progresso
            key={musica.id}
            musica={musica}
            tocador={t}
            onIrPara={(positionMs) => mandar({ positionMs })}
          />
        )}
      </div>
      <div className="mu-player-lado">
        <button
          type="button"
          className={cn('mu-icone', transicaoAberta && 'ligado')}
          aria-expanded={transicaoAberta}
          aria-controls={transicaoAberta ? idDaTransicao : undefined}
          aria-label="Transição entre músicas"
          title="Transição entre músicas"
          onClick={() => setTransicaoAberta((a) => !a)}
        >
          <Blend aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
        <ControleDeVolume />
      </div>
    </section>
  )
}
