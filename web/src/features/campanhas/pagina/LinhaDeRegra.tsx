import { useId, type ReactNode } from 'react'
import { DicaInfo } from '@/features/fichas/componentes/DicaInfo'

interface TextoProps {
  id: string
  rotulo: string
  resumo: ReactNode
  dica?: string
}

function Texto({ id, rotulo, resumo, dica }: TextoProps) {
  return (
    <div className="min-w-0 flex-auto">
      <span className="cf-regra-nome">
        <span id={id}>{rotulo}</span>
        {dica && <DicaInfo texto={dica} />}
      </span>
      <p className="cf-regra-resumo">{resumo}</p>
    </div>
  )
}

interface LinhaDeChaveProps extends Omit<TextoProps, 'id'> {
  ligada: boolean
  ocupado: boolean
  onAlternar: () => void
}

/** Uma opção de ligar e desligar: nome, explicação curta e o interruptor. */
export function LinhaDeChave({ ligada, ocupado, onAlternar, ...texto }: LinhaDeChaveProps) {
  const id = useId()
  return (
    <div className="cf-regra">
      <Texto id={id} {...texto} />
      <button
        type="button"
        role="switch"
        className="cf-chave"
        aria-checked={ligada}
        aria-labelledby={id}
        disabled={ocupado}
        onClick={onAlternar}
      />
    </div>
  )
}

interface LinhaDePilulasProps extends Omit<TextoProps, 'id'> {
  opcoes: { id: string; rotulo: string; dica?: string }[]
  valor: string
  ocupado: boolean
  onMudar: (id: string) => void
}

/** Uma opção com mais de duas escolhas: as pílulas ficam embaixo do texto. */
export function LinhaDePilulas({ opcoes, valor, ocupado, onMudar, ...texto }: LinhaDePilulasProps) {
  const id = useId()
  return (
    <div className="cf-regra flex-col">
      <Texto id={id} {...texto} />
      <div role="group" aria-labelledby={id} className="bj-chips">
        {opcoes.map((o) => (
          <button
            key={o.id}
            type="button"
            className="bj-chip"
            title={o.dica}
            aria-pressed={valor === o.id}
            disabled={ocupado}
            onClick={() => valor !== o.id && onMudar(o.id)}
          >
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  )
}
