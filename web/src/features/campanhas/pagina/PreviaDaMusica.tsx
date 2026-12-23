import { Play, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { usePrevia } from '@/features/musica/previa'
import { tempo } from '@/features/musica/tempo'
import { useVolumeDaMesa } from '@/features/musica/volume'
import type { Musica } from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'

/** O arquivo tocando só neste navegador, com o ponto para arrastar. */
function Arquivo({ musica, onParar }: { musica: Musica & { url: string }; onParar: () => void }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [ponto, setPonto] = useState(0)
  const volume = useVolumeDaMesa((s) => s.volume)
  useEffect(() => {
    if (audio.current) audio.current.volume = volume
  }, [volume])
  return (
    <div className="mu-progresso">
      <audio
        ref={audio}
        src={musica.url}
        autoPlay
        onTimeUpdate={(e) => setPonto(e.currentTarget.currentTime * 1000)}
        onEnded={onParar}
        onError={() => {
          avisar(`Não foi possível tocar "${musica.name}".`, 'erro')
          onParar()
        }}
      />
      <span>{tempo(ponto)}</span>
      <input
        type="range"
        className="mu-fina"
        min={0}
        max={musica.durationMs}
        step={1000}
        value={ponto}
        aria-label="Ponto da música (só para você)"
        aria-valuetext={tempo(ponto)}
        style={{ '--parte': `${(ponto / musica.durationMs) * 100}%` } as CSSProperties}
        onChange={(e) => {
          const ms = Number(e.target.value)
          setPonto(ms)
          if (audio.current) audio.current.currentTime = ms / 1000
        }}
      />
      <span>{tempo(musica.durationMs)}</span>
    </div>
  )
}

/**
 * O mestre ouve a música antes de tocar para a mesa. Nada sai deste navegador, e enquanto isso a
 * música da mesa fica muda só para ele. O vídeo do YouTube fica à vista, como os termos pedem.
 */
export function PreviaDaMusica({
  musica,
  onTocar,
  onParar,
}: {
  musica: Musica
  onTocar: () => void
  onParar: () => void
}) {
  useEffect(() => {
    usePrevia.setState({ ouvindo: true })
    return () => usePrevia.setState({ ouvindo: false })
  }, [])
  return (
    <div className="mu-por-cima" role="group" aria-label="Só você ouve">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 flex-[1_1_130px]">
          <span className="block text-sm text-muted-foreground">Só você ouve</span>
          <b className="mu-corta" title={musica.name}>
            {musica.name}
          </b>
        </span>
        <span className="flex flex-none items-center gap-1">
          <button type="button" className="mu-alternar" onClick={onTocar}>
            <Play aria-hidden="true" size={14} fill="currentColor" />
            Tocar para a mesa
          </button>
          <button
            type="button"
            className="mu-icone"
            aria-label="Parar de ouvir"
            title="Parar de ouvir"
            onClick={onParar}
          >
            <X aria-hidden="true" size={17} strokeWidth={1.8} />
          </button>
        </span>
      </div>
      {musica.youtubeId ? (
        <iframe
          className="mu-previa-video"
          title={musica.name}
          src={`https://www.youtube-nocookie.com/embed/${musica.youtubeId}?autoplay=1&playsinline=1&rel=0`}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        musica.url && <Arquivo musica={{ ...musica, url: musica.url }} onParar={onParar} />
      )}
    </div>
  )
}
