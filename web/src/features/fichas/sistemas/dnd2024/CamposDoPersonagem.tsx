import type { PropsDoEditarPersonagem } from '../tipos'
import type { DadosDnd2024 } from './dados'
import { SUGESTOES } from './textos'

const DICA_DO_NIVEL = (nivel: number, antes: number) => {
  const d = nivel - antes
  if (d === 0) return 'Nível atual. Use − ou + para corrigir.'
  if (d > 0) return `Vai subir ${d} ${d === 1 ? 'nível' : 'níveis'}.`
  return `Vai descer ${-d} ${d === -1 ? 'nível' : 'níveis'}.`
}

/** Espécie, classe, antecedente e nível do "Editar personagem" (o nome fica com a página). */
export function CamposDoPersonagem({
  dados,
  aoMudar,
  original,
  criando = false,
}: PropsDoEditarPersonagem<DadosDnd2024>) {
  const id = dados.identity
  const campo = (
    chave: 'species' | 'className' | 'background',
    rotulo: string,
    lista: string[],
  ) => (
    <label className="ed-campo">
      <span className="lb">{rotulo}</span>
      <input
        list={`dnd-${chave}`}
        value={id[chave]}
        autoComplete="off"
        onChange={(e) => aoMudar({ identity: { [chave]: e.target.value } })}
      />
      <datalist id={`dnd-${chave}`}>
        {lista.map((x) => (
          <option key={x} value={x} />
        ))}
      </datalist>
    </label>
  )
  return (
    <>
      <div className="ed-grade">
        {campo('species', 'Espécie', SUGESTOES.especies)}
        {campo('className', 'Classe', SUGESTOES.classes)}
        {campo('background', 'Antecedente', SUGESTOES.antecedentes)}
      </div>
      <div className="ed-nivel">
        <div>
          <span className="lb">Nível</span>
          <small>
            {criando
              ? 'O nível com que o personagem começa.'
              : DICA_DO_NIVEL(id.level, original.identity.level)}
          </small>
        </div>
        <div className="hp-step">
          <button
            type="button"
            aria-label="Descer um nível"
            disabled={id.level <= 1}
            onClick={() => aoMudar({ identity: { level: id.level - 1 } })}
          >
            −
          </button>
          <span className="ed-nv num" aria-live="polite">
            {id.level}
          </span>
          <button
            type="button"
            aria-label="Subir um nível"
            disabled={id.level >= 20}
            onClick={() => aoMudar({ identity: { level: id.level + 1 } })}
          >
            +
          </button>
        </div>
      </div>
    </>
  )
}
