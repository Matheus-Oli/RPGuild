import { CampoNumerico } from '../../../componentes/campos'
import { Contador } from '../../../componentes/Contador'
import { useEdicao } from '../../../componentes/edicao'
import { restantesDe, textoDaRecarga, usadosDe } from '../uso/regras'
import { useDnd, useNumeros } from '../useDnd'

/** Acima disto, em vez de uma bolinha por uso, um campo com os usos que restam. */
const MAXIMO_EM_BOLINHAS = 12

/**
 * Os recursos da ficha (usos de Fúria, Inspiração de Bardo, pontos de feitiçaria, cargas de item…):
 * o máximo e a recarga vêm do motor; a ficha só guarda quanto foi usado (`resources[id].used`).
 * Os descansos do cabeçalho devolvem os usos.
 */
export function Recursos() {
  const { dados: d, mudarDados } = useDnd()
  const n = useNumeros()
  const editavel = useEdicao()
  const gastar = (id: string, used: number) => mudarDados({ resources: { [id]: { used } } })

  if (!n.recursos.length)
    return (
      <p className="fx-pq">
        Nenhum recurso com contador. Os de classe, espécie, talento e item mágico aparecem aqui
        quando a ficha tem a ref do catálogo.
      </p>
    )

  return (
    <ul className="rc-lista">
      {n.recursos.map((r) => {
        const usados = usadosDe(d, r)
        return (
          <li key={r.id} className="rc-lin">
            <div className="rc-t">
              <b>{r.nome}</b>
              <span className="fx-pq">
                {r.origem} · {textoDaRecarga(r)}
              </span>
            </div>
            <div className="rc-cont num">
              {r.maximo <= MAXIMO_EM_BOLINHAS ? (
                <Contador
                  forma="bola"
                  total={r.maximo}
                  usados={usados}
                  rotulo={(i, u) => `${r.nome}: uso ${i + 1}${u ? ', gasto' : ''}`}
                  aoMudar={(v) => gastar(r.id, v)}
                />
              ) : (
                <>
                  <CampoNumerico
                    rotulo={`${r.nome} restantes`}
                    valor={restantesDe(d, r)}
                    min={0}
                    max={r.maximo}
                    aoMudar={(v) => gastar(r.id, r.maximo - v)}
                  />
                  <span>de {r.maximo}</span>
                </>
              )}
              {r.maximo <= MAXIMO_EM_BOLINHAS && (
                <span className="rc-n" aria-hidden="true">
                  {r.maximo - usados}/{r.maximo}
                </span>
              )}
            </div>
          </li>
        )
      })}
      {!editavel && <li className="fx-pq">Só o dono muda os usos.</li>}
    </ul>
  )
}
