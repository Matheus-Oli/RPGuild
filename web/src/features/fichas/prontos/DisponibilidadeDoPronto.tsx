import { useId } from 'react'
import { useMembros } from '@/lib/api/campanhas'
import type { PersonagemPronto } from '@/lib/api/fichas'
import { useAcoesDoPronto } from './useAcoesDoPronto'

/** O mestre liga o personagem pronto e escolhe quem vê: a mesa toda ou alguns jogadores. */
export function DisponibilidadeDoPronto({
  campanhaId,
  pronto,
}: {
  campanhaId: string
  pronto: PersonagemPronto
}) {
  const rotuloId = useId()
  const { mudar, ocupado } = useAcoesDoPronto(campanhaId)
  const jogadores = (useMembros(campanhaId).data ?? []).filter((m) => m.role === 'player')
  const { available, viewerIds } = pronto

  const alternar = (userId: string) => {
    const atuais = viewerIds ?? []
    const novos = atuais.includes(userId)
      ? atuais.filter((id) => id !== userId)
      : [...atuais, userId]
    // Ninguém marcado volta para a mesa toda: para esconder existe a chave.
    void mudar(pronto.id, { available, viewerIds: novos.length ? novos : null })
  }

  return (
    <div className="pp-disp">
      <div className="pp-ligar">
        <span id={rotuloId}>Disponível para os jogadores</span>
        <button
          type="button"
          role="switch"
          className="cf-chave"
          aria-checked={available}
          aria-labelledby={rotuloId}
          disabled={ocupado}
          onClick={() => void mudar(pronto.id, { available: !available, viewerIds })}
        />
      </div>
      {available && jogadores.length > 0 && (
        <div className="bj-chips" role="group" aria-label="Quem vê">
          <button
            type="button"
            className="bj-chip"
            aria-pressed={viewerIds === null}
            disabled={ocupado}
            onClick={() => void mudar(pronto.id, { available, viewerIds: null })}
          >
            Mesa toda
          </button>
          {jogadores.map((j) => (
            <button
              key={j.userId}
              type="button"
              className="bj-chip"
              aria-pressed={!!viewerIds?.includes(j.userId)}
              disabled={ocupado}
              onClick={() => alternar(j.userId)}
            >
              {j.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
