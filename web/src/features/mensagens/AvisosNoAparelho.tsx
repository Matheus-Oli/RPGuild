import { Bell, BellOff } from 'lucide-react'
import { useState } from 'react'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { desligarAvisos, ligarAvisos, useAvisosNoAparelho } from '@/lib/avisosNoAparelho'

const NO_IPHONE =
  'No iPhone, toque em Compartilhar e em "Adicionar à Tela de Início". Depois abra o RPGuild por lá e ligue os avisos.'

function useAlternar(meuId: string) {
  const estado = useAvisosNoAparelho((s) => s.estado)
  const [mudando, setMudando] = useState(false)

  const alternar = async () => {
    if (estado === 'instalar') return avisar(NO_IPHONE)
    if (estado === 'bloqueado') {
      return avisar('Os avisos do RPGuild estão bloqueados nas configurações do navegador.', 'erro')
    }
    setMudando(true)
    try {
      if (estado === 'ligado') {
        await desligarAvisos()
        avisar('Avisos desligados neste aparelho.')
      } else if (await ligarAvisos(meuId)) {
        avisar('Pronto! Este aparelho avisa quando chegar mensagem.')
      }
    } catch (erro) {
      // DOMException: o navegador recusou (ex.: o Brave vem com o serviço de push desligado).
      const recusou = erro instanceof DOMException
      avisar(
        recusou ? 'O navegador não deixou ligar os avisos neste aparelho.' : mensagemDoErro(erro),
        'erro',
      )
    } finally {
      setMudando(false)
    }
  }

  return { estado, mudando, alternar: () => void alternar() }
}

/** Liga e desliga os avisos de mensagem nova neste aparelho. */
export function BotaoDosAvisos({ meuId }: { meuId: string }) {
  const { estado, mudando, alternar } = useAlternar(meuId)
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
  const { estado, mudando, alternar } = useAlternar(meuId)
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
