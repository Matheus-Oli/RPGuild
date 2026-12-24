import { Map as Mapa, Maximize, Minimize } from 'lucide-react'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import type { MapaDaCampanha } from '@/lib/api/mapa'
import { useMapaComAlfinetes } from '../pagina/mapa/useMapaComAlfinetes'
import { Painel } from './Painel'

/** O mapa da campanha no meio da tela: amplia com a roda do mouse, arrasta e leva os alfinetes. */
export function MapaNaSessao({
  detalhe,
  mapa,
  meuId,
  soOMapa,
  aoAlternarSoOMapa,
  aoEsconder,
}: {
  detalhe: DetalheDaCampanha
  mapa: MapaDaCampanha & { imageUrl: string }
  meuId: string | undefined
  soOMapa: boolean
  aoAlternarSoOMapa: () => void
  aoEsconder: () => void
}) {
  const { acoes, corpo } = useMapaComAlfinetes({ detalhe, mapa, meuId, livre: true })
  const rotulo = soOMapa ? 'Mostrar as outras partes' : 'Ver só o mapa'
  const Icone = soOMapa ? Minimize : Maximize
  return (
    <Painel
      icone={Mapa}
      titulo="Mapa"
      className="ss-mapa"
      aoEsconder={aoEsconder}
      acoes={
        <>
          {acoes}
          <button
            type="button"
            className="ss-icone"
            aria-label={rotulo}
            aria-pressed={soOMapa}
            title={rotulo}
            onClick={aoAlternarSoOMapa}
          >
            <Icone aria-hidden="true" size={17} strokeWidth={1.8} />
          </button>
        </>
      }
    >
      <div className="ss-mapa-corpo">{corpo}</div>
    </Painel>
  )
}
