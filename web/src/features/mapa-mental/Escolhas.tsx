import { cn } from '@/lib/utils'
import { CORES } from './cores'
import { FORMAS, type ChaveDaForma } from './formas'
import { TAMANHOS } from './geometria'
import { DesenhoDaForma } from './itens'

/** `undefined`: os itens escolhidos têm cores diferentes. */
export function EscolherCor({
  valor,
  aoMudar,
}: {
  valor: string | null | undefined
  aoMudar: (cor: string | null) => void
}) {
  return (
    <div role="group" aria-label="Cor" className="mm-cores">
      {[{ chave: null, nome: 'Sem cor' }, ...CORES].map((c) => (
        <button
          key={c.nome}
          type="button"
          className={cn('mm-cor', !c.chave && 'sem')}
          style={c.chave ? { background: `var(--mm-${c.chave})` } : undefined}
          title={c.nome}
          aria-label={c.nome}
          aria-pressed={valor === c.chave}
          onClick={() => aoMudar(c.chave)}
        />
      ))}
    </div>
  )
}

export function EscolherForma({
  valor,
  aoMudar,
}: {
  valor: string | null | undefined
  aoMudar: (forma: ChaveDaForma) => void
}) {
  return (
    <div role="group" aria-label="Forma" className="mm-escolhas">
      {FORMAS.map((f) => (
        <button
          key={f.chave}
          type="button"
          className="mm-botao mm-amostra"
          title={f.nome}
          aria-label={f.nome}
          aria-pressed={valor === f.chave}
          onClick={() => aoMudar(f.chave)}
        >
          <span>
            <DesenhoDaForma forma={f} />
          </span>
        </button>
      ))}
    </div>
  )
}

export function EscolherTamanho({
  de,
  valor,
  aoMudar,
}: {
  de: 'Letra' | 'Traço'
  valor: number | null | undefined
  aoMudar: (tamanho: number) => void
}) {
  return (
    <div role="group" aria-label={de} className="mm-escolhas">
      {TAMANHOS.map((nome, i) => (
        <button
          key={nome}
          type="button"
          className="mm-botao"
          title={`${de}: ${nome.toLowerCase()}`}
          aria-label={`${de}: ${nome.toLowerCase()}`}
          aria-pressed={valor === i}
          onClick={() => aoMudar(i)}
        >
          {de === 'Letra' ? (
            <span style={{ fontSize: 14 + i * 4, lineHeight: 1 }}>A</span>
          ) : (
            <span className="mm-pingo" style={{ width: 5 + i * 4, height: 5 + i * 4 }} />
          )}
        </button>
      ))}
    </div>
  )
}
