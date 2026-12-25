import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Bloco } from '../../dnd2024/criacao/componentes'
import type { Caracteristica } from '../dados'
import { idDaSugestao } from '../homebrew'
import { financas } from '../regras'
import { NOME_DA_CARACTERISTICA, NOME_DO_GRUPO } from '../textos'
import {
  baseDoId,
  GRUPOS_COM_ESPECIALIZACAO,
  MAXIMO_DA_PERICIA,
  tetoDaPericia,
  nomeDaPericia,
  normalizarId,
  OCUPACAO_LIVRE,
  ocupacaoDoEstado,
  periciasDaEpoca,
  periciasDaOcupacao,
  pontosDaOcupacao,
  somaDosPontos,
  valorFinal,
  type EstadoDaCriacao,
  type IdDePericia,
} from './estado'
import { CampoDaEspecializacao } from './PassoOcupacao'
import { avisosDaOcupacao, avisosDoInteresse, type PropsDoPasso } from './passos'
import { Escolha } from '@/components/comum/Escolha'

type Campo = 'pontosDaOcupacao' | 'pontosDeInteresse'

const ordenar = (ids: IdDePericia[]) =>
  [...new Set(ids)].sort((a, b) => nomeDaPericia(a).localeCompare(nomeDaPericia(b), 'pt-BR'))

