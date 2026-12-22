import { ChevronDown, ChevronUp, EyeOff } from 'lucide-react'
import { useId, useState } from 'react'
import { useClocks } from '@/lib/api/clocks'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import { cn } from '@/lib/utils'
import { RelogioDoClock } from './RelogioDoClock'
import { descricaoDoClock } from './textos'

const CHAVE = 'rpguild.ficha.faixa-de-clocks.recolhida'

/**
 * Os Clocks da campanha numa faixa que fica à vista ao rolar a ficha, ao vivo e só para ver (o
 * mestre mexe pelo card ou pela campanha). Sem Clock nenhum, a faixa não aparece. Recolher vale
 * para todas as fichas, neste navegador.
 */
export function FaixaDeClocks({ campanhaId }: { campanhaId: string }) {
  const { data: clocks } = useClocks(campanhaId)
  const [recolhida, setRecolhida] = useState(() => lerJson(CHAVE, false))
  const id = useId()
  if (!clocks?.length) return null

  const alternar = () => {
    gravarJson(CHAVE, !recolhida)
    setRecolhida(!recolhida)
  }
  const Seta = recolhida ? ChevronDown : ChevronUp

  return (
    <section className={cn('ck-faixa', recolhida && 'recolhida')} aria-label="Relógios da campanha">
      <button
        type="button"
        className="ck-faixa-bt"
        aria-expanded={!recolhida}
        aria-controls={id}
        title={recolhida ? 'Mostrar os relógios' : 'Recolher os relógios'}
        onClick={alternar}
      >
        Relógios
        <span className="num">{clocks.length}</span>
        <Seta aria-hidden="true" size={16} strokeWidth={2} />
      </button>
      {/* Rola quando não cabe: com `tabIndex`, também pelo teclado. */}
      <ul id={id} className="ck-faixa-lista" hidden={recolhida} tabIndex={0}>
        {clocks.map((clock) => (
          <li
            key={clock.id}
            className={cn('ck-mini', clock.filled >= clock.sections && 'cheio')}
            aria-label={descricaoDoClock(clock) + (clock.visibleToPlayers ? '' : ', só você vê')}
          >
            <RelogioDoClock secoes={clock.sections} preenchidas={clock.filled} tipo={clock.type} />
            <span className="ck-mini-nome">{clock.name}</span>
            <b className="num">
              {clock.filled}/{clock.sections}
            </b>
            {!clock.visibleToPlayers && <EyeOff aria-hidden="true" size={14} strokeWidth={2} />}
          </li>
        ))}
      </ul>
    </section>
  )
}
