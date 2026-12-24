import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { medirAsVozes } from './chamada'
import { BotaoDeSair, BotaoDoMicrofone } from './Controles'
import { ListaDaChamada } from './ListaDaChamada'

/** A chamada na janelinha que fica por cima dos outros programas. */
export function ChamadaPorCima({ janela }: { janela: Window }) {
  // Com a aba escondida os relógios dela andam uma vez por segundo; os desta janela, não.
  useEffect(() => {
    const id = janela.setInterval(medirAsVozes, 100)
    return () => janela.clearInterval(id)
  }, [janela])

  return createPortal(
    <>
      <ListaDaChamada />
      <div className="voz-mini-controles">
        <BotaoDoMicrofone />
        <BotaoDeSair />
      </div>
    </>,
    janela.document.body,
  )
}
