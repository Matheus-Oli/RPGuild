import { Fragment, type HTMLAttributes } from 'react'

export interface Trecho {
  texto: string
  cor?: string
  /** Começa numa linha nova. */
  quebra?: boolean
}

interface TextoEmTrechosProps extends HTMLAttributes<HTMLSpanElement> {
  /** Cada trecho é uma palavra (não quebra no meio). */
  trechos: Trecho[]
  classeDaLetra?: string
}

/**
 * Texto montado letra a letra, com cor por trecho (frase do hero e marca do rodapé).
 * Estático: a reação ao mouse da marca do rodapé é só CSS (`.marca`).
 * O texto aparece com fade, nada de letra por letra.
 */
export function TextoEmTrechos({ trechos, classeDaLetra = '', ...props }: TextoEmTrechosProps) {
  let indice = 0

  return (
    <span {...props}>
      {trechos.map((trecho, t) => (
        <Fragment key={t}>
          {trecho.quebra && <br />}
          <span
            className="inline-block whitespace-nowrap"
            style={{ margin: trechos.length > 1 ? '0 0.14em' : undefined }}
          >
            {Array.from(trecho.texto).map((letra) => {
              const i = indice++
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`inline-block ${classeDaLetra}`}
                  style={{ color: trecho.cor }}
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
