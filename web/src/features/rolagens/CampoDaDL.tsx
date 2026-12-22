import { useId } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { DLS_DO_LIVRO } from './checkFu'

/**
 * Fabula Ultima: a Difficulty Level do Check (opcional), nos quatro valores do livro ou digitada (a
 * Defense de um alvo, por exemplo). Vazia, a rolagem sai sem dizer se passou.
 */
export function CampoDaDL({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) {
  const id = useId()
  return (
    <div className="fu-dl">
      <label className="lb" htmlFor={id} title="Nível de dificuldade (opcional)">
        ND
      </label>
      <Escolha
        rotulo="Nível de dificuldade do livro"
        opcoes={DLS_DO_LIVRO}
        valor={valor}
        formato="botoes"
        compacta
        desmarcavel
        aoMudar={aoMudar}
      />
      <input
        id={id}
        className="fu-dl-num num"
        inputMode="numeric"
        placeholder="Outra"
        maxLength={2}
        value={valor}
        onChange={(e) => aoMudar(e.target.value.replace(/\D/g, '').replace(/^0+/, ''))}
      />
    </div>
  )
}
