import { useState } from 'react'
import { CampoDaDL } from '@/features/rolagens/CampoDaDL'
import { lerDL } from '@/features/rolagens/checkFu'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { tituloDoTeste } from '../../../rolagens/modo'
import type { TesteDaFicha } from '../../tipos'
import { ATRIBUTOS, type Atributo } from '../dados'
import { dadoAtual } from '../regras'
import {
  bonusDoFoco,
  bonusNoOposto,
  checkDoPar,
  CHECKS_FREQUENTES,
  nomeDoPar,
  type Par,
} from '../testes'
import { NOME_DO_ATRIBUTO } from '../textos'
import { useRegraDoFu } from '../atlas/useRegras'
import { REGRA_FU } from '../regrasDaMesa'
import { useFu } from '../useFu'

/**
 * Rolar um Check: dois cliques nos atributos (o mesmo duas vezes vale), a Difficulty Level se o
 * mestre disser, e ROLAR. Os Checks frequentes rolam direto, com a mesma DL.
 */
export function Checks() {
  const { dados } = useFu()
  const { podeRolar, rolar, modo, extras } = useRolarNaFicha()
  const [escolhidos, setEscolhidos] = useState<Atributo[]>([])
  const [dl, setDl] = useState('')
  const [oposto, setOposto] = useState(false)
  const sucessoCustoso = useRegraDoFu(REGRA_FU.costlySuccess)

  // O terceiro clique começa outro par.
  const escolher = (a: Atributo) => setEscolhidos((e) => (e.length >= 2 ? [a] : [...e, a]))
  const par = escolhidos.length === 2 ? (escolhidos as unknown as Par) : null
  // Sem DL e sem oposição, o teste é aberto (Focused soma nos de AST + AST).
  const aberto = !oposto && lerDL(dl) === undefined
  const guarda = oposto ? bonusNoOposto(dados) : 0
  const foco = par ? bonusDoFoco(dados, par, aberto) : 0
  const teste =
    par &&
    checkDoPar(
      dados,
      par,
      oposto
        ? `${nomeDoPar(par)} · teste oposto${guarda ? ' (Guarda +2)' : ''}`
        : `${nomeDoPar(par)}${foco ? ` (Foco +${foco})` : ''}`,
      guarda + foco,
    )

  const rolarCheck = async (t: TesteDaFicha) => {
    const r = await rolar({ ...t, dl: lerDL(dl) })
    if (r) setDl('')
  }

  return (
    <div className="fu-checks">
      {podeRolar && (
        <>
          <div className="fu-par" role="group" aria-label="Atributos do teste">
            {ATRIBUTOS.map((a) => {
              const vezes = escolhidos.filter((x) => x === a).length
              const { sigla, nome } = NOME_DO_ATRIBUTO[a]
              return (
                <button
                  key={a}
                  type="button"
                  className="fu-par-bt"
                  aria-pressed={vezes > 0}
                  aria-label={`${nome}, d${dadoAtual(dados, a)}${vezes === 2 ? ', duas vezes' : ''}`}
                  onClick={() => escolher(a)}
                >
                  <span className="lb">{sigla}</span>
                  <b className="num">
                    {vezes === 2 ? '2×' : ''}d{dadoAtual(dados, a)}
                  </b>
                </button>
              )
            })}
          </div>
          <CampoDaDL valor={dl} aoMudar={setDl} />
          <label className="fu-marcar">
            <input type="checkbox" checked={oposto} onChange={(e) => setOposto(e.target.checked)} />
            Teste oposto{dados.conflict.guard ? ' (Guarda: +2)' : ''}
          </label>
          <button
            type="button"
            className="fu-botao fu-rolar"
            disabled={!teste}
            title={teste ? tituloDoTeste(teste, modo, extras) : undefined}
            onClick={() => teste && void rolarCheck(teste)}
          >
            {par
              ? `Rolar ${nomeDoPar(par)}`
              : escolhidos.length
                ? `${NOME_DO_ATRIBUTO[escolhidos[0]].sigla} + escolha o segundo atributo`
                : 'Escolha dois atributos (pode repetir)'}
          </button>
        </>
      )}
      {sucessoCustoso && (
        <p className="fx-pq" role="note">
          <b>Sucesso Custoso (p. 45):</b> num fracasso, proponha um sucesso com um preço de verdade;
          o mestre ajusta e você aceita ou recusa. Não vale depois de falha crítica, e a rolagem
          alta e o resultado ficam como estão.
        </p>
      )}
      <span className="lb">Testes frequentes</span>
      <ul className="fu-freq">
        {CHECKS_FREQUENTES.map(({ nome, par: p }) => {
          const focoAqui = bonusDoFoco(dados, p, lerDL(dl) === undefined)
          const t = checkDoPar(
            dados,
            p,
            `${nome} · ${nomeDoPar(p)}${focoAqui ? ` (Foco +${focoAqui})` : ''}`,
            focoAqui,
          )
          const conteudo = (
            <>
              <span>{nome}</span>
              <b className="num">{nomeDoPar(p)}</b>
            </>
          )
          return (
            <li key={nome}>
              {podeRolar ? (
                <button
                  type="button"
                  className="rolavel fu-freq-bt"
                  aria-label={`Rolar ${t.label}`}
                  title={tituloDoTeste(t, modo, extras)}
                  onClick={() => void rolarCheck(t)}
                >
                  {conteudo}
                </button>
              ) : (
                <span className="fu-freq-bt">{conteudo}</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
