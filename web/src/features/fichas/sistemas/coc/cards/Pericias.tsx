import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BotaoAdicionar, CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { useEdicao, novoId } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import { PERICIAS, type OutraPericia, type Pericia } from '../dados'
import { DA_CAMPANHA } from '../../../homebrew'
import { sugestaoDaCriacao, useHomebrewDaFicha } from '../homebrew'
import {
  baseDaPericia,
  definicaoDaPericia,
  periciaNaEpoca,
  trio,
  valorDaOutraPericia,
  valorDaPericia,
  mudarMythos,
} from '../regras'
import { testeDeOutraPericia, testeDePericia } from '../testes'
import {
  NOME_DA_PERICIA,
  NOME_DO_GRUPO,
  SUGESTOES_DE_PERICIA,
  nomeDaOutraPericia,
  type SugestaoDePericia,
} from '../textos'
import { useCoc, useEpoca } from '../useCoc'
import { AvisoDaFase } from './Desenvolvimento'
import { Marca, MetadeEQuinto } from './Trio'

/** As perícias da ficha padrão, em ordem alfabética do nome em português. */
const EM_ORDEM = [...PERICIAS].sort((a, b) =>
  NOME_DA_PERICIA[a.key].localeCompare(NOME_DA_PERICIA[b.key], 'pt-BR'),
)

export function Pericias() {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  const epoca = useEpoca()
  const [busca, setBusca] = useState('')
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  const visiveis = EM_ORDEM.filter(
    (p) =>
      periciaNaEpoca(dados, p.key, epoca) &&
      (!termo || NOME_DA_PERICIA[p.key].toLocaleLowerCase('pt-BR').includes(termo)),
  )

  const mudar = (p: Pericia, remendo: { value?: number; improve?: boolean }) =>
    // O Mythos baixa a Sanidade máxima na hora.
    p === 'cthulhuMythos' && remendo.value != null
      ? mudarDados((d) => mudarMythos(d, remendo.value!))
      : mudarDados({
          skills: { [p]: { ...(dados.skills[p] ?? { value: null, improve: false }), ...remendo } },
        })

  return (
    <>
      <AvisoDaFase />
      <input
        className="coc-busca"
        type="search"
        placeholder="Buscar perícia"
        aria-label="Buscar perícia"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      {visiveis.map(({ key: p }) => {
        const t = trio(valorDaPericia(dados, p))
        const base = baseDaPericia(dados, definicaoDaPericia(p).base)
        // Mythos e Nível de Crédito não melhoram na fase de desenvolvimento.
        const melhora = p !== 'cthulhuMythos' && p !== 'creditRating'
        return (
          <div key={p} className="fx-row coc-pericia">
            {melhora ? (
              <Marca
                ligada={!!dados.skills[p]?.improve}
                aoMudar={(improve) => mudar(p, { improve })}
                rotulo={`Marcar ${NOME_DA_PERICIA[p]} para melhorar`}
                editavel={editavel}
              />
            ) : (
              <span className="coc-marca-vazia" />
            )}
            <span className="fx-nome" title={`Base ${base}%`}>
              {NOME_DA_PERICIA[p]}
              <span className="coc-base num"> ({base}%)</span>
            </span>
            <CampoNumerico
              className="coc-valor num"
              rotulo={`Valor de ${NOME_DA_PERICIA[p]}`}
              valor={t.valor}
              min={0}
              max={999}
              aoMudar={(value) => mudar(p, { value })}
            />
            <MetadeEQuinto t={t} />
            <BotaoDeRolar teste={testeDePericia(dados, p)} />
          </div>
        )
      })}
      {!visiveis.length && <p className="fx-pq">Nenhuma perícia com esse nome.</p>}
    </>
  )
}

