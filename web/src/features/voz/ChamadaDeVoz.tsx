import { useChamadasAoVivo } from '@/lib/api/chamada'
import { useAvisos } from '@/lib/avisos'
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'
import { BarraDaChamada } from './BarraDaChamada'
import { entrarNaChamada } from './chamada'
import { useChamada } from './estado'

/** A chamada de voz no site inteiro: a barra de quem está nela e o aviso de que o grupo abriu uma. */
export function ChamadaDeVoz() {
  const fora = useChamada((s) => s.status === 'fora')
  useChamadasAoVivo()
  useEventoDoSininho('NotificationCreated', ({ type, data }) => {
    if (type !== 'call_started') return
    const campanha = { id: String(data.campaignId), name: String(data.campaignName) }
    if (useChamada.getState().campanha?.id === campanha.id) return
    const quem = String(data.name || data.nick)
    useAvisos.getState().mostrar(`${quem} abriu a chamada de voz de ${campanha.name}.`, 'ok', {
      rotulo: 'Entrar',
      aoClicar: () => entrarNaChamada(campanha),
    })
  })
  return fora ? null : <BarraDaChamada />
}
