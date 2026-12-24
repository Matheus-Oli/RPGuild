import { Layers, ListMusic, Pause, Play, TvMinimalPlay } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { useMusica } from '@/components/layout/musica'
import { CapaDaMusica } from '@/features/musica/CapaDaMusica'
import { ControleDeVolume } from '@/features/musica/ControleDeVolume'
import { useMesaNaTela } from '@/features/musica/estado'
import { useJanelaDoYoutube } from '@/features/musica/janela'
import { useSonsPorCima } from '@/features/musica/sonsPorCima'
import { tempo } from '@/features/musica/tempo'
import { usePontoNaTela } from '@/features/musica/usePontoNaTela'
import {
  pararPorCima,
  tocarPorCima,
  useMusicas,
  type MusicasDaCampanha,
  type Tocador,
} from '@/lib/api/musicas'
import { cn } from '@/lib/utils'
import { BarraDoPlayer } from '../pagina/BarraDoPlayer'
import { PorCima } from '../pagina/PorCima'
import { ancoraDaSecao } from '../pagina/secoes'
import { useControleDoTocador, type ControleDoTocador } from '../pagina/useControleDoTocador'

/** A barra de baixo: o mestre controla a música da mesa; quem joga vê o que toca e mexe no próprio volume. */
export function MusicaNaSessao({ campanhaId }: { campanhaId: string }) {
  const dados = useMusicas(campanhaId).data
  return (
    <footer className="ss-musica" aria-label="Música">
      {dados &&
        (dados.canControl ? (
          <DoMestre campanhaId={campanhaId} dados={dados} />
        ) : (
          <DoJogador tocador={dados.player} />
        ))}
    </footer>
  )
}

/** O que impede a pessoa de ouvir: o navegador segurando o som, o vídeo fechado ou a trilha do site por cima. */
function Avisos({ tocador }: { tocador: Tocador }) {
  const bloqueado = useMesaNaTela((s) => s.mesa?.bloqueado)
  const { fechada, setFechada } = useJanelaDoYoutube()
  const trilha = useMusica((s) => s.ligada && !s.mesaTocando)
  const desligarTrilha = useMusica((s) => s.alternar)
  return (
    <>
      {bloqueado && (
        <span className="ss-musica-aviso">Clique em qualquer lugar da página para ouvir.</span>
      )}
      {tocador.track?.youtubeId && tocador.playing && fechada && (
        <button type="button" className="ss-bt" onClick={() => setFechada(false)}>
          <TvMinimalPlay aria-hidden="true" size={15} strokeWidth={1.8} /> Abrir o vídeo para ouvir
        </button>
      )}
      {trilha && (
        <button type="button" className="ss-bt" onClick={desligarTrilha}>
          Desligar a trilha do site
        </button>
      )}
    </>
  )
}

function DoJogador({ tocador }: { tocador: Tocador }) {
  const musica = tocador.track
  const sons = useSonsPorCima(tocador)
  const ponto = usePontoNaTela(tocador)
  const porCima = sons.map((s) => s.track.name).join(', ')
  return (
    <div className="ss-ouvinte">
      <div className="mu-player-musica">
        <CapaDaMusica />
        <span className="min-w-0">
          <b className="mu-corta" title={musica?.name ?? porCima}>
            {musica?.name ?? (porCima || 'Nada tocando')}
          </b>
          <span className="mu-player-estado mu-corta">
            {musica
              ? [
                  tocador.playing ? 'Tocando na mesa' : 'Pausada na mesa',
                  porCima && `por cima: ${porCima}`,
                ]
                  .filter(Boolean)
                  .join(', ')
              : porCima
                ? 'Tocando na mesa'
                : 'O mestre escolhe a música'}
          </span>
        </span>
      </div>
      {musica ? (
        <div className="mu-progresso">
          <span>{tempo(ponto)}</span>
          <span
            className="ss-progresso"
            style={{ '--parte': `${(ponto / musica.durationMs) * 100}%` } as CSSProperties}
          />
          <span>{tempo(musica.durationMs)}</span>
        </div>
      ) : (
        <span />
      )}
      <div className="ss-ouvinte-lado">
        <Avisos tocador={tocador} />
        <ControleDeVolume />
      </div>
    </div>
  )
}

