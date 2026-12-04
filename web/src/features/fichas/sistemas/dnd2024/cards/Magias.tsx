import { useState } from 'react'
import { BotaoAdicionar, CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { Contador } from '../../../componentes/Contador'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import { ataqueDeMagia, cdDeMagia, comSinal } from '../calculos'
import { ATRIBUTOS, NIVEIS_DE_MAGIA, type Atributo, type Magia } from '../dados'
import { DICAS } from '../dicas'
import { testeDeMagia } from '../testes'
import { NOME_DO_ATRIBUTO, nomeDoNivelDeMagia } from '../textos'
import { useDnd } from '../useDnd'

export function Magias() {
  const { dados, mudarDados } = useDnd()
  const editavel = useEdicao()
  const [nova, setNova] = useState<{ name: string; level: number } | null>(null)
  const sc = dados.spellcasting
  const magias = [...sc.spells].sort((a, b) => a.level - b.level)
  const preparadas = sc.spells.filter((m) => m.level > 0 && m.prepared).length

  const mudarLista = (f: (l: Magia[]) => Magia[]) =>
    mudarDados((d) => ({ spellcasting: { spells: f(d.spellcasting.spells) } }))

  const adicionar = () => {
    if (!nova?.name.trim()) return
    const magia: Magia = {
      id: novoId(),
      name: nova.name.trim(),
      level: nova.level,
      prepared: true,
      concentration: false,
      damage: '',
      notes: '',
    }
    mudarLista((l) => [...l, magia])
    setNova({ name: '', level: nova.level })
  }

  return (
    <>
      <div className="fx-tiles fx-tiles3 num">
        <div className="ft">
          <span className="lb">
            CD
            <DicaInfo texto={DICAS.cdDeMagia} />
          </span>
          <span className="fx-val">{cdDeMagia(dados)}</span>
        </div>
        <div className="ft">
          <span className="lb">
            Ataque
            <DicaInfo texto={DICAS.ataqueDeMagia} />
          </span>
          <span className="fx-val">{comSinal(ataqueDeMagia(dados))}</span>
        </div>
        <div className="ft">
          <span className="lb">Atributo</span>
          {editavel ? (
            <select
              className="ed fx-val fx-sel"
              aria-label="Atributo de conjuração"
              value={sc.ability}
              onChange={(e) =>
                mudarDados({ spellcasting: { ability: e.target.value as Atributo } })
              }
            >
              {ATRIBUTOS.map((a) => (
                <option key={a} value={a}>
                  {NOME_DO_ATRIBUTO[a].sigla}
                </option>
              ))}
            </select>
          ) : (
            <span className="fx-val">{NOME_DO_ATRIBUTO[sc.ability].sigla}</span>
          )}
        </div>
      </div>
      <div className="mg-cab">
        <span className="lb">
          Espaços por nível de magia
          <DicaInfo texto={DICAS.nivelDeMagia} />
        </span>
      </div>
      {NIVEIS_DE_MAGIA.map((n) => {
        const slot = sc.slots[n]
        if (!editavel && slot.max === 0) return null
        return (
          <div key={n} className="fx-esp">
            <span className="lb">Nível {n}</span>
            {editavel && (
              <span className="mg-max">
                <CampoNumerico
                  className="num"
                  rotulo={`Espaços de nível ${n}`}
                  valor={slot.max}
                  min={0}
                  max={9}
                  aoMudar={(max) =>
                    mudarDados({
                      spellcasting: { slots: { [n]: { max, used: Math.min(slot.used, max) } } },
                    })
                  }
                />
              </span>
            )}
            <Contador
              total={slot.max}
              usados={slot.used}
              rotulo={(i, u) => `Espaço ${i + 1} de nível ${n}${u ? ', usado' : ''}`}
              aoMudar={(used) => mudarDados({ spellcasting: { slots: { [n]: { used } } } })}
            />
          </div>
        )
      })}
      <div className="mg-cab">
        <span className="lb">Magias</span>
        <span className="cd-cont">
          {preparadas} {preparadas === 1 ? 'preparada' : 'preparadas'}
        </span>
      </div>
      <ListaEditavel
        itens={magias}
        aoMudar={mudarLista}
        nome={(m) => m.name}
        vazio={<p className="fx-pq">Nenhuma magia ainda.</p>}
      >
        {(m, { mudar, remover }) => (
          <div className="fx-mag mg-l">
            <button
              type="button"
              className="fx-dot mg-prep"
              data-nivel={m.prepared || m.level === 0 ? 2 : 0}
              disabled={!editavel || m.level === 0}
              title={
                m.level === 0
                  ? 'Truques estão sempre prontos'
                  : m.prepared
                    ? 'Preparada'
                    : 'Não preparada'
              }
              aria-label={m.prepared ? `Desmarcar ${m.name} como preparada` : `Preparar ${m.name}`}
              onClick={() => mudar({ prepared: !m.prepared })}
            />
            <span className="fx-circ num" title={nomeDoNivelDeMagia(m.level)}>
              {m.level === 0 ? 'T' : m.level}
            </span>
            <div className="mg-n">
              <CampoDeTexto
                className="mg-nome"
                rotulo="Nome da magia"
                valor={m.name}
                aoMudar={(name) => mudar({ name })}
              />
              <CampoDeTexto
                className="fx-pq"
                rotulo={`Observações de ${m.name}`}
                placeholder="Observações (alcance, duração...)"
                valor={m.notes}
                aoMudar={(notes) => mudar({ notes })}
              />
              {(editavel || m.damage) && (
                <span className="fx-com-dado mg-dano">
                  <span className="fx-pq">Dano/cura</span>
                  <CampoDeTexto
                    className="fx-dano num"
                    rotulo={`Dano ou cura de ${m.name}`}
                    placeholder="8d6"
                    valor={m.damage}
                    aoMudar={(damage) => mudar({ damage })}
                  />
                  <BotaoDeRolar teste={testeDeMagia(m)} tour="ficha-dadinho" />
                </span>
              )}
            </div>
            <button
              type="button"
              className="mg-conc"
              aria-pressed={m.concentration}
              title={DICAS.concentracao}
              aria-label={
                m.concentration
                  ? `Tirar a concentração de ${m.name}`
                  : `Marcar concentração em ${m.name}`
              }
              disabled={!editavel}
              onClick={() => mudar({ concentration: !m.concentration })}
            >
              C
            </button>
            <BotaoRemover nome={m.name} onClick={remover} />
          </div>
        )}
      </ListaEditavel>
      {nova ? (
        <div className="ca-form">
          <input
            className="ed-in"
            placeholder="Nome da magia"
            aria-label="Nome da magia"
            autoFocus
            value={nova.name}
            onChange={(e) => setNova({ ...nova, name: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && adicionar()}
          />
          <div className="bj-chips" role="group" aria-label="Nível de magia">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                className="bj-chip"
                aria-pressed={nova.level === n}
                onClick={() => setNova({ ...nova, level: n })}
              >
                {n === 0 ? 'Truque' : n}
              </button>
            ))}
          </div>
          <div className="ca-form-pe">
            <button type="button" className="bj-link" onClick={() => setNova(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="bj-link"
              disabled={!nova.name.trim()}
              onClick={adicionar}
            >
              <b>Adicionar</b>
            </button>
          </div>
        </div>
      ) : (
        <BotaoAdicionar onClick={() => setNova({ name: '', level: 1 })}>
          Adicionar magia
        </BotaoAdicionar>
      )}
    </>
  )
}
