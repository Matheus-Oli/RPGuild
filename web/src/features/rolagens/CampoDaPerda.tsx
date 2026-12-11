import { useId } from 'react'
import { perdaDeSanidadeValida, TAMANHO_MAXIMO_DA_PERDA } from './formula'

/**
 * Call of Cthulhu: a perda de Sanidade de um teste de Sanidade, no formato do livro ("1/1d6"). Vazio
 * = só o teste, sem perda. Usado na bandeja e no pedido de teste do mestre.
 */
export function CampoDaPerda({
  valor,
  aoMudar,
  dica = 'Sucesso/fracasso, como no livro. O servidor rola a perda junto do teste.',
}: {
  valor: string
  aoMudar: (valor: string) => void
  dica?: string
}) {
  const id = useId()
  const invalida = !!valor.trim() && !perdaDeSanidadeValida(valor)
  return (
    <>
      <label className="lb" htmlFor={id}>
        Perda de Sanidade
      </label>
      <div className="bj-perda">
        <input
          id={id}
          className="bj-mod bj-perda-campo num"
          placeholder="1/1d6"
          maxLength={TAMANHO_MAXIMO_DA_PERDA}
          aria-invalid={invalida || undefined}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
        />
        <span className="bj-pq">{invalida ? 'Use o formato 1/1d6 ou 0/1d3.' : dica}</span>
      </div>
    </>
  )
}