function DoMestre({ campanhaId, dados }: { campanhaId: string; dados: MusicasDaCampanha }) {
  const controle = useControleDoTocador(campanhaId, dados)
  const [listaAberta, setListaAberta] = useState(false)
  const lista = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const sons = useSonsPorCima(dados.player)

  useEffect(() => {
    if (!listaAberta) return
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (!lista.current?.contains(alvo) && !botao.current?.contains(alvo)) setListaAberta(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setListaAberta(false)
      botao.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [listaAberta])

  return (
    <div className="ss-mestre-musica">
      <button
        ref={botao}
        type="button"
        className={cn('ss-bt', listaAberta && 'ligado')}
        aria-expanded={listaAberta}
        aria-controls="ss-lista-de-musicas"
        onClick={() => setListaAberta((a) => !a)}
      >
        <ListMusic aria-hidden="true" size={17} strokeWidth={1.8} />
        Músicas
        {sons.length > 0 && (
          <span className="camp-conta" title="Tocando por cima">
            {sons.length}
          </span>
        )}
      </button>
      <BarraDoPlayer
        campanhaId={campanhaId}
        tocador={dados.player}
        lista={dados.tracks}
        controle={controle}
        semPorCima
      />
      <Avisos tocador={dados.player} />
      {listaAberta && (
        <div
          ref={lista}
          id="ss-lista-de-musicas"
          className="ss-lista"
          role="group"
          aria-label="Músicas da campanha"
        >
          <ListaDeMusicas campanhaId={campanhaId} dados={dados} controle={controle} />
        </div>
      )}
    </div>
  )
}

function ListaDeMusicas({
  campanhaId,
  dados,
  controle,
}: {
  campanhaId: string
  dados: MusicasDaCampanha
  controle: ControleDoTocador
}) {
  const { player, tracks } = dados
  const sons = useSonsPorCima(player)
  return (
    <>
      <PorCima campanhaId={campanhaId} sons={sons} aplicar={controle.aplicar} />
      <AreaDeRolagem rotulo="Lista de músicas">
        <ul>
          {tracks.map((m) => {
            const atual = player.track?.id === m.id
            const tocando = atual && player.playing
            const porCima = sons.some((s) => s.track.id === m.id)
            const Icone = tocando ? Pause : Play
            return (
              <li key={m.id} className={cn(atual && 'atual')}>
                <button
                  type="button"
                  className="ss-lista-tocar"
                  aria-label={tocando ? `Pausar ${m.name}` : `Tocar ${m.name} para a mesa`}
                  onClick={() =>
                    void controle.mandar(
                      atual
                        ? { playing: !tocando }
                        : { trackId: m.id, playing: true, positionMs: 0 },
                    )
                  }
                >
                  <Icone aria-hidden="true" size={15} strokeWidth={1.8} fill="currentColor" />
                  <span className="mu-corta" title={m.name}>
                    {m.name}
                  </span>
                  <span className="num">{tempo(m.durationMs)}</span>
                </button>
                {!m.youtubeId && (!atual || porCima) && (
                  <button
                    type="button"
                    className={cn('mu-icone', porCima && 'ligado')}
                    aria-pressed={porCima}
                    aria-label={`Tocar ${m.name} por cima`}
                    title={porCima ? 'Parar de tocar por cima' : 'Tocar por cima da principal'}
                    onClick={() =>
                      void controle.aplicar(
                        porCima
                          ? pararPorCima(campanhaId, m.id)
                          : tocarPorCima(campanhaId, m.id, { volume: 60, loop: true }),
                      )
                    }
                  >
                    <Layers aria-hidden="true" size={16} strokeWidth={1.8} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {tracks.length === 0 && <p className="ss-aviso">Nenhuma música na campanha ainda.</p>}
      </AreaDeRolagem>
      <Link className="ss-bt" to={`/campanhas/${campanhaId}#${ancoraDaSecao('musicas')}`}>
        Enviar e organizar músicas
      </Link>
    </>
  )
}
