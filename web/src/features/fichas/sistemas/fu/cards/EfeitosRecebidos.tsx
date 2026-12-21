import { useEdicao } from '../../../componentes/edicao'
import { aplicarEfeito, recusarEfeito, textoDoEfeito } from '../efeitosRecebidos'
import { useFu } from '../useFu'

/** Efeitos automáticos (passo D): o que outras criaturas mandaram para esta ficha. Aplicar ou recusar. */
export function EfeitosRecebidos() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const lista = dados.incomingEffects
  if (!lista.length) return null
  return (
    <ul className="fu-lembretes" aria-label="Efeitos recebidos">
      {lista.map((e) => (
        <li key={e.id} className="fx-pq flex flex-col gap-1">
          <span>
            <b>
              {e.label || 'Efeito'} de {e.from || 'alguém'}
            </b>
            : {textoDoEfeito(e)}
          </span>
          {editavel && (
            <span className="flex gap-1">
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudarDados((d) => aplicarEfeito(d, e))}
              >
                Aplicar
              </button>
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudarDados((d) => recusarEfeito(d, e.id))}
              >
                Recusar
              </button>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
