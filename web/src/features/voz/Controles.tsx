import { HeadphoneOff, Headphones, Mic, MicOff, PhoneOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { alternarFone, alternarMudo, sairDaChamada } from './chamada'
import { useChamada, usePreferenciasDeVoz } from './estado'

export function BotaoDoMicrofone() {
  const mudo = useChamada((s) => s.mudo)
  const atalho = usePreferenciasDeVoz((s) => s.atalhoDoMicrofone)
  const rotulo = mudo ? 'Ligar o microfone' : 'Desligar o microfone'
  const Icone = mudo ? MicOff : Mic
  return (
    <button
      type="button"
      className={cn('voz-botao', mudo && 'mudo')}
      aria-pressed={mudo}
      aria-label={rotulo}
      title={atalho ? `${rotulo} (${atalho.rotulo})` : rotulo}
      onClick={() => void alternarMudo()}
    >
      <Icone aria-hidden="true" size={20} strokeWidth={1.8} />
    </button>
  )
}

/** Desliga o som da chamada inteira só para esta pessoa. */
export function BotaoDoFone() {
  const semSom = useChamada((s) => s.semSom)
  const rotulo = semSom ? 'Ligar o fone' : 'Desligar o fone'
  const Icone = semSom ? HeadphoneOff : Headphones
  return (
    <button
      type="button"
      className={cn('voz-botao', semSom && 'mudo')}
      aria-pressed={semSom}
      aria-label={rotulo}
      title={semSom ? rotulo : 'Desligar o fone (você não ouve e não fala)'}
      onClick={alternarFone}
    >
      <Icone aria-hidden="true" size={20} strokeWidth={1.8} />
    </button>
  )
}

export function BotaoDeSair() {
  return (
    <button
      type="button"
      className="voz-botao sair"
      aria-label="Sair da chamada"
      title="Sair da chamada"
      onClick={sairDaChamada}
    >
      <PhoneOff aria-hidden="true" size={20} strokeWidth={1.8} />
    </button>
  )
}
