import { Maximize2, PictureInPicture2 } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useJanelaArrastavel } from '@/lib/useJanelaArrastavel'
import { BotaoDeSair, BotaoDoMicrofone } from './Controles'
import { expandirChamada, mudarPreferencias, usePreferenciasDeVoz } from './estado'
import { abrirForaDoNavegador, podeSairDoNavegador } from './foraDoNavegador'
import { ListaDaChamada } from './ListaDaChamada'

/** Quem está na chamada, solto e meio transparente por cima da página. Arrasta por qualquer parte. */
export function MiniaturaDaChamada() {
  const posicao = usePreferenciasDeVoz((s) => s.lugarDaMiniatura)
  const { ref, estilo, eventos } = useJanelaArrastavel({
    posicao,
    mover: (lugarDaMiniatura) => usePreferenciasDeVoz.setState({ lugarDaMiniatura }),
    guardar: () => mudarPreferencias({}),
  })
  return createPortal(
    <section
      ref={ref}
      style={estilo}
      className="voz-mini"
      aria-label="Chamada de voz"
      title="Arraste para mover"
      {...eventos}
    >
      <ListaDaChamada />
      <div className="voz-mini-controles">
        <BotaoDoMicrofone />
        <button
          type="button"
          className="voz-botao"
          aria-label="Abrir a chamada"
          title="Abrir a chamada (volume de cada um, microfone e saída de som)"
          onClick={() => expandirChamada(true)}
        >
          <Maximize2 aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
        {podeSairDoNavegador() && (
          <button
            type="button"
            className="voz-botao"
            aria-label="Mostrar por cima dos outros programas"
            title="Mostrar por cima dos outros programas"
            onClick={() => void abrirForaDoNavegador()}
          >
            <PictureInPicture2 aria-hidden="true" size={18} strokeWidth={1.8} />
          </button>
        )}
        <BotaoDeSair />
      </div>
    </section>,
    document.body,
  )
}
