import { useId, useState } from 'react'

const numero = (n: number) => n.toLocaleString('pt-BR')

/**
 * Colunas de uma medida só. Passar o mouse, tocar ou andar com as setas mostra o valor embaixo; o
 * topo da escala é o maior valor.
 */
export function GraficoDeColunas({
  titulo,
  colunas,
}: {
  titulo: string
  colunas: { rotulo: string; valor: number }[]
}) {
  const id = useId()
  const [ativa, setAtiva] = useState<number | null>(null)
  const maior = Math.max(...colunas.map((c) => c.valor), 1)
  const total = colunas.reduce((t, c) => t + c.valor, 0)
  const lida = ativa === null ? undefined : colunas[ativa]

  return (
    <section className="ad-grafico" aria-labelledby={id}>
      <h3 id={id}>{titulo}</h3>
      <span className="ad-leitura" aria-live="polite">
        {lida ? (
          <>
            <strong>{numero(lida.valor)}</strong> · {lida.rotulo}
          </>
        ) : (
          <>
            <strong>{numero(total)}</strong> no período
          </>
        )}
      </span>
      <div
        className="ad-colunas"
        role="group"
        aria-label={`${titulo}. Use as setas para ler cada coluna.`}
        tabIndex={0}
        onPointerLeave={() => setAtiva(null)}
        onBlur={() => setAtiva(null)}
        onKeyDown={(e) => {
          const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
          if (!passo || !colunas.length) return
          e.preventDefault()
          setAtiva((a) =>
            a === null ? colunas.length - 1 : Math.min(colunas.length - 1, Math.max(0, a + passo)),
          )
        }}
      >
        <span className="ad-topo" aria-hidden="true">
          <span>{numero(maior)}</span>
        </span>
        {colunas.map((c, i) => (
          <span
            key={c.rotulo}
            className="ad-coluna"
            data-ativa={i === ativa || undefined}
            onPointerEnter={() => setAtiva(i)}
            onPointerDown={() => setAtiva(i)}
          >
            {c.valor > 0 && <i style={{ height: `${(c.valor / maior) * 100}%` }} />}
          </span>
        ))}
      </div>
      <div className="ad-eixo" aria-hidden="true">
        <span>{colunas[0]?.rotulo}</span>
        {colunas.length > 1 && <span>{colunas.at(-1)?.rotulo}</span>}
      </div>
    </section>
  )
}
