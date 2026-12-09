import { Plus, Trash2 } from 'lucide-react'
import { SeletorDeRetrato } from '../../../SeletorDeRetrato'
import { Bloco } from '../../dnd2024/criacao/componentes'
import { financas, valorDaPericia } from '../regras'
import { CAMPO_DOS_ANTECEDENTES } from '../textos'
import { ANTECEDENTES_DA_CRIACAO } from './estado'
import type { PropsDoPasso } from './passos'

/** Uma ideia curta (nossa) para cada campo dos antecedentes. */
const DICA_DO_CAMPO: Record<(typeof ANTECEDENTES_DA_CRIACAO)[number], string> = {
  description: 'Como os outros o veem: roupa, jeito, primeira impressão.',
  ideology: 'Em que ele acredita, e com que força.',
  people: 'Alguém que importa, com nome e o porquê.',
  locations: 'Um lugar que tem significado para ele.',
  possessions: 'Um objeto de que ele não se separa.',
  traits: 'Um hábito ou jeito de ser marcante.',
}

/**
 * Passo 6: os seis primeiros campos dos antecedentes (os outros quatro se preenchem em jogo) e a
 * conexão-chave.
 */
export function PassoAntecedentes({ estado: e, mudar }: PropsDoPasso) {
  const preenchidos = ANTECEDENTES_DA_CRIACAO.filter((k) => e.antecedentes[k].trim())
  return (
    <>
      <Bloco titulo="Antecedentes">
        <p className="fx-pq">
          Seja específico: dê nomes e diga o que o investigador sente. Nada é obrigatório, e tudo
          pode mudar na ficha depois.
        </p>
        {ANTECEDENTES_DA_CRIACAO.map((k) => (
          <label key={k} className="ed-campo">
            <span className="lb">{CAMPO_DOS_ANTECEDENTES[k]}</span>
            <textarea
              rows={2}
              value={e.antecedentes[k]}
              placeholder={DICA_DO_CAMPO[k]}
              onChange={(ev) =>
                mudar({
                  antecedentes: { ...e.antecedentes, [k]: ev.target.value },
                  ...(!ev.target.value.trim() && e.conexaoChave === k
                    ? { conexaoChave: null }
                    : {}),
                })
              }
            />
          </label>
        ))}
      </Bloco>
      <Bloco titulo="Conexão-chave">
        <p className="fx-pq">
          O antecedente mais importante para o investigador: ele ajuda a recuperar Sanidade na fase
          de desenvolvimento.
        </p>
        <select
          className="cr-sel"
          aria-label="Conexão-chave"
          value={e.conexaoChave ?? ''}
          disabled={!preenchidos.length}
          onChange={(ev) =>
            mudar({ conexaoChave: (ev.target.value || null) as typeof e.conexaoChave })
          }
        >
          <option value="">{preenchidos.length ? 'Nenhuma' : 'Preencha um campo acima'}</option>
          {preenchidos.map((k) => (
            <option key={k} value={k}>
              {CAMPO_DOS_ANTECEDENTES[k]}
            </option>
          ))}
        </select>
      </Bloco>
    </>
  )
}

/** Passo 7: dinheiro e patrimônio pelo Nível de Crédito e pela época, e os pertences. */
export function PassoEquipamento({ estado: e, mudar, ficha, epoca }: PropsDoPasso) {
  const nc = valorDaPericia(ficha, 'creditRating')
  const f = financas(nc, epoca)
  const mudarPertence = (id: string, campo: 'name' | 'notes', valor: string) =>
    mudar({ pertences: e.pertences.map((p) => (p.id === id ? { ...p, [campo]: valor } : p)) })
  return (
    <>
      <Bloco titulo="Dinheiro">
        <p className="fx-pq">
          Pelo Nível de Crédito {nc} ({f.faixa.toLowerCase()}),{' '}
          {epoca === 'modern' ? 'na era moderna' : 'nos anos 1920'}. Vai assim para a ficha, e dá
          para mudar lá.
        </p>
        <dl className="cr-fatos">
          <div>
            <dt>Dinheiro em mãos</dt>
            <dd>{f.dinheiro}</dd>
          </div>
          <div>
            <dt>Patrimônio</dt>
            <dd>{f.patrimonio}</dd>
          </div>
          <div>
            <dt>Nível de gastos</dt>
            <dd>{f.gastos}</dd>
          </div>
        </dl>
      </Bloco>
      <Bloco
        titulo="Equipamento e pertences"
        extra={
          <button
            type="button"
            className="bj-link cr-sugestao"
            onClick={() =>
              mudar({
                pertences: [...e.pertences, { id: `pertence-${Date.now()}`, name: '', notes: '' }],
              })
            }
          >
            <Plus aria-hidden="true" size={16} /> Adicionar
          </button>
        }
      >
        <p className="fx-pq">
          O que o investigador leva consigo, dentro do que o dinheiro dele permite.
        </p>
        {e.pertences.length === 0 && <p className="fx-pq">Nenhum item ainda.</p>}
        {e.pertences.map((p, i) => (
          <div key={p.id} className="cr-item-escolha cr-pertence">
            <input
              className="cr-sel"
              value={p.name}
              maxLength={80}
              placeholder="Item"
              aria-label={`Nome do item ${i + 1}`}
              onChange={(ev) => mudarPertence(p.id, 'name', ev.target.value)}
            />
            <input
              className="cr-sel"
              value={p.notes}
              maxLength={200}
              placeholder="Notas (opcional)"
              aria-label={`Notas do item ${i + 1}`}
              onChange={(ev) => mudarPertence(p.id, 'notes', ev.target.value)}
            />
            <button
              type="button"
              className="bj-link"
              aria-label={`Remover o item ${i + 1}`}
              onClick={() => mudar({ pertences: e.pertences.filter((x) => x.id !== p.id) })}
            >
              <Trash2 aria-hidden="true" size={16} />
            </button>
          </div>
        ))}
      </Bloco>
    </>
  )
}

const CAMPOS_DA_IDENTIDADE = [
  { id: 'genero', rotulo: 'Gênero', exemplo: '' },
  { id: 'residencia', rotulo: 'Residência', exemplo: 'Ex.: Arkham, Massachusetts' },
  { id: 'nascimento', rotulo: 'Local de nascimento', exemplo: 'Ex.: Boston' },
] as const

/** Passo 8: nome (obrigatório), retrato e os dados pessoais. */
export function PassoDetalhes({ estado: e, mudar }: PropsDoPasso) {
  return (
    <Bloco titulo="Quem é o investigador">
      <SeletorDeRetrato
        retrato={e.retrato}
        aoMudar={(retrato) => mudar({ retrato })}
        nome={e.nome}
      />
      <label className="ed-campo">
        <span className="lb">Nome</span>
        <input
          data-autofoco
          value={e.nome}
          maxLength={80}
          autoComplete="off"
          placeholder="Ex.: Harvey Walters"
          onChange={(ev) => mudar({ nome: ev.target.value })}
        />
      </label>
      {CAMPOS_DA_IDENTIDADE.map((c) => (
        <label key={c.id} className="ed-campo">
          <span className="lb">{c.rotulo} (opcional)</span>
          <input
            value={e[c.id]}
            maxLength={80}
            placeholder={c.exemplo}
            onChange={(ev) => mudar({ [c.id]: ev.target.value })}
          />
        </label>
      ))}
    </Bloco>
  )
}