/** A tabela de pontos: base, o que já veio da ocupação, os pontos deste passo e o total. */
function TabelaDePontos({
  ids,
  campo,
  estado: e,
  mudar,
  finais,
  epoca,
  maximoDaPericia,
}: PropsDoPasso & { ids: IdDePericia[]; campo: Campo; finais: Record<Caracteristica, number> }) {
  const interesse = campo === 'pontosDeInteresse'
  const o = ocupacaoDoEstado(e)
  const mudarPontos = (id: IdDePericia, texto: string) => {
    const n = Math.min(999, Math.max(0, Math.trunc(Number(texto) || 0)))
    const novos = { ...e[campo], [id]: n }
    if (!n) delete novos[id]
    mudar({ [campo]: novos } as Partial<EstadoDaCriacao>)
  }
  return (
    <table className="cr-atributos cr-pericias">
      <thead>
        <tr>
          <th>Perícia</th>
          <th>Base</th>
          {interesse && <th>Ocupação</th>}
          <th>Pontos</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {ids.map((id) => {
          const total = valorFinal(e, id, finais)
          const credito = id === 'creditRating'
          const foraDaFaixa =
            credito && o && !interesse && (total < o.credito.min || total > o.credito.max)
          return (
            <tr key={id}>
              <th scope="row">
                {nomeDaPericia(id)}
                {credito && o && (
                  <span className="fx-pq">
                    {' '}
                    ({o.credito.min}–{o.credito.max}, {financas(total, epoca).faixa.toLowerCase()})
                  </span>
                )}
              </th>
              <td>{baseDoId(id, finais, e.periciasDaCampanha)}</td>
              {interesse && <td>{e.pontosDaOcupacao[id] ? `+${e.pontosDaOcupacao[id]}` : '—'}</td>}
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  className="cr-sel cr-num"
                  min={0}
                  step={1}
                  value={e[campo][id] ?? ''}
                  placeholder="0"
                  aria-label={`Pontos em ${nomeDaPericia(id)}`}
                  aria-invalid={
                    total > tetoDaPericia(id, maximoDaPericia) || !!foraDaFaixa || undefined
                  }
                  onChange={(ev) => mudarPontos(id, ev.target.value)}
                />
              </td>
              <td className="cr-final">{total}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** Conta dos pontos restantes no topo do passo. */
function Restantes({ total, gastos }: { total: number; gastos: number }) {
  const restam = total - gastos
  return (
    <p className={restam === 0 ? 'cr-pontos' : 'cr-pontos erro'}>
      {restam >= 0 ? (
        <>
          Pontos restantes: <b>{restam}</b> de {total}
        </>
      ) : (
        <>
          Gastou <b>{-restam}</b> a mais (de {total}).
        </>
      )}
    </p>
  )
}

/** Acrescentar uma especialização (Ciência, Língua, Arte e Ofício…) à lista do passo. */
function AdicionarEspecializacao({ estado: e, mudar }: PropsDoPasso) {
  const [grupo, setGrupo] = useState<(typeof GRUPOS_COM_ESPECIALIZACAO)[number]>('science')
  const [nome, setNome] = useState('')
  const adicionar = () => {
    if (!nome.trim()) return
    const id = normalizarId(`${grupo}:${nome}`)
    if (!e.extras.includes(id)) mudar({ extras: [...e.extras, id] })
    setNome('')
  }
  return (
    <div className="cr-item-escolha">
      <Escolha
        rotulo="Grupo da perícia"
        valor={grupo}
        opcoes={GRUPOS_COM_ESPECIALIZACAO.map((g) => ({ valor: g, rotulo: NOME_DO_GRUPO[g] }))}
        aoMudar={(v) => setGrupo(v as typeof grupo)}
      />
      <CampoDaEspecializacao
        grupo={grupo}
        valor={nome}
        aoMudar={setNome}
        rotulo={`Especialização de ${NOME_DO_GRUPO[grupo]}`}
      />
      <button
        type="button"
        className="bj-link cr-rolar"
        disabled={!nome.trim()}
        onClick={adicionar}
      >
        <Plus aria-hidden="true" size={16} /> Adicionar
      </button>
    </div>
  )
}

/** Todas as perícias que dá para escolher (fora Mythos), com as especializações já em jogo. */
function todasAsPericias(p: PropsDoPasso, comCredito: boolean) {
  const e = p.estado
  return ordenar([
    ...periciasDaEpoca(p.epoca).filter((id) => comCredito || id !== 'creditRating'),
    ...periciasDaOcupacao(e).filter((id) => comCredito || id !== 'creditRating'),
    ...e.periciasDaCampanha.map(idDaSugestao),
    ...e.extras,
  ])
}

function Avisos({ mestre, avisos }: { mestre: boolean; avisos: string[] }) {
  if (!mestre || !avisos.length) return null
  return <p className="cr-nota fx-pq">{avisos.join(' ')} Como é um NPC, você pode seguir assim.</p>
}

/**
 * Passo 4: os pontos da ocupação nas perícias dela e no Nível de Crédito (dentro da faixa). Na
 * ocupação livre do mestre, em qualquer perícia.
 */
export function PassoPontosDaOcupacao(p: PropsDoPasso) {
  const { estado: e, finais } = p
  if (!finais) return <p className="fx-pq">Role as características primeiro.</p>
  const o = ocupacaoDoEstado(e)
  const livre = e.ocupacao === OCUPACAO_LIVRE
  const { total, usa } = pontosDaOcupacao(o, finais)
  const ids = livre ? todasAsPericias(p, true) : ordenar(periciasDaOcupacao(e))
  return (
    <Bloco titulo="Pontos da ocupação">
      <p className="fx-pq">
        {livre
          ? `EDU × 4 = ${total} pontos em qualquer perícia.`
          : `${total} pontos${usa ? ` (com ${NOME_DA_CARACTERISTICA[usa].sigla})` : ''} nas perícias de ${o?.nome} e no Nível de Crédito. Nenhuma perícia passa de ${p.maximoDaPericia}${p.maximoDaPericia < MAXIMO_DA_PERICIA ? ' (limite da mesa; o Nível de Crédito segue a faixa)' : ''}.`}
      </p>
      <Restantes total={total} gastos={somaDosPontos(e.pontosDaOcupacao)} />
      <Avisos mestre={p.mestre} avisos={avisosDaOcupacao(p)} />
      <TabelaDePontos {...p} finais={finais} ids={ids} campo="pontosDaOcupacao" />
      {livre && <AdicionarEspecializacao {...p} />}
    </Bloco>
  )
}

/** Passo 5: os pontos de interesse pessoal (INT × 2) em qualquer perícia, menos Mythos e Crédito. */
export function PassoInteresse(p: PropsDoPasso) {
  const { estado: e, finais } = p
  if (!finais) return <p className="fx-pq">Role as características primeiro.</p>
  const total = finais.int * 2
  return (
    <Bloco titulo="Interesse pessoal">
      <p className="fx-pq">
        INT × 2 = {total} pontos em qualquer perícia, inclusive as da ocupação. Mythos de Cthulhu e
        Nível de Crédito não recebem estes pontos.
      </p>
      <Restantes total={total} gastos={somaDosPontos(e.pontosDeInteresse)} />
      <Avisos mestre={p.mestre} avisos={avisosDoInteresse(p)} />
      <AdicionarEspecializacao {...p} />
      <TabelaDePontos
        {...p}
        finais={finais}
        ids={todasAsPericias(p, false)}
        campo="pontosDeInteresse"
      />
    </Bloco>
  )
}
