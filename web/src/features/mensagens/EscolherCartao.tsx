import { useState } from 'react'
import {
  useParaMandar,
  type CartaoParaMandar,
  type Conversa,
  type TipoDoCartao,
} from '@/lib/api/conversas'
import { bateComABusca } from '@/features/campanhas/regras'
import { formulaDaRolagem, testeDaRolagem } from '@/features/rolagens/regras'
import { quandoFoi } from '@/lib/datas'
import { ICONE_DO_CARTAO } from './CartaoNaMensagem'

/** Com poucos itens, a busca só atrapalha. */
const COM_BUSCA = 8

const TITULO: Record<TipoDoCartao, string> = {
  roll: 'Mandar uma rolagem',
  sheet: 'Mandar uma ficha',
  document: 'Mandar um documento',
}

interface EscolherCartaoProps {
  conversa: Conversa
  tipo: TipoDoCartao
  aoEscolher: (cartao: CartaoParaMandar) => void
}

/** As minhas rolagens, fichas ou documentos que dá para mandar nesta conversa. */
export function EscolherCartao({ conversa, tipo, aoEscolher }: EscolherCartaoProps) {
  const { data, isError, refetch } = useParaMandar(conversa.id)
  const [busca, setBusca] = useState('')
  const Icone = ICONE_DO_CARTAO[tipo]

  const itens = !data
    ? []
    : tipo === 'roll'
      ? data.rolls.map((r) => ({
          id: r.id,
          name: testeDaRolagem(r),
          detalhe: `${formulaDaRolagem(r)} · ${quandoFoi(r.createdAt)}`,
          total: r.total,
        }))
      : data.campaigns.flatMap((c) =>
          (tipo === 'sheet' ? c.sheets : c.documents).map((i) => ({
            ...i,
            detalhe: c.name,
            total: null,
          })),
        )
  const achados = itens.filter((i) => bateComABusca({ name: i.name, nick: i.detalhe }, busca))

  const vazio =
    tipo === 'roll'
      ? 'Você não tem rolagens dos últimos 7 dias.'
      : conversa.type === 'campaign'
        ? `Você não tem ${tipo === 'sheet' ? 'ficha' : 'documento'} para mandar nesta campanha.`
        : `Para mandar ${tipo === 'sheet' ? 'uma ficha' : 'um documento'}, todos aqui precisam estar na mesma campanha.`

  return (
    <div className="ms-cartoes">
      <h3>{TITULO[tipo]}</h3>
      {itens.length > COM_BUSCA && (
        <input
          type="search"
          className="ms-cartoes-busca"
          aria-label="Buscar"
          placeholder="Buscar"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      )}
      {isError ? (
        <p>
          Não deu para carregar.{' '}
          <button type="button" className="ms-texto" onClick={() => void refetch()}>
            Tentar de novo
          </button>
        </p>
      ) : !data ? (
        <p role="status">Carregando…</p>
      ) : itens.length === 0 ? (
        <p>{vazio}</p>
      ) : achados.length === 0 ? (
        <p>Nada com esse nome.</p>
      ) : (
        <ul>
          {achados.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => aoEscolher({ type: tipo, id: i.id, name: i.name })}
              >
                <span className={`ms-cartao-icone ms-cor-${tipo}`}>
                  {tipo === 'roll' ? (
                    <b className="num">{i.total ?? '?'}</b>
                  ) : (
                    <Icone aria-hidden="true" size={19} strokeWidth={1.7} />
                  )}
                </span>
                <span className="ms-cartao-txt">
                  <b>{i.name}</b>
                  <small>{i.detalhe}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
