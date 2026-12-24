import { Check, Cloud, TriangleAlert } from 'lucide-react'
import type { EstadoDoSalvamento } from './useSalvamentoAutomatico'

/** "Salvando…", "Salvo" ou o erro com "Tentar de novo". */
export function IndicadorDeSalvamento({
  estado,
  tentarDeNovo,
}: {
  estado: EstadoDoSalvamento
  tentarDeNovo: () => void
}) {
  if (estado === 'parado') return null
  if (estado === 'erro')
    return (
      <span className="fx-salvo erro" role="status">
        <TriangleAlert aria-hidden="true" size={15} strokeWidth={2} />
        Não foi possível salvar.
        <button type="button" className="bj-link" onClick={tentarDeNovo}>
          Tentar de novo
        </button>
      </span>
    )
  return (
    <span className="fx-salvo" role="status">
      {estado === 'salvando' ? (
        <Cloud aria-hidden="true" size={15} strokeWidth={2} />
      ) : (
        <Check aria-hidden="true" size={15} strokeWidth={2.2} />
      )}
      {estado === 'salvando' ? 'Salvando…' : 'Salvo'}
    </span>
  )
}
