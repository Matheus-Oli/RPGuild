import { Minus } from 'lucide-react'
import { useId } from 'react'
import { LADOS, MAXIMO_DE_DADOS_LIVRES, type DadosLivres } from './dadosLivres'

/** Os dados livres da bandeja: um botão por dado (com a quantidade), o modificador e "Limpar". */
export function SeletorDeDados({ livres }: { livres: DadosLivres }) {
  const { dados, total, modificador, mudarDado, mudarModificador, limpar } = livres
  const modificadorId = useId()
  return (
    <>
      <div className="bj-dados">
        {LADOS.map((l) => (
          <span key={l} className="bj-d-w">
            <button
              type="button"
              className="bj-d"
              aria-label={`Adicionar d${l}${dados[l] ? ` (${dados[l]} no total)` : ''}`}
              title="Clique para adicionar · botão direito para tirar"
              disabled={total >= MAXIMO_DE_DADOS_LIVRES}
              onClick={() => mudarDado(l, 1)}
              onContextMenu={(e) => {
                e.preventDefault()
                mudarDado(l, -1)
              }}
            >
              d{l}
              {dados[l] > 0 && (
                <span className="bj-d-n num" aria-hidden="true">
                  {dados[l]}
                </span>
              )}
            </button>
            {dados[l] > 0 && (
              <button
                type="button"
                className="bj-d-tirar"
                aria-label={`Tirar um d${l}`}
                onClick={() => mudarDado(l, -1)}
              >
                <Minus aria-hidden="true" size={12} strokeWidth={2.4} />
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="bj-linha">
        <label className="lb" htmlFor={modificadorId}>
          Modificador
        </label>
        <input
          id={modificadorId}
          className="bj-mod num"
          inputMode="numeric"
          placeholder="+0"
          maxLength={4}
          value={modificador}
          onChange={(e) => mudarModificador(e.target.value)}
        />
        <span className="bj-pq">
          {total}/{MAXIMO_DE_DADOS_LIVRES} dados
        </span>
        <button type="button" className="bj-link" style={{ marginLeft: 'auto' }} onClick={limpar}>
          Limpar
        </button>
      </div>
    </>
  )
}
