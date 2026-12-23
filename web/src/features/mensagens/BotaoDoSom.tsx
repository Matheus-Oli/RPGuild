import { Volume2, VolumeX } from 'lucide-react'
import { useSomDasMensagens } from '@/lib/somDasMensagens'

/** Liga e desliga o som de mensagem nova (vale para todas as conversas, neste navegador). */
export function BotaoDoSom() {
  const { ligado, alternar } = useSomDasMensagens()
  const Icone = ligado ? Volume2 : VolumeX
  return (
    <button
      type="button"
      className="ms-icone"
      aria-pressed={ligado}
      aria-label="Som de mensagem nova"
      title={ligado ? 'Som ligado' : 'Som desligado'}
      onClick={alternar}
    >
      <Icone aria-hidden="true" size={19} strokeWidth={1.7} />
    </button>
  )
}
