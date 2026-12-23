import { Bell, BellOff } from 'lucide-react'
import { useAvisosNoAparelho } from '@/lib/avisosNoAparelho'
import { NO_IPHONE, useAvisosDeMensagem } from './useAvisosDeMensagem'

/** Liga e desliga os avisos de mensagem nova neste aparelho. */
export function BotaoDosAvisos({ meuId }: { meuId: string }) {
  const { estado, mudando, alternar } = useAvisosDeMensagem(meuId)
  if (estado === 'indisponivel') return null
  const ligado = estado === 'ligado'
  return (
    <button
      type="button"
      className="ms-icone"
      aria-pressed={ligado}
      aria-label="Avisos neste aparelho"
      title={ligado ? 'Avisos ligados neste aparelho' : 'Avisos desligados neste aparelho'}
      disabled={mudando}
      onClick={alternar}
    >
      {ligado ? (
        <Bell aria-hidden="true" size={19} strokeWidth={1.7} />
      ) : (
        <BellOff aria-hidden="true" size={19} strokeWidth={1.7} />
      )}
    </button>
  )
}

/** Enquanto a pessoa não liga nem dispensa: conta que dá para ser avisada com o site fechado. */
export function ConviteDosAvisos({ meuId }: { meuId: string }) {
  const { estado, mudando, alternar } = useAvisosDeMensagem(meuId)
  const { dispensado, dispensar } = useAvisosNoAparelho()
  if (dispensado || (estado !== 'desligado' && estado !== 'instalar')) return null
  return (
    <div className="ms-convite">
      <p>
        {estado === 'instalar'
          ? NO_IPHONE
          : 'Quer ser avisado neste aparelho quando chegar mensagem, mesmo com o site fechado?'}
      </p>
      <button type="button" className="ms-texto" onClick={dispensar}>
        {estado === 'instalar' ? 'Entendi' : 'Agora não'}
      </button>
      {estado === 'desligado' && (
        <button type="button" className="ms-botao" disabled={mudando} onClick={alternar}>
          {mudando ? 'Ligando…' : 'Ligar avisos'}
        </button>
      )}
    </div>
  )
}
