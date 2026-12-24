import { Mic, MicOff, PhoneOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { alternarMudo, sairDaChamada } from './chamada'
import { useChamada } from './estado'

export function BotaoDoMicrofone() {
  const mudo = useChamada((s) => s.mudo)
  const rotulo = mudo ? 'Ligar o microfone' : 'Desligar o microfone'
  const Icone = mudo ? MicOff : Mic
  return (
    <button
      type="button"
      className={cn('voz-botao', mudo && 'mudo')}
      aria-pressed={mudo}
      aria-label={rotulo}
      title={rotulo}
      onClick={alternarMudo}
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