/** O "Adicionar perícia": as do mestre, as especializações e as incomuns do livro, ou uma livre. */
function AdicionarPericia({ aoEscolher }: { aoEscolher: (s: SugestaoDePericia) => void }) {
  const [aberto, setAberto] = useState(false)
  const daCampanha = useHomebrewDaFicha('skill')
  const grupos = useMemo(() => {
    const porGrupo = new Map<string, SugestaoDePericia[]>()
    for (const s of SUGESTOES_DE_PERICIA) {
      const g = porGrupo.get(s.grupo) ?? []
      g.push(s)
      porGrupo.set(s.grupo, g)
    }
    return [...porGrupo.entries()]
  }, [])
  if (!useEdicao()) return null
  if (!aberto)
    return <BotaoAdicionar onClick={() => setAberto(true)}>Adicionar perícia</BotaoAdicionar>
  const escolher = (s: SugestaoDePericia) => {
    aoEscolher(s)
    setAberto(false)
  }
  return (
    <div className="coc-sugestoes" role="group" aria-label="Escolha a perícia">
      {daCampanha.length > 0 && (
        <div className="coc-sugestoes-grupo">
          <span className="lb">{DA_CAMPANHA}</span>
          <div className="bj-chips">
            {daCampanha.map((c) => {
              const s = sugestaoDaCriacao(c)
              return (
                <button key={c.id} type="button" className="bj-chip" onClick={() => escolher(s)}>
                  {nomeDaOutraPericia(s.grupo, s.nome)}{' '}
                  <span className="coc-base num">({s.base}%)</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      {grupos.map(([grupo, sugestoes]) => (
        <div key={grupo} className="coc-sugestoes-grupo">
          <span className="lb">{NOME_DO_GRUPO[grupo as SugestaoDePericia['grupo']]}</span>
          <div className="bj-chips">
            {sugestoes.map((s) => (
              <button
                key={`${s.grupo}-${s.nome}`}
                type="button"
                className="bj-chip"
                onClick={() => escolher(s)}
              >
                {s.nome || 'Outra'} <span className="coc-base num">({s.base}%)</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="coc-sugestoes-fim">
        <button
          type="button"
          className="bj-chip"
          onClick={() => escolher({ grupo: 'custom', nome: '', base: 1 })}
        >
          <Plus aria-hidden="true" size={14} /> Perícia livre
        </button>
        <button type="button" className="bj-chip" onClick={() => setAberto(false)}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

export function OutrasPericias() {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  const mudarLista = (mudar: (l: OutraPericia[]) => OutraPericia[]) =>
    mudarDados((d) => ({ otherSkills: mudar(d.otherSkills) }))
  return (
    <>
      <ListaEditavel
        itens={dados.otherSkills}
        aoMudar={mudarLista}
        nome={(o) => nomeDaOutraPericia(o.group, o.name)}
        vazio={
          <p className="fx-pq">
            Nenhuma. Adicione especializações (Ciência, Arte e Ofício, Língua...) e perícias
            incomuns.
          </p>
        }
      >
        {(o, { mudar, remover }) => {
          const t = trio(valorDaOutraPericia(o))
          const nome = nomeDaOutraPericia(o.group, o.name)
          const comGrupo = o.group !== 'custom' && o.group !== 'uncommon'
          return (
            <div className="fx-row coc-pericia">
              <Marca
                ligada={o.improve}
                aoMudar={(improve) => mudar({ improve })}
                rotulo={`Marcar ${nome} para melhorar`}
                editavel={editavel}
              />
              <span className="fx-nome coc-outra-nome">
                {comGrupo && <span className="coc-grupo">{NOME_DO_GRUPO[o.group]}</span>}
                <CampoDeTexto
                  caber
                  rotulo={
                    comGrupo ? `Especialização de ${NOME_DO_GRUPO[o.group]}` : 'Nome da perícia'
                  }
                  placeholder={comGrupo ? 'Especialização' : 'Nome'}
                  valor={o.name}
                  maxLength={40}
                  aoMudar={(name) => mudar({ name })}
                />
              </span>
              <CampoNumerico
                className="coc-valor num"
                rotulo={`Valor de ${nome}`}
                valor={t.valor}
                min={0}
                max={999}
                aoMudar={(value) => mudar({ value })}
              />
              <MetadeEQuinto t={t} />
              <BotaoDeRolar teste={testeDeOutraPericia(dados, o.id)} />
              <BotaoRemover nome={nome} onClick={remover} />
            </div>
          )
        }}
      </ListaEditavel>
      <AdicionarPericia
        aoEscolher={(s) =>
          mudarLista((l) => [
            ...l,
            {
              id: novoId(),
              group: s.grupo,
              name: s.nome,
              base: s.base,
              value: null,
              improve: false,
            },
          ])
        }
      />
    </>
  )
}
