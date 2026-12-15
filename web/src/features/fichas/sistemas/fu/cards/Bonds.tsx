import { Escolha } from '@/components/comum/Escolha'
import { BotaoAdicionar, CampoDeTexto } from '../../../componentes/campos'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { MAXIMO_DE_BONDS, PARES_DE_EMOCAO, type Bond } from '../dados'
import { forcaDoBond } from '../regras'
import { NOME_DA_EMOCAO } from '../textos'
import { useFu } from '../useFu'

const bondVazio = (): Bond => ({
  id: novoId(),
  name: '',
  admiration: false,
  inferiority: false,
  loyalty: false,
  mistrust: false,
  affection: false,
  hatred: false,
})

/** Até seis Bonds, cada um com no máximo uma emoção de cada par; a força é calculada. */
export function Bonds() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const mudarLista = (mudar: (l: Bond[]) => Bond[]) =>
    mudarDados((d) => ({ bonds: mudar(d.bonds) }))
  return (
    <div className="fu-bonds">
      <ListaEditavel
        itens={dados.bonds}
        aoMudar={mudarLista}
        nome={(b) => b.name}
        vazio={<p className="fx-pq">Nenhum Bond ainda.</p>}
      >
        {(b, { mudar, remover }) => (
          <div className="fu-bond">
            <div className="fx-row fu-bond-topo">
              <CampoDeTexto
                className="fu-bond-nome"
                rotulo="Com quem ou com o quê"
                placeholder="Com quem ou com o quê"
                valor={b.name}
                maxLength={80}
                aoMudar={(name) => mudar({ name })}
              />
              <span className="fu-forca num" title="Força do Bond (número de emoções)">
                Força {forcaDoBond(b)}
              </span>
              <BotaoRemover nome={b.name || 'Bond'} onClick={remover} />
            </div>
            <div className="fu-emocoes">
              {PARES_DE_EMOCAO.map(([a, c]) =>
                editavel ? (
                  <Escolha
                    key={a}
                    rotulo={`${NOME_DA_EMOCAO[a]} ou ${NOME_DA_EMOCAO[c]}`}
                    opcoes={[
                      { valor: a, rotulo: NOME_DA_EMOCAO[a] },
                      { valor: c, rotulo: NOME_DA_EMOCAO[c] },
                    ]}
                    valor={b[a] ? a : b[c] ? c : ''}
                    formato="botoes"
                    compacta
                    desmarcavel
                    aoMudar={(v) => mudar({ [a]: v === a, [c]: v === c })}
                  />
                ) : b[a] || b[c] ? (
                  <span key={a} className="fx-chip">
                    {NOME_DA_EMOCAO[b[a] ? a : c]}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        )}
      </ListaEditavel>
      {dados.bonds.length < MAXIMO_DE_BONDS ? (
        <BotaoAdicionar onClick={() => mudarLista((l) => [...l, bondVazio()])}>
          Adicionar Bond
        </BotaoAdicionar>
      ) : (
        <span className="fx-pq">Já são {MAXIMO_DE_BONDS} Bonds, o máximo.</span>
      )}
    </div>
  )
}
