import { Volume1, Volume2, VolumeX } from 'lucide-react'
import ElasticSlider from '@/components/reactbits/ElasticSlider'
import { useVolumeDaMesa } from './volume'

/** Mudo e volume da música da mesa (só desta pessoa). */
export function ControleDeVolume() {
  const { volume, mudo, setVolume, alternarMudo } = useVolumeDaMesa()
  const Icone = mudo || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  return (
    <div className="mu-volume">
      <button
        type="button"
        className="mu-icone"
        aria-pressed={mudo}
        aria-label={mudo ? 'Ligar o som da música' : 'Mutar a música'}
        title={mudo ? 'Ligar o som' : 'Mutar'}
        onClick={alternarMudo}
      >
        <Icone aria-hidden="true" size={18} strokeWidth={1.8} />
      </button>
      <ElasticSlider
        value={mudo ? 0 : Math.round(volume * 100)}
        ariaLabel="Volume da música (só para você)"
        ariaValueText={mudo ? 'Mudo' : `${Math.round(volume * 100)}%`}
        onChange={(v) => setVolume(v / 100)}
      />
    </div>
  )
}
