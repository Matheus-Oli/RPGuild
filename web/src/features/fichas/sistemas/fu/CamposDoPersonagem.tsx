import { useState } from 'react'
import type { PropsDoEditarPersonagem } from '../tipos'
import type { DadosFu } from './dados'
import { NIVEL_MAXIMO } from './regras'
import { TRAITS } from './textos'

/** Identity, Theme, Origin e o nível (o nome fica com a página). */
export function CamposDoPersonagem({ dados, aoMudar }: PropsDoEditarPersonagem<DadosFu>) {
  // O nível vale ao sair do campo (digitar "1" a caminho de "12" não pode virar 5 no meio).
  const [nivel, setNivel] = useState<string | null>(null)
  return (
    <div className="ed-grade">
      {TRAITS.map(([chave, rotulo, exemplo]) => (
        <label key={chave} className="ed-campo">
          <span className="lb">{rotulo}</span>
          <input
            value={dados.traits[chave]}
            placeholder={exemplo}
            maxLength={80}
            onChange={(e) => aoMudar({ traits: { [chave]: e.target.value } })}
          />
        </label>
      ))}
      <label className="ed-campo">
        <span className="lb">Nível</span>
        <input
          inputMode="numeric"
          value={nivel ?? dados.level}
          onChange={(e) => setNivel(e.target.value.replace(/\D/g, '').slice(0, 2))}
          onBlur={() => {
            if (nivel) aoMudar({ level: Math.min(NIVEL_MAXIMO, Math.max(5, Number(nivel))) })
            setNivel(null)
          }}
        />
      </label>
    </div>
  )
}
