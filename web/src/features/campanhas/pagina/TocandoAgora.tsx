import { useQueryClient } from '@tanstack/react-query'
import { Pause, Play, Repeat1, SkipBack, SkipForward, Square } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { ControleDeVolume } from '@/features/musica/ControleDeVolume'
import { desenhoDaOnda } from '@/features/musica/onda'
import { tempo } from '@/features/musica/tempo'
import { useArraste } from '@/features/musica/useArraste'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  chaveDasMusicas,
  controlarTocador,
  mudarTransicao,
  pontoAtual,
  type Musica,
  type MusicasDaCampanha,
  type Tocador,
} from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { TransicaoDasMusicas } from './TransicaoDasMusicas'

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

/**
 * A onda da música, que também é a barra do ponto: arrastar (ou usar as setas) muda para todos ao
 * soltar. O desenho sai do id da música, não do som.
 */
function Onda({
  musica,
  tocador,
  onIrPara,
}: {
  musica: Musica
  tocador: Tocador
  onIrPara: (ms: number) => Promise<void>
}) {
  const ponto = usePontoNaTela(tocador)
  const { mostrado, eventos } = useArraste(ponto, onIrPara)
  const barras = useMemo(() => desenhoDaOnda(musica.id), [musica.id])
  const tocado = (mostrado / musica.durationMs) * barras.length

  return (
    <div>
      <div className={cn('mu-onda', tocador.playing && 'tocando')}>
        <div className="mu-onda-barras" aria-hidden="true">
          {barras.map((altura, i) => (
            <span
              key={i}
              className={cn(i < tocado && 'tocada')}
              style={
                { '--altura': `${altura}%`, '--atraso': `${(i % 7) * -0.23}s` } as CSSProperties
              }
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={musica.durationMs}
          step={1000}
          value={mostrado}
          aria-label="Ponto da música (para todos)"
          aria-valuetext={tempo(mostrado)}
          {...eventos}
        />
      </div>
      <div className="flex justify-between text-sm text-muted-foreground tabular-nums">
        <span>{tempo(mostrado)}</span>
        <span>{tempo(musica.durationMs)}</span>
      </div>
    </div>
  )
}

/** O player do mestre: o que ele faz aqui vale para a mesa toda (menos o volume, que é só dele). */
export function TocandoAgora({
  campanhaId,
  dados,
}: {
  campanhaId: string
  dados: MusicasDaCampanha
}) {
  const queryClient = useQueryClient()
  const t = dados.player
  const musica = t.track
  const lista = dados.tracks

  /** Guarda na hora o estado que a API respondeu, sem esperar o aviso em tempo real. */
  const aplicar = (resposta: Promise<Tocador>) =>
    resposta.then(
      (player) => {
        queryClient.setQueryData<MusicasDaCampanha>(chaveDasMusicas(campanhaId), (d) =>
          d && player.version >= d.player.version ? { ...d, player } : d,
        )
      },
      (e: unknown) => avisar(mensagemDoErro(e), 'erro'),
    )

  const mandar = (pedido: Partial<Parameters<typeof controlarTocador>[1]>) =>
    aplicar(
      controlarTocador(campanhaId, {
        trackId: musica?.id ?? null,
        playing: t.playing,
        repeat: t.repeat,
        ...pedido,
      }),
    )

  /** Vai para a música `passo` posições adiante na lista, dando a volta. */
  const andar = (passo: number) => {
    const i = lista.findIndex((m) => m.id === musica?.id)
    const destino = lista[(i + passo + lista.length) % lista.length]
    if (destino) void mandar({ trackId: destino.id, playing: true, positionMs: 0 })
  }

  const repetindo = t.repeat === 'one'

  return (
    <section className="mu-tocador cartao" aria-label="Tocando agora">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="mu-painel-titulo m-0">Tocando agora</h3>
        {musica && (
          <span className={cn('mu-estado', t.playing && 'tocando')}>
            {t.playing ? 'na mesa' : 'pausada'}
          </span>
        )}
      </div>
      {musica ? (
        <>
          <b className="mu-titulo font-cinzel">{musica.name}</b>
          <Onda
            key={musica.id}
            musica={musica}
            tocador={t}
            onIrPara={(positionMs) => mandar({ positionMs })}
          />
          <div className="mu-controles">
            <button
              type="button"
              className="mu-icone"
              aria-label="Parar a música"
              title="Parar"
              onClick={() => void mandar({ trackId: null, playing: false })}
            >
              <Square aria-hidden="true" size={17} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="mu-icone"
              aria-label="Anterior"
              title="Anterior"
              onClick={() =>
                lista.length < 2 || pontoAtual(t) > VOLTA_AO_COMECO_MS
                  ? void mandar({ positionMs: 0 })
                  : andar(-1)
              }
            >
              <SkipBack aria-hidden="true" size={19} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="mu-tocar grande"
              aria-label={t.playing ? 'Pausar' : 'Continuar'}
              title={t.playing ? 'Pausar' : 'Continuar'}
              onClick={() => void mandar({ playing: !t.playing })}
            >
              {t.playing ? (
                <Pause aria-hidden="true" size={22} strokeWidth={1.9} />
              ) : (
                <Play aria-hidden="true" size={22} strokeWidth={1.9} />
              )}
            </button>
            <button
              type="button"
              className="mu-icone"
              aria-label="Próxima"
              title="Próxima"
              disabled={lista.length < 2}
              onClick={() => andar(1)}
            >
              <SkipForward aria-hidden="true" size={19} strokeWidth={1.8} />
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
              onClick={() => void mandar({ repeat: repetindo ? 'all' : 'one' })}
            >
              <Repeat1 aria-hidden="true" size={18} strokeWidth={1.8} />
            </button>
          </div>
        </>
      ) : (
        <p className="m-0 text-muted-foreground">
          Nada tocando. Clique em ▶ numa música da lista para tocar para a mesa toda.
        </p>
      )}
      <TransicaoDasMusicas
        tocador={t}
        temVideo={lista.some((m) => m.youtubeId)}
        onMudar={(tipo, ms) => aplicar(mudarTransicao(campanhaId, tipo, ms))}
      />
      <div className="mu-seu-volume">
        <span>Seu volume</span>
        <ControleDeVolume />
      </div>
      <small className="text-muted-foreground">
        Cada jogador controla o próprio volume e pode mutar.
      </small>
    </section>
  )
}
