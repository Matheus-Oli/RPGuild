import { useQueryClient } from '@tanstack/react-query'
import { Eye } from 'lucide-react'
import { useState } from 'react'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { podeRevelar, revelarRolagem, type Rolagem } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { trocarRolagemNosCaches } from './useBandejaAoVivo'

/**
 * "Revelar" na rolagem escondida (ou oculta, ou cega) de quem rolou: mostra o resultado para a
 * mesa toda, sem volta. Para os outros, e depois de revelada, não aparece.
 */
export function BotaoRevelar({ rolagem }: { rolagem: Rolagem }) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const [revelando, setRevelando] = useState(false)
  if (!podeRevelar(rolagem, usuario?.id)) return null

  const revelar = async () => {
    setRevelando(true)
    try {
      trocarRolagemNosCaches(queryClient, await revelarRolagem(rolagem.campaignId, rolagem.id))
    } catch (e) {
      avisar(
        isApiError(e) && e.status === 409
          ? 'Esta rolagem já foi revelada.'
          : isApiError(e) && e.status === 404
            ? 'A rolagem não existe mais (as rolagens ficam 7 dias).'
            : 'Não foi possível revelar agora. Tente de novo.',
        'erro',
      )
    } finally {
      setRevelando(false)
    }
  }

  return (
    <button
      type="button"
      className="bj-revelar"
      disabled={revelando}
      title="Mostra o resultado para a mesa toda. Não tem volta."
      onClick={() => void revelar()}
    >
      <Eye aria-hidden="true" size={14} strokeWidth={2} />
      {revelando ? 'Revelando…' : 'Revelar'}
    </button>
  )
}
