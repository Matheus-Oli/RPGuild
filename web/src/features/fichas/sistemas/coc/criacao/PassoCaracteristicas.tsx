import { Dices } from 'lucide-react'
import { useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { mensagemDoErro } from '@/lib/api/formulario'
import { rolarSemFicha } from '@/lib/api/rolagens'
import { Bloco } from '../../dnd2024/criacao/componentes'
import { CARACTERISTICAS, type Caracteristica } from '../dados'
import { metade, movimento, quinto } from '../regras'
import { NOME_DA_CARACTERISTICA } from '../textos'
import {
  COMPRA_MAXIMA,
  COMPRA_MINIMA,
  comTroca,
  eduComMelhorias,
  faixaDaIdade,
  FAIXAS_DE_IDADE,
  FORMULA_DAS_CARACTERISTICAS,
  formulaDaIdade,
  IDADE_MAXIMA,
  IDADE_MINIMA,
  ORDEM_DA_ROLAGEM,
  podeTrocar,
  PONTOS_PARA_COMPRAR,
  reducaoDevida,
  roladosDaForma,
  somaDasReducoes,
  valoresParaDistribuir,
  valorRolado,
  type ChaveRolada,
  type EstadoDaCriacao,
  type FaixaDeIdade,
  type RolagensDaIdade,
  type Rolados,
} from './estado'
import type { PropsDoPasso } from './passos'
import { Escolha } from '@/components/comum/Escolha'

const nomeDa = (c: ChaveRolada) =>
  c === 'luck' ? { sigla: 'SORTE', nome: 'Sorte' } : NOME_DA_CARACTERISTICA[c]

/** Um botão que rola uma vez no servidor, com o erro embaixo. */
export function BotaoDeRolar({ rotulo, rolar }: { rotulo: string; rolar: () => Promise<void> }) {
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const clicar = async () => {
    setRolando(true)
    setErro(null)
    try {
      await rolar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setRolando(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="bj-link cr-rolar"
        disabled={rolando}
        onClick={() => void clicar()}
      >
        <Dices aria-hidden="true" size={16} strokeWidth={1.8} /> {rolando ? 'Rolando…' : rotulo}
      </button>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </>
  )
}

/**
 * Passo 1: as oito características e a Sorte, rolados pelo servidor uma vez só (3d6 × 5, e
 * (2d6 + 6) × 5 para TAM, INT e EDU), na ordem da ficha do livro.
 */
export function PassoCaracteristicas(p: PropsDoPasso) {
  if (p.forma !== 'roll') return <OutraForma {...p} forma={p.forma} />
  return <Rolar {...p} />
}

/**
 * A tabela das características roladas. Clicar num valor e depois em outro dos mesmos dados troca os
 * dois de lugar; clicar de novo no mesmo desiste.
 */
function TabelaDosGerados({
  rolados,
  aoTrocar,
}: {
  rolados: Rolados
  aoTrocar: (a: ChaveRolada, b: ChaveRolada) => void
}) {
  const [marcada, setMarcada] = useState<ChaveRolada | null>(null)
  const clicar = (c: ChaveRolada) => {
    if (marcada && marcada !== c) aoTrocar(marcada, c)
    setMarcada(marcada ? null : c)
  }
  return (
    <table className="cr-atributos">
      <thead>
        <tr>
          <th>Característica</th>
          <th className="cr-dados">Dados</th>
          <th>Valor</th>
          <th>Metade</th>
          <th>Quinto</th>
        </tr>
      </thead>
      <tbody>
        {ORDEM_DA_ROLAGEM.map((c) => {
          const v = rolados.valores[c]
          const dados = rolados.dados[c]
          return (
            <tr key={c}>
              <th scope="row">
                {nomeDa(c).nome} <span className="fx-pq">{nomeDa(c).sigla}</span>
              </th>
              <td className="fx-pq cr-dados">
                {dados.length
                  ? `(${dados.join(' + ')}${dados.length === 2 ? ' + 6' : ''}) × 5`
                  : '—'}
              </td>
              <td className="cr-final">
                {c === 'luck' ? (
                  v
                ) : (
                  <span className="esc-compacta">
                    <button
                      type="button"
                      className="esc-botao"
                      aria-pressed={marcada === c}
                      aria-label={
                        marcada && marcada !== c
                          ? `Trocar ${nomeDa(marcada).nome} (${rolados.valores[marcada]}) com ${nomeDa(c).nome} (${v})`
                          : `${nomeDa(c).nome}: ${v}, escolher para trocar`
                      }
                      disabled={!!marcada && marcada !== c && !podeTrocar(marcada, c)}
                      onClick={() => clicar(c)}
                    >
                      {v}
                    </button>
                  </span>
                )}
              </td>
              <td>{metade(v)}</td>
              <td>{quinto(v)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const TEXTO_DA_FORMA: Record<'arrange' | 'quick' | 'pointBuy', string> = {
  arrange:
    'Regra da mesa (rolar e distribuir): o servidor rola cinco 3D6 × 5 e três (2D6 + 6) × 5, uma vez só, e você escolhe onde vai cada valor. A Sorte (3D6 × 5) sai na mesma rolagem. O livro recomenda INT e TAM de pelo menos 40.',
  quick:
    'Regra da mesa (valores prontos): distribua 40, 50, 50, 50, 60, 60, 70 e 80 entre as oito. A Sorte (3D6 × 5) é rolada pelo servidor. O livro recomenda INT e TAM de pelo menos 40.',
  pointBuy: `Regra da mesa (comprar pontos): divida ${PONTOS_PARA_COMPRAR} pontos entre as oito, de ${COMPRA_MINIMA} a ${COMPRA_MAXIMA} cada. A Sorte (3D6 × 5) é rolada pelo servidor. O livro recomenda INT e TAM de pelo menos 40.`,
}

/** As outras formas de gerar (p. 47–48), escolhidas pelo mestre nas Regras da mesa. */
function OutraForma({
  estado: e,
  mudar,
  campanhaId,
  forma,
}: PropsDoPasso & { forma: 'arrange' | 'quick' | 'pointBuy' }) {
  const pool = forma === 'pointBuy' ? null : valoresParaDistribuir(e, forma)
  const atualizar = (m: Partial<EstadoDaCriacao>) => {
    const novo = { ...e, ...m }
    mudar({ ...m, rolados: roladosDaForma(novo, forma) })
  }

  const rolarTudo = async () => {
    const r = await rolarSemFicha(
      campanhaId,
      FORMULA_DAS_CARACTERISTICAS,
      'Características da ficha nova, para distribuir (cinco 3d6 × 5, três (2d6 + 6) × 5 e a Sorte)',
    )
    const termos = r.results.filter((t) => t.dice?.length)
    if (termos.length !== ORDEM_DA_ROLAGEM.length)
      throw new Error('A rolagem não voltou com todos os valores.')
    const gerados = ORDEM_DA_ROLAGEM.map((c, i) => {
      const dados = (termos[i].dice ?? []).map((d) => d.value)
      return {
        valor: valorRolado(
          c,
          dados.reduce((t, v) => t + v, 0),
        ),
        dados,
      }
    })
    atualizar({ geradosParaDistribuir: gerados.slice(0, -1), sorteGerada: gerados.at(-1)! })
  }
  const rolarSorte = async () => {
    const r = await rolarSemFicha(campanhaId, '3d6', 'Sorte da ficha nova (3d6 × 5)')
    const dados = (r.results.find((t) => t.dice?.length)?.dice ?? []).map((d) => d.value)
    atualizar({
      sorteGerada: {
        valor: valorRolado(
          'luck',
          dados.reduce((t, v) => t + v, 0),
        ),
        dados,
      },
    })
  }

  const soma = CARACTERISTICAS.reduce((t, c) => t + (e.compra[c] ?? 0), 0)
  const usados = new Set(Object.values(e.escolha))

  return (
    <Bloco titulo="Características">
      <p className="fx-pq">{TEXTO_DA_FORMA[forma]}</p>
      {forma === 'arrange' && !e.geradosParaDistribuir ? (
        <BotaoDeRolar rotulo="Rolar os valores" rolar={rolarTudo} />
      ) : (
        <>
          {forma === 'pointBuy' && (
            <p
              className={soma === PONTOS_PARA_COMPRAR ? 'fx-pq' : 'fx-pq text-vinho'}
              role="status"
            >
              {soma} de {PONTOS_PARA_COMPRAR} pontos
              {soma !== PONTOS_PARA_COMPRAR &&
                ` (${soma < PONTOS_PARA_COMPRAR ? `faltam ${PONTOS_PARA_COMPRAR - soma}` : `sobram ${soma - PONTOS_PARA_COMPRAR}`})`}
            </p>
          )}
          <table className="cr-atributos">
            <thead>
              <tr>
                <th>Característica</th>
                <th>Valor</th>
                <th>Metade</th>
                <th>Quinto</th>
              </tr>
            </thead>
            <tbody>
              {CARACTERISTICAS.map((c) => {
                const v =
                  forma === 'pointBuy'
                    ? e.compra[c]
                    : e.escolha[c] != null
                      ? pool?.[e.escolha[c]]?.valor
                      : undefined
                return (
                  <tr key={c}>
                    <th scope="row">
                      {NOME_DA_CARACTERISTICA[c].nome}{' '}
                      <span className="fx-pq">{NOME_DA_CARACTERISTICA[c].sigla}</span>
                    </th>
                    <td>
                      {forma === 'pointBuy' ? (
                        <input
                          type="number"
                          inputMode="numeric"
                          className="cr-sel cr-num"
                          min={COMPRA_MINIMA}
                          max={COMPRA_MAXIMA}
                          step={5}
                          value={e.compra[c] ?? ''}
                          aria-label={NOME_DA_CARACTERISTICA[c].nome}
                          aria-invalid={
                            (v != null && (v < COMPRA_MINIMA || v > COMPRA_MAXIMA)) || undefined
                          }
                          onChange={(ev) => {
                            const n = Math.trunc(Number(ev.target.value))
                            const compra = { ...e.compra }
                            if (ev.target.value === '' || Number.isNaN(n)) delete compra[c]
                            else compra[c] = Math.max(0, Math.min(99, n))
                            atualizar({ compra })
                          }}
                        />
                      ) : (
                        <Escolha
                          rotulo={NOME_DA_CARACTERISTICA[c].nome}
                          compacta
                          desmarcavel
                          valor={e.escolha[c] != null ? String(e.escolha[c]) : ''}
                          opcoes={(pool ?? []).map((g, i) => ({
                            valor: String(i),
                            rotulo: String(g.valor),
                            desligada: usados.has(i) && e.escolha[c] !== i,
                          }))}
                          aoMudar={(v) => {
                            const escolha = { ...e.escolha }
                            if (v === '') delete escolha[c]
                            else escolha[c] = Number(v)
                            atualizar({ escolha })
                          }}
                        />
                      )}
                    </td>
                    <td>{v != null ? metade(v) : '—'}</td>
                    <td>{v != null ? quinto(v) : '—'}</td>
                  </tr>
                )
              })}
              <tr>
                <th scope="row">
                  Sorte <span className="fx-pq">SORTE</span>
                </th>
                <td className="cr-final">
                  {e.sorteGerada ? (
                    e.sorteGerada.valor
                  ) : (
                    <BotaoDeRolar rotulo="Rolar a Sorte" rolar={rolarSorte} />
                  )}
                </td>
                <td>{e.sorteGerada ? metade(e.sorteGerada.valor) : '—'}</td>
                <td>{e.sorteGerada ? quinto(e.sorteGerada.valor) : '—'}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </Bloco>
  )
}

function Rolar({ estado, mudar, campanhaId }: PropsDoPasso) {
  const rolar = async () => {
    const r = await rolarSemFicha(
      campanhaId,
      FORMULA_DAS_CARACTERISTICAS,
      'Características da ficha nova (3d6 × 5; TAM, INT e EDU: (2d6 + 6) × 5; Sorte: 3d6 × 5)',
    )
    const termos = r.results.filter((t) => t.dice?.length)
    if (termos.length !== ORDEM_DA_ROLAGEM.length)
      throw new Error('A rolagem não voltou com todas as características.')
    const rolados: Rolados = { valores: {} as Rolados['valores'], dados: {} as Rolados['dados'] }
    ORDEM_DA_ROLAGEM.forEach((c, i) => {
      const dados = (termos[i].dice ?? []).map((d) => d.value)
      rolados.dados[c] = dados
      rolados.valores[c] = valorRolado(
        c,
        dados.reduce((t, v) => t + v, 0),
      )
    })
    mudar({ rolados })
  }

  return (
    <Bloco titulo="Características">
      <p className="fx-pq">
        O servidor rola tudo de uma vez, e uma vez só: 3d6 × 5 para FOR, CON, DES, APA e POD; (2d6 +
        6) × 5 para TAM, INT e EDU; e 3d6 × 5 para a Sorte. A idade, no próximo passo, ainda ajusta
        alguns valores.
      </p>
      {!estado.rolados ? (
        <BotaoDeRolar rotulo="Rolar as características" rolar={rolar} />
      ) : (
        <>
          <p className="fx-pq">
            Para trocar dois valores de lugar, clique em um e depois no outro. FOR, CON, DES, APA e
            POD trocam entre si; TAM, INT e EDU também. A Sorte fica como saiu.
          </p>
          <TabelaDosGerados
            rolados={estado.rolados}
            aoTrocar={(a, b) =>
              // Os pontos que a idade tira dependem dos valores: trocar pede para escolher de novo.
              mudar({ rolados: comTroca(estado.rolados!, a, b), reducoes: {} })
            }
          />
        </>
      )}
    </Bloco>
  )
}

/** O que a faixa faz, com palavras nossas. */
function textoDaFaixa(f: FaixaDeIdade) {
  const partes: string[] = []
  if (f.reducao.total)
    partes.push(
      `tira ${f.reducao.total} pontos, à sua escolha, de ${f.reducao.entre.map((c) => NOME_DA_CARACTERISTICA[c].sigla).join(', ')}`,
    )
  if (f.edu) partes.push(`EDU ${f.edu}`)
  if (f.app) partes.push(`APA ${f.app}`)
  if (f.sorteDupla) partes.push('rola a Sorte de novo e fica com a maior')
  if (f.melhorias)
    partes.push(
      f.melhorias === 1 ? '1 teste de melhoria de EDU' : `${f.melhorias} testes de melhoria de EDU`,
    )
  return partes.join('; ')
}

/**
 * Passo 2: a idade (15 a 90) e os ajustes da tabela do livro. As rolagens da faixa (Sorte de novo,
 * melhorias de EDU) saem do servidor uma vez; depois disso a idade só muda dentro da faixa. Os pontos
 * físicos a tirar são escolha do jogador.
 */
export function PassoIdade(p: PropsDoPasso) {
  const { estado: e, mudar, campanhaId, ficha, finais } = p
  const f = faixaDaIdade(e.idade)
  const aplicada = f && e.rolagensDaIdade?.faixa === f.id ? e.rolagensDaIdade : null
  const travada = e.rolagensDaIdade ? faixaDaIdade(e.idade) : null
  const min = travada?.min ?? IDADE_MINIMA
  const max = travada?.max ?? IDADE_MAXIMA

  const mudarIdade = (texto: string) => {
    const n = texto === '' ? null : Math.trunc(Number(texto))
    if (n !== null && Number.isNaN(n)) return
    // Com a faixa já rolada, a idade só anda dentro dela.
    if (travada && (n === null || n < travada.min || n > travada.max)) {
      mudar({ idade: n === null ? e.idade : Math.min(travada.max, Math.max(travada.min, n)) })
      return
    }
    const nova = faixaDaIdade(n)
    mudar({ idade: n, ...(nova?.id !== f?.id ? { reducoes: {} } : {}) })
  }

  const aplicar = async (faixa: FaixaDeIdade) => {
    const formula = formulaDaIdade(faixa)
    const rolagens: RolagensDaIdade = { faixa: faixa.id, sorte: null, melhorias: [] }
    if (formula) {
      const r = await rolarSemFicha(
        campanhaId,
        formula,
        faixa.sorteDupla
          ? 'Idade da ficha nova: Sorte de novo (3d6 × 5)'
          : 'Idade da ficha nova: melhorias de EDU (1d100 e 1d10 cada)',
      )
      const termos = r.results.filter((t) => t.dice?.length)
      if (faixa.sorteDupla) {
        const soma = (termos[0]?.dice ?? []).reduce((t, d) => t + d.value, 0)
        rolagens.sorte = soma * 5
      } else {
        for (let i = 0; i + 1 < termos.length; i += 2)
          rolagens.melhorias.push({
            d100: termos[i].dice?.[0]?.value ?? 0,
            d10: termos[i + 1].dice?.[0]?.value ?? 0,
          })
        if (rolagens.melhorias.length !== faixa.melhorias)
          throw new Error('A rolagem não voltou com todas as melhorias.')
      }
    }
    mudar({ rolagensDaIdade: rolagens })
  }

  const r = e.rolados
  return (
    <>
      <Bloco titulo="Idade">
        <label className="ed-campo">
          <span className="lb">Idade (anos)</span>
          <input
            data-autofoco
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={e.idade ?? ''}
            onChange={(ev) => mudarIdade(ev.target.value)}
          />
        </label>
        {travada && (
          <p className="fx-pq">
            Os dados desta faixa já foram rolados: a idade pode mudar entre {travada.min} e{' '}
            {travada.max} anos.
          </p>
        )}
        <ul className="cr-itens fx-pq">
          {FAIXAS_DE_IDADE.map((x) => (
            <li key={x.id} className={x.id === f?.id ? 'cr-faixa-atual' : undefined}>
              <b>
                {x.min} a {x.max} anos
              </b>
              : {textoDaFaixa(x)}.
            </li>
          ))}
        </ul>
        {f && !aplicada && (
          <BotaoDeRolar
            rotulo={formulaDaIdade(f) ? 'Aplicar a idade e rolar' : 'Aplicar a idade'}
            rolar={() => aplicar(f)}
          />
        )}
      </Bloco>

      {f && aplicada && r && finais && (
        <>
          {f.reducao.total > 0 && <Reducoes {...p} faixa={f} />}
          <Bloco titulo="Depois da idade">
            {aplicada.sorte !== null && (
              <p>
                Sorte rolada de novo: <b>{aplicada.sorte}</b> (antes {r.valores.luck}). Fica a
                maior: <b>{Math.max(aplicada.sorte, r.valores.luck)}</b>.
              </p>
            )}
            {aplicada.melhorias.length > 0 && (
              <ul className="cr-itens">
                {eduComMelhorias(r.valores.edu, f, aplicada).passos.map((m, i) => (
                  <li key={i}>
                    Melhoria {i + 1}: 1d100 = <b>{m.d100}</b> contra EDU {m.antes}:{' '}
                    {m.melhorou ? (
                      <>
                        melhorou, +{m.d10} (1d10){m.antes + m.d10 > 99 ? ', até o teto de 99' : ''}.
                      </>
                    ) : (
                      'não melhorou.'
                    )}
                  </li>
                ))}
              </ul>
            )}
            <table className="cr-atributos">
              <thead>
                <tr>
                  <th>Característica</th>
                  <th>Rolada</th>
                  <th>Final</th>
                </tr>
              </thead>
              <tbody>
                {CARACTERISTICAS.map((c) => (
                  <tr key={c}>
                    <th scope="row">
                      {NOME_DA_CARACTERISTICA[c].nome}{' '}
                      <span className="fx-pq">{NOME_DA_CARACTERISTICA[c].sigla}</span>
                    </th>
                    <td>{r.valores[c]}</td>
                    <td className="cr-final">{finais[c]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="fx-pq">
              Movimento: <b>{movimento(ficha).valor}</b>
              {movimento(ficha).pelaIdade > 0 &&
                ` (${movimento(ficha).base} menos ${movimento(ficha).pelaIdade} pela idade)`}
              .
            </p>
          </Bloco>
        </>
      )}
    </>
  )
}

/** Os pontos que a idade tira, escolhidos pelo jogador entre as características da faixa. */
function Reducoes({ estado: e, mudar, faixa }: PropsDoPasso & { faixa: FaixaDeIdade }) {
  const devida = reducaoDevida(e, faixa)
  const restam = devida - somaDasReducoes(e)
  const mudarUma = (c: Caracteristica, texto: string) => {
    const teto = e.rolados?.valores[c] ?? 0
    const n = Math.min(teto, Math.max(0, Math.trunc(Number(texto) || 0)))
    mudar({ reducoes: { ...e.reducoes, [c]: n } })
  }
  return (
    <Bloco titulo="Pontos que a idade tira">
      <p className={restam === 0 ? 'cr-pontos' : 'cr-pontos erro'}>
        {restam >= 0 ? (
          <>
            Faltam tirar: <b>{restam}</b> de {devida}
          </>
        ) : (
          <>Tirou {-restam} a mais.</>
        )}
      </p>
      <div className="cr-numeros">
        {faixa.reducao.entre.map((c) => (
          <label key={c} className="cr-numero">
            <span className="lb">{NOME_DA_CARACTERISTICA[c].sigla}</span>
            <input
              type="number"
              inputMode="numeric"
              className="cr-sel cr-num"
              min={0}
              max={e.rolados?.valores[c] ?? 0}
              step={1}
              value={e.reducoes[c] ?? 0}
              aria-label={`Pontos tirados de ${NOME_DA_CARACTERISTICA[c].nome}`}
              onChange={(ev) => mudarUma(c, ev.target.value)}
            />
          </label>
        ))}
      </div>
    </Bloco>
  )
}
