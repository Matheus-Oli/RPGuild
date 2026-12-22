import { useEdicao } from '../../../componentes/edicao'
import {
  aplicarEfeito,
  comecouOTurnoDe,
  encerrarEfeito,
  recusarEfeito,
  textoDoEfeito,
  textoDoTemporario,
} from '../efeitosRecebidos'
import { useFu } from '../useFu'

/** Efeitos automáticos (passo D): o que outras criaturas mandaram para esta ficha. Aplicar ou recusar. */
export function EfeitosRecebidos() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const lista = dados.incomingEffects
  if (!lista.length) return <EfeitosQueDuram />
  return (
    <>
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
      <EfeitosQueDuram />
    </>
  )
}

/**
 * Efeitos que duram (passo E): o que está valendo na ficha agora. Os de cena acabam no "Fim da cena";
 * os de turno, no botão "Começou o turno de…" (o site não tem ordem de turno no Fabula Ultima) ou no
 * fim da cena; todos têm Encerrar.
 */
export function EfeitosQueDuram() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const lista = dados.temporaryEffects
  if (!lista.length) return null
  const deTurno = [...new Set(lista.filter((e) => e.until === 'turn').map((e) => e.from))]
  return (
    <div className="flex flex-col gap-1">
      <span className="lb">Efeitos que duram</span>
      <ul className="fu-lembretes" aria-label="Efeitos que duram">
        {lista.map((e) => (
          <li key={e.id} className="fx-pq flex items-center gap-2">
            <span>
              <b>
                {e.label || 'Efeito'} de {e.from || 'alguém'}
              </b>
              : {textoDoTemporario(e, e.from)}
            </span>
            {editavel && (
              <button
                type="button"
                className="fu-botao"
                onClick={() => mudarDados((d) => encerrarEfeito(d, e.id))}
              >
                Encerrar
              </button>
            )}
          </li>
        ))}
      </ul>
      {editavel &&
        deTurno.map((from) => (
          <button
            key={from}
            type="button"
            className="fu-botao self-start"
            onClick={() => mudarDados((d) => comecouOTurnoDe(d, from))}
          >
            Começou o turno de {from}
          </button>
        ))}
    </div>
  )
}
