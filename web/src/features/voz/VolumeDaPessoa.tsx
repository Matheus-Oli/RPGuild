import { Volume1, Volume2, VolumeX } from 'lucide-react'
import { Popover } from 'radix-ui'
import type { CSSProperties } from 'react'
import { Flutuante } from '@/features/mensagens/Flutuante'
import { podeMudarVolume } from '@/features/musica/mesaDeAudio'
import type { Participante } from '@/lib/api/chamada'
import { cn } from '@/lib/utils'
import { mudarVolumeDe } from './chamada'
import { usePreferenciasDeVoz, VOLUME_MAXIMO } from './estado'

/**
 * O volume de outra pessoa, só para quem ajusta. O botão cobre a faixa, o avatar ou o bloco em que está: clicar em
 * qualquer parte da pessoa abre. No iPhone não aparece, porque o Safari não deixa mudar o volume.
 */
export function VolumeDaPessoa({
  pessoa,
  className,
}: {
  pessoa: Participante
  className?: string
}) {
  const volume = usePreferenciasDeVoz((s) => s.volumes[pessoa.userId] ?? 1)
  if (!podeMudarVolume()) return null
  const porCento = Math.round(volume * 100)
  const Icone = porCento === 0 ? VolumeX : porCento < 100 ? Volume1 : Volume2
  const rotulo = `Volume de ${pessoa.name}`

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="voz-abre-volume"
          aria-label={`${rotulo}: ${porCento}%`}
          title={rotulo}
        >
          {porCento !== 100 && <span className="tabular-nums">{porCento}%</span>}
          <Icone aria-hidden="true" size={17} strokeWidth={2} />
        </button>
      </Popover.Trigger>
      <Flutuante className={cn('voz-volume', className)} aria-label={rotulo}>
        <div className="voz-volume-cab">
          <b className="voz-corta" title={pessoa.name}>
            {pessoa.name}
          </b>
          <span className="tabular-nums">{porCento}%</span>
        </div>
        <input
          type="range"
          className="mu-fina"
          min={0}
          max={VOLUME_MAXIMO * 100}
          step={5}
          value={porCento}
          aria-label={`${rotulo} (só para você)`}
          aria-valuetext={`${porCento}%`}
          style={{ '--parte': `${porCento / VOLUME_MAXIMO}%` } as CSSProperties}
          onChange={(e) => mudarVolumeDe(pessoa.userId, Number(e.target.value) / 100)}
        />
        <div className="voz-volume-pe">
          <small>Só muda para você.</small>
          <button
            type="button"
            className="ms-texto"
            disabled={porCento === 100}
            onClick={() => mudarVolumeDe(pessoa.userId, 1)}
          >
            Voltar a 100%
          </button>
        </div>
      </Flutuante>
    </Popover.Root>
  )
}
