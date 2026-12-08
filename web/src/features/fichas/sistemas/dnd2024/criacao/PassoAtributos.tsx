import { Dices, Minus, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { useRegistroDoConteudo } from '@/lib/api/conteudo'
import { mensagemDoErro } from '@/lib/api/formulario'
import { rolarSemFicha } from '@/lib/api/rolagens'
import { Pilulas } from '../../../componentes/campos'
import { ATRIBUTOS, type Atributo } from '../dados'
import { comSinal } from '../motor'
import { NOME_DO_ATRIBUTO } from '../textos'
import { SISTEMA } from './catalogo'
import { Bloco } from './componentes'
import {
  ARRANJO_PADRAO,
  aumentosDoAntecedente,
  baseDosAtributos,
  CUSTO_DA_COMPRA,
  FORMULA_DOS_ATRIBUTOS,
  PONTOS_DA_COMPRA,
  pontosGastos,
  type EstadoDaCriacao,
  type MetodoDosAtributos,
  type ValorRolado,
} from './estado'
import type { PropsDoPasso } from './passos'

const REF_DA_SUGESTAO = {
  type: 'table',
  slug: 'arranjo-padrao-por-classe',
  origin: '2024',
} as const

const porAtributo = <T,>(f: (a: Atributo) => T) =>
  Object.fromEntries(ATRIBUTOS.map((a) => [a, f(a)])) as Record<Atributo, T>

/**
 * Passo 4: os atributos por arranjo padrão (com a sugestão da classe), compra de pontos (27) ou
 * rolagem 4d6 descartando o menor, rolada uma vez só pelo servidor e travada. Mostra o valor final
 * com os aumentos do antecedente.
 */
export function PassoAtributos(p: PropsDoPasso) {
  const { estado, mudar, regs, numeros, opcoes } = p
  const tabela = useRegistroDoConteudo(SISTEMA, REF_DA_SUGESTAO)
  const classe = regs.classe?.slug ?? null
  const sugestao = (
    tabela.data?.data as { rows?: Record<string, unknown>[] } | undefined
  )?.rows?.find((r) => r.class === classe)

  // O arranjo padrão começa na sugestão da classe (uma vez por classe; depois é do jogador).
  useEffect(() => {
    if (estado.metodo !== 'standard' || !sugestao || estado.sugestaoAplicada === classe) return
    mudar({
      base: porAtributo((a) => Number(sugestao[a]) || null),
      sugestaoAplicada: classe,
    })
  }, [estado.metodo, estado.sugestaoAplicada, sugestao, classe, mudar])

  const trocarMetodo = (metodo: MetodoDosAtributos) => {
    // Com o aviso na tela, o método "padrão" ainda não é o escolhido de verdade: grava.
    if (metodo === estado.metodo && !estado.rolagemDesligada) return
    if (metodo === 'pointBuy') mudar({ metodo, base: porAtributo(() => 8) })
    else if (metodo === 'standard')
      mudar({ metodo, sugestaoAplicada: null, base: porAtributo(() => null) })
    else mudar({ metodo })
  }

  const base = baseDosAtributos(estado)
  const aumentos = aumentosDoAntecedente(estado, regs.antecedente?.data.abilityOptions)
  const gastos = pontosGastos(base)

  return (
    <>
      <Bloco titulo="Como definir os atributos">
        <Pilulas
          rotulo="Método"
          valor={estado.metodo}
          aoMudar={trocarMetodo}
          opcoes={[
            { id: 'standard', rotulo: 'Arranjo padrão' },
            { id: 'pointBuy', rotulo: 'Compra de pontos' },
            ...(opcoes.allowRolledAbilities
              ? [{ id: 'rolled' as const, rotulo: 'Rolagem 4d6' }]
              : []),
          ]}
        />
        {estado.rolagemDesligada && (
          <AvisoDoFormulario tipo="erro">
            O mestre desligou a rolagem 4d6 desta campanha. Voltamos para o arranjo padrão.
          </AvisoDoFormulario>
        )}
        <p className="fx-pq">
          {estado.metodo === 'standard' &&
            'Distribua 15, 14, 13, 12, 10 e 8. Começa com a sugestão do livro para a classe; troque à vontade.'}
          {estado.metodo === 'pointBuy' &&
            `Você tem ${PONTOS_DA_COMPRA} pontos. Cada atributo vai de 8 a 15, antes dos aumentos do antecedente.`}
          {estado.metodo === 'rolled' &&
            'O servidor rola 4d6 seis vezes e descarta o menor dado de cada. Rola uma vez só: depois você distribui os 6 valores.'}
        </p>
        {estado.metodo === 'pointBuy' && (
          <p className={gastos > PONTOS_DA_COMPRA ? 'cr-pontos erro' : 'cr-pontos'}>
            Pontos restantes: <b>{PONTOS_DA_COMPRA - gastos}</b> de {PONTOS_DA_COMPRA}
          </p>
        )}
        {estado.metodo === 'rolled' && <Rolagem {...p} />}
      </Bloco>

      <Bloco titulo="Atributos">
        <table className="cr-atributos">
          <thead>
            <tr>
              <th>Atributo</th>
              <th>Base</th>
              <th>Antecedente</th>
              <th>Final</th>
              <th>Mod.</th>
            </tr>
          </thead>
          <tbody>
            {ATRIBUTOS.map((a) => {
              const final = numeros?.doCatalogo ? numeros.atributos[a] : null
              return (
                <tr key={a}>
                  <th scope="row">
                    {NOME_DO_ATRIBUTO[a].nome}{' '}
                    <span className="fx-pq">{NOME_DO_ATRIBUTO[a].sigla}</span>
                  </th>
                  <td>
                    <ControleDaBase a={a} estado={estado} mudar={mudar} />
                  </td>
                  <td>{aumentos[a] ? `+${aumentos[a]}` : '—'}</td>
                  <td className="cr-final">
                    {base[a] === null ? '—' : (final?.valor.valor ?? '…')}
                  </td>
                  <td>{base[a] === null || !final ? '—' : comSinal(final.mod)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Bloco>
    </>
  )
}

/** O valor base de um atributo pelo método (seletor com troca, ou − / + na compra). */
function ControleDaBase({
  a,
  estado,
  mudar,
}: {
  a: Atributo
  estado: EstadoDaCriacao
  mudar: PropsDoPasso['mudar']
}) {
  const rotulo = `Base de ${NOME_DO_ATRIBUTO[a].nome}`
  if (estado.metodo === 'pointBuy') {
    const v = estado.base[a] ?? 8
    const restantes = PONTOS_DA_COMPRA - pontosGastos(estado.base)
    const custoDoProximo = v < 15 ? CUSTO_DA_COMPRA[v + 1] - CUSTO_DA_COMPRA[v] : Infinity
    return (
      <div className="hp-step cr-compra" role="group" aria-label={rotulo}>
        <button
          type="button"
          aria-label={`Diminuir ${NOME_DO_ATRIBUTO[a].nome}`}
          disabled={v <= 8}
          onClick={() => mudar({ base: { ...estado.base, [a]: v - 1 } })}
        >
          <Minus aria-hidden="true" size={16} />
        </button>
        <span className="cr-compra-v">
          {v} <small>({CUSTO_DA_COMPRA[v]} pt)</small>
        </span>
        <button
          type="button"
          aria-label={`Aumentar ${NOME_DO_ATRIBUTO[a].nome}`}
          disabled={v >= 15 || custoDoProximo > restantes}
          onClick={() => mudar({ base: { ...estado.base, [a]: v + 1 } })}
        >
          <Plus aria-hidden="true" size={16} />
        </button>
      </div>
    )
  }

  if (estado.metodo === 'standard') {
    const atual = estado.base[a]
    return (
      <select
        className="cr-sel"
        aria-label={rotulo}
        value={atual ?? ''}
        onChange={(ev) => {
          const novo = ev.target.value === '' ? null : Number(ev.target.value)
          // Valor já usado em outro atributo: os dois trocam.
          const dono = ATRIBUTOS.find((x) => x !== a && estado.base[x] === novo && novo !== null)
          mudar({ base: { ...estado.base, [a]: novo, ...(dono ? { [dono]: atual } : {}) } })
        }}
      >
        <option value="">—</option>
        {ARRANJO_PADRAO.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
    )
  }

  if (!estado.rolados) return <span className="fx-pq">—</span>
  const atual = estado.distribuicao[a]
  return (
    <select
      className="cr-sel"
      aria-label={rotulo}
      value={atual ?? ''}
      onChange={(ev) => {
        const novo = ev.target.value === '' ? null : Number(ev.target.value)
        const dono = ATRIBUTOS.find(
          (x) => x !== a && estado.distribuicao[x] === novo && novo !== null,
        )
        mudar({
          distribuicao: { ...estado.distribuicao, [a]: novo, ...(dono ? { [dono]: atual } : {}) },
        })
      }}
    >
      <option value="">—</option>
      {estado.rolados.map((r, i) => (
        <option key={i} value={i}>
          {r.valor} ({ordinal(i)})
        </option>
      ))}
    </select>
  )
}

const ordinal = (i: number) => `${i + 1}º`

/** O botão de rolar (uma vez só) e os 6 resultados com os dados. */
function Rolagem({ estado, mudar, campanhaId }: PropsDoPasso) {
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const rolar = async () => {
    setRolando(true)
    setErro(null)
    try {
      const r = await rolarSemFicha(
        campanhaId,
        FORMULA_DOS_ATRIBUTOS,
        'Atributos da ficha nova (4d6, descarta o menor)',
      )
      const rolados: ValorRolado[] = r.results
        .filter((t) => t.dice?.length)
        .map((t) => ({
          valor: t.subtotal ?? 0,
          dados: (t.dice ?? []).map((d) => ({ valor: d.value, descartado: d.dropped })),
        }))
      if (rolados.length !== 6) throw new Error('A rolagem não voltou com os 6 valores.')
      mudar({ rolados, distribuicao: porAtributo(() => null) })
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setRolando(false)
    }
  }

  if (!estado.rolados)
    return (
      <>
        <button
          type="button"
          className="bj-link cr-rolar"
          disabled={rolando}
          onClick={() => void rolar()}
        >
          <Dices aria-hidden="true" size={16} strokeWidth={1.8} />{' '}
          {rolando ? 'Rolando…' : 'Rolar os atributos'}
        </button>
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      </>
    )

  return (
    <ol className="cr-rolados" aria-label="Valores rolados">
      {estado.rolados.map((r, i) => {
        const usado = ATRIBUTOS.find((a) => estado.distribuicao[a] === i)
        return (
          <li key={i} className={usado ? 'usado' : undefined}>
            <b>{r.valor}</b>
            <span className="fx-pq">
              {r.dados.map((d, j) => (
                <span key={j} className={d.descartado ? 'cr-descartado' : undefined}>
                  {d.valor}
                </span>
              ))}
            </span>
            <span className="fx-pq">{usado ? NOME_DO_ATRIBUTO[usado].sigla : ordinal(i)}</span>
          </li>
        )
      })}
    </ol>
  )
}
