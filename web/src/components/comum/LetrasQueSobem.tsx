import { Fragment, useState, type HTMLAttributes } from 'react'

export interface Trecho {
  texto: string
  cor?: string
  /** Começa numa linha nova. */
  quebra?: boolean
}

interface LetrasQueSobemProps extends HTMLAttributes<HTMLSpanElement> {
  /** Cada trecho é uma palavra (não quebra no meio). */
  trechos: Trecho[]
  classeDaLetra?: string
}

/**
 * Texto em que as letras perto do cursor sobem um pouco (interação do protótipo).
 * Só a interação: o texto aparece com fade, nada de letra por letra.
 */
export function LetrasQueSobem({
  trechos,
  classeDaLetra = '',
  onMouseLeave,
  ...props
}: LetrasQueSobemProps) {
  const [sob, setSob] = useState<number | null>(null)
  let indice = 0

  return (
    <span
      {...props}
      onMouseLeave={(e) => {
        setSob(null)
        onMouseLeave?.(e)
      }}
    >
      {trechos.map((trecho, t) => (
        <Fragment key={t}>
          {trecho.quebra && <br />}
          <span
            className="inline-block whitespace-nowrap"
            style={{ margin: trechos.length > 1 ? '0 0.14em' : undefined }}
          >
            {Array.from(trecho.texto).map((letra) => {
              const i = indice++
              const lift = sob == null ? 0 : -0.2 * Math.exp(-((i - sob) ** 2) / 2)
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`inline-block ${classeDaLetra}`}
                  onMouseEnter={() => setSob(i)}
                  style={{
                    color: trecho.cor,
                    translate: `0 ${lift.toFixed(3)}em`,
                    transition:
                      'translate .45s cubic-bezier(.34,1.56,.64,1), -webkit-text-stroke-color .3s ease',
                  }}
                >
                  {letra}
                </span>
              )
            })}
          </span>
        </Fragment>
      ))}
    </span>
  )
}
