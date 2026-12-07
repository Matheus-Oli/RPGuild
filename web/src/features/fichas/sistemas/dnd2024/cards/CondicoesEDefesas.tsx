import { X } from 'lucide-react'
import { useState } from 'react'
import { BotaoAdicionar, Pilulas } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { CONDICOES, TIPOS_DE_DEFESA, type Defesa } from '../dados'
import { DICAS } from '../dicas'
import { CONDICAO, GRUPO_DE_DEFESA, TIPOS_DE_DANO } from '../textos'
import { useDnd, useNumeros } from '../useDnd'

const TEXTO_DA_EXAUSTAO = (n: number) =>
  n === 0
    ? 'Cada nível dá −2 nos testes de d20 e −1,5 m de deslocamento. O descanso longo tira 1 nível.'
    : n >= 6
      ? 'Nível 6: o personagem morre.'
      : `−${2 * n} nos testes de d20 e −${String(1.5 * n).replace('.', ',')} m de deslocamento.`

const OPCOES_DE_DEFESA = TIPOS_DE_DEFESA.map((t) => ({ id: t, rotulo: GRUPO_DE_DEFESA[t].um }))

export function CondicoesEDefesas() {
  const { dados, mudarDados } = useDnd()
  const n = useNumeros()
  const editavel = useEdicao()
  const [nova, setNova] = useState<Defesa | null>(null)
  const ativas = dados.conditions
  const ex = dados.exhaustion

  const alternar = (c: (typeof CONDICOES)[number]) =>
    mudarDados((d) => ({
      conditions: d.conditions.includes(c)
        ? d.conditions.filter((x) => x !== c)
        : [...d.conditions, c],
    }))

  const adicionar = () => {
    if (!nova?.text.trim()) return
    const defesa = { type: nova.type, text: nova.text.trim() }
    mudarDados((d) => ({ manual: { defenses: [...d.manual.defenses, defesa] } }))
    setNova(null)
  }

  return (
    <>
      <div className="cd-sec">
        <div className="mg-cab">
          <span className="lb">Condições</span>
          <span className={ativas.length ? 'cd-cont erro' : 'cd-cont'}>
            {ativas.length
              ? `${ativas.length} ${ativas.length === 1 ? 'ativa' : 'ativas'}`
              : 'Nenhuma ativa'}
          </span>
        </div>
        <div className="cd-grade">
          {CONDICOES.map((c) => (
            <button
              key={c}
              type="button"
              className="cd-c"
              aria-pressed={ativas.includes(c)}
              title={CONDICAO[c].desc}
              disabled={!editavel}
              onClick={() => alternar(c)}
            >
              <span className="cd-dot" />
              {CONDICAO[c].nome}
            </button>
          ))}
        </div>
        <div className="cd-ex">
          <div className="mg-cab">
            <span className="lb">
              Exaustão
              <DicaInfo texto={DICAS.exaustao} />
            </span>
            <span className={ex ? 'cd-cont erro' : 'cd-cont'}>Nível {ex}</span>
          </div>
          <div className="cd-ex-n" role="group" aria-label="Nível de exaustão">
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className="cd-n"
                aria-pressed={ex === n}
                aria-label={n === 0 ? 'Sem exaustão' : `Exaustão ${n}`}
                disabled={!editavel}
                onClick={() => mudarDados({ exhaustion: n })}
              >
                {n === 0 ? '—' : n}
              </button>
            ))}
          </div>
          <p className="fx-pq">{TEXTO_DA_EXAUSTAO(ex)}</p>
        </div>
        {ativas.length > 0 && (
          <div className="cd-efe">
            <span className="lb">O que cada uma faz</span>
            {ativas.map((c) => (
              <p key={c}>
                <b>{CONDICAO[c].nome}.</b> {CONDICAO[c].desc}
              </p>
            ))}
          </div>
        )}
      </div>
      <div className="cd-sec">
        <span className="lb cd-tit">Defesas</span>
        {TIPOS_DE_DEFESA.map((tipo) => {
          const doGrupo = dados.manual.defenses
            .map((d, i) => ({ ...d, i }))
            .filter((d) => d.type === tipo)
          // As do catálogo (espécie, itens, características) vêm antes e não se removem; as
          // manuais somam a elas.
          const doCatalogo = n.defesas.filter((d) => d.type === tipo)
          return (
            <div key={tipo} className="fx-def">
              <span className="lb">{GRUPO_DE_DEFESA[tipo].nome}</span>
              <div className="pfc-chips">
                {doCatalogo.map((d) => (
                  <span key={d.texto} className="pfc-chip" title={`De: ${d.origem}`}>
                    {d.texto}
                  </span>
                ))}
                {doGrupo.map((d) => (
                  <span key={d.i} className="pfc-chip">
                    {d.text}
                    {editavel && (
                      <button
                        type="button"
                        aria-label={`Remover ${d.text}`}
                        onClick={() =>
                          mudarDados((atual) => ({
                            manual: { defenses: atual.manual.defenses.filter((_, j) => j !== d.i) },
                          }))
                        }
                      >
                        <X aria-hidden="true" size={12} strokeWidth={2} />
                      </button>
                    )}
                  </span>
                ))}
                {!doGrupo.length && !doCatalogo.length && <span className="fx-pq">Nenhuma</span>}
              </div>
            </div>
          )
        })}
        {nova ? (
          <div className="ca-form">
            <Pilulas
              rotulo="Tipo de defesa"
              opcoes={OPCOES_DE_DEFESA}
              valor={nova.type}
              aoMudar={(type) => setNova({ ...nova, type })}
            />
            <input
              className="ed-in"
              list="dnd-defesas"
              placeholder={
                nova.type === 'advantage'
                  ? 'Ex.: Vantagem para evitar Enfeitiçado'
                  : 'Ex.: Fogo, Veneno, Amedrontado'
              }
              aria-label="Defesa"
              autoFocus
              value={nova.text}
              onChange={(e) => setNova({ ...nova, text: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && adicionar()}
            />
            <datalist id="dnd-defesas">
              {[...TIPOS_DE_DANO, ...CONDICOES.map((c) => CONDICAO[c].nome)].map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <div className="ca-form-pe">
              <button type="button" className="bj-link" onClick={() => setNova(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="bj-link"
                disabled={!nova.text.trim()}
                onClick={adicionar}
              >
                <b>Adicionar</b>
              </button>
            </div>
          </div>
        ) : (
          <BotaoAdicionar onClick={() => setNova({ type: 'resistance', text: '' })}>
            Defesa personalizada
          </BotaoAdicionar>
        )}
      </div>
    </>
  )
}
