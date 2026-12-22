import { ChevronDown, ChevronUp, EyeOff } from 'lucide-react'
import { useId, useState } from 'react'
import { useClocks } from '@/lib/api/clocks'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import { RelogioDoClock } from './RelogioDoClock'
import { descricaoDoClock } from './textos'

const CHAVE = 'rpguild.ficha.clocks-recolhidos'

/**
 * Os Clocks da campanha sempre à vista ao rolar a ficha, ao vivo e só para ver (o mestre mexe pelo
 * card ou pela campanha): abaixo do painel Rolagens no PC, no topo fixo no celular. Sem Clock
 * nenhum, não aparece. Recolher vale para todas as fichas, neste navegador.
 */
export function ClocksDaFicha({ campanhaId }: { campanhaId: string }) {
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
    <section className="ck-faixa" aria-label="Relógios da campanha">
      <button
        type="button"
        className="ck-faixa-bt"
        aria-expanded={!recolhida}
        aria-controls={id}
        aria-label={`Relógios (${clocks.length})`}
        title={recolhida ? 'Mostrar os relógios' : 'Recolher os relógios'}
        onClick={alternar}
      >
        <span className="ck-faixa-tit">Relógios</span>
        <span className="num">{clocks.length}</span>
        <Seta aria-hidden="true" size={16} strokeWidth={2} />
      </button>
      {/* Rola quando não cabe: com `tabIndex`, também pelo teclado. */}
      <ul id={id} className="ck-faixa-lista" hidden={recolhida} tabIndex={0}>
        {clocks.map((clock) => (
          <li
            key={clock.id}
            title={clock.name}
            className="ck-mini"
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
