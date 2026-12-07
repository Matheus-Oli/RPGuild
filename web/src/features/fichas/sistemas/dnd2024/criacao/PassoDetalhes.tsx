import { SeletorDeRetrato } from '../../../SeletorDeRetrato'
import { Bloco } from './componentes'
import type { EstadoDaCriacao } from './estado'
import type { PropsDoPasso } from './passos'

const CAMPOS_DA_PERSONALIDADE: { id: keyof EstadoDaCriacao['personalidade']; rotulo: string }[] = [
  { id: 'appearance', rotulo: 'Aparência' },
  { id: 'personality', rotulo: 'Personalidade' },
  { id: 'allies', rotulo: 'Aliados' },
  { id: 'enemies', rotulo: 'Inimigos' },
  { id: 'history', rotulo: 'História' },
]

/** Passo 7: nome (obrigatório), retrato, tendência (opcional) e a personalidade. */
export function PassoDetalhes({ estado, mudar, listas, numeros }: PropsDoPasso) {
  return (
    <>
      <Bloco titulo="Quem é o personagem">
        <SeletorDeRetrato
          retrato={estado.retrato}
          aoMudar={(retrato) => mudar({ retrato })}
          nome={estado.nome}
        />
        <label className="ed-campo">
          <span className="lb">Nome</span>
          <input
            data-autofoco
            value={estado.nome}
            maxLength={80}
            autoComplete="off"
            placeholder="Ex.: Rowan"
            onChange={(e) => mudar({ nome: e.target.value })}
          />
        </label>
        <label className="ed-campo">
          <span className="lb">Tendência (opcional)</span>
          <select
            className="cr-sel"
            value={estado.tendencia}
            onChange={(e) => mudar({ tendencia: e.target.value })}
          >
            <option value="">Sem tendência</option>
            {(listas.tendencias ?? []).map((t) => (
              <option key={t.slug} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        {numeros?.doCatalogo && (
          <p className="fx-pq">
            Pontos de vida no nível 1: <b>{numeros.pvMaximo.valor}</b> (máximo do dado de vida +
            mod. de Constituição). Bônus de proficiência +{numeros.proficiencia.valor}.
          </p>
        )}
      </Bloco>
      <Bloco titulo="Personalidade (opcional)">
        {CAMPOS_DA_PERSONALIDADE.map((c) => (
          <label key={c.id} className="ed-campo">
            <span className="lb">{c.rotulo}</span>
            <textarea
              rows={2}
              value={estado.personalidade[c.id]}
              onChange={(e) =>
                mudar({ personalidade: { ...estado.personalidade, [c.id]: e.target.value } })
              }
            />
          </label>
        ))}
      </Bloco>
    </>
  )
}
