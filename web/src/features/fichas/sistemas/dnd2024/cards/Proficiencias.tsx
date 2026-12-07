import { X } from 'lucide-react'
import { useState } from 'react'
import { BotaoAdicionar, Pilulas } from '../../../componentes/campos'
import { useEdicao } from '../../../componentes/edicao'
import { TIPOS_DE_PROFICIENCIA, type Proficiencia } from '../dados'

type TipoDoCard = (typeof TIPOS_DE_PROFICIENCIA)[number]
import { GRUPO_DE_PROFICIENCIA } from '../textos'
import { useDnd, useNumeros } from '../useDnd'

const OPCOES = TIPOS_DE_PROFICIENCIA.map((t) => ({ id: t, rotulo: GRUPO_DE_PROFICIENCIA[t].um }))

export function Proficiencias() {
  const { dados, mudarDados } = useDnd()
  const n = useNumeros()
  const editavel = useEdicao()
  const [nova, setNova] = useState<{ type: TipoDoCard; name: string } | null>(null)

  // Salvaguardas, perícias e especializações também ficam em `extraProficiencies`, mas são
  // marcadas nos cards delas.
  const adicionar = () => {
    if (!nova?.name.trim()) return
    const p: Proficiencia = { type: nova.type, name: nova.name.trim() }
    mudarDados((d) => ({ extraProficiencies: [...d.extraProficiencies, p] }))
    setNova({ type: nova.type, name: '' })
  }

  return (
    <>
      {TIPOS_DE_PROFICIENCIA.map((tipo) => {
        const doGrupo = dados.extraProficiencies
          .map((p, i) => ({ ...p, i }))
          .filter((p) => p.type === tipo)
        // As do catálogo (classe, antecedente, espécie, talentos) vêm antes e não se removem.
        const doCatalogo = tipo === 'other' ? [] : n.proficiencias[tipo]
        if (tipo === 'other' && !doGrupo.length) return null
        return (
          <div key={tipo} className="fx-def">
            <span className="lb">{GRUPO_DE_PROFICIENCIA[tipo].nome}</span>
            <div className="pfc-chips">
              {doCatalogo.map((p) => (
                <span key={p.nome} className="pfc-chip" title={`De: ${p.origem}`}>
                  {p.nome}
                </span>
              ))}
              {doGrupo.map((p) => (
                <span key={p.i} className="pfc-chip">
                  {p.name}
                  {editavel && (
                    <button
                      type="button"
                      aria-label={`Remover ${p.name}`}
                      onClick={() =>
                        mudarDados((d) => ({
                          extraProficiencies: d.extraProficiencies.filter((_, j) => j !== p.i),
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
      <p className="cr-nota">Vêm da classe, da espécie, do antecedente e das características.</p>
      {nova ? (
        <div className="ca-form">
          <Pilulas
            rotulo="Tipo"
            opcoes={OPCOES}
            valor={nova.type}
            aoMudar={(type) => setNova({ ...nova, type })}
          />
          <input
            className="ed-in"
            placeholder="Ex.: Kit de herbalismo, Silvestre"
            aria-label="Nome"
            autoFocus
            value={nova.name}
            onChange={(e) => setNova({ ...nova, name: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && adicionar()}
          />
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
        <BotaoAdicionar onClick={() => setNova({ type: 'language', name: '' })}>
          Proficiência ou idioma
        </BotaoAdicionar>
      )}
    </>
  )
}
