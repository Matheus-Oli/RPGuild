import { ZoomIn, ZoomOut } from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useState } from 'react'
import Cropper from 'react-easy-crop'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { AreaDaImagem } from '@/lib/recortarImagem'

// O recorte livre (só o mapa) carrega a biblioteca dele só quando o editor do mapa abre.
const RecorteLivre = lazy(() => import('./RecorteLivre'))

/** Proporção fixa (perfil, capa, banner, retrato) ou livre, com um lado menor mínimo (mapa). */
export type RecorteDoEditor =
  { tipo: 'fixo'; proporcao: number; redondo?: boolean } | { tipo: 'livre'; ladoMinimo?: number }

interface EditorDeImagemProps {
  /**
   * A imagem escolhida (`URL.createObjectURL`); null fecha o editor. O editor revoga a URL quando
   * ela é trocada ou ele sai da tela.
   */
  url: string | null
  recorte: RecorteDoEditor
  onCancelar: () => void
  /** A área escolhida, em pixels da imagem original. */
  onAplicar: (area: AreaDaImagem) => void
}

const ZOOM_MINIMO = 1
const ZOOM_MAXIMO = 3

/**
 * "Ajustar imagem": abre logo depois de escolher o arquivo, antes de enviar. Na proporção fixa, a
 * pessoa arrasta a imagem e dá zoom (barra, roda do mouse ou pinça); no livre, ajusta a caixa pelas
 * alças. Cancelar (ou Esc) descarta; Aplicar devolve a área para quem abriu gerar a imagem.
 */
export function EditorDeImagem({ url, recorte, onCancelar, onAplicar }: EditorDeImagemProps) {
  const rotuloId = useId()
  // A última imagem fica na tela enquanto o modal fecha.
  const [ultima, setUltima] = useState<string | null>(null)
  const [area, setArea] = useState<AreaDaImagem | null>(null)
  if (url && url !== ultima) {
    setUltima(url)
    setArea(null)
  }

  useEffect(() => {
    if (!ultima) return
    return () => URL.revokeObjectURL(ultima)
  }, [ultima])

  return (
    <Modal
      aberto={!!url}
      onFechar={onCancelar}
      rotuloId={rotuloId}
      folha
      className="ei max-w-[640px] gap-4 p-6 max-lg:p-5"
    >
      <h2 id={rotuloId} className="m-0 font-cinzel text-[21px] leading-7 font-bold">
        Ajustar imagem
      </h2>
      {ultima &&
        (recorte.tipo === 'fixo' ? (
          <RecorteFixo
            key={ultima}
            url={ultima}
            proporcao={recorte.proporcao}
            redondo={recorte.redondo}
            onArea={setArea}
          />
        ) : (
          <Suspense fallback={<div className="ei-area" />}>
            <RecorteLivre
              key={ultima}
              url={ultima}
              ladoMinimo={recorte.ladoMinimo}
              onArea={setArea}
            />
          </Suspense>
        ))}
      <div className="flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
        <Button type="button" variant="perigo" onClick={onCancelar}>
          CANCELAR
        </Button>
        <Button
          type="button"
          data-autofoco
          aria-disabled={!area}
          onClick={() => area && onAplicar(area)}
        >
          APLICAR
        </Button>
      </div>
    </Modal>
  )
}

/** Proporção fixa: arrastar enquadra; zoom de 1x a 3x pela barra, roda do mouse ou pinça. */
function RecorteFixo({
  url,
  proporcao,
  redondo,
  onArea,
}: {
  url: string
  proporcao: number
  redondo?: boolean
  onArea: (area: AreaDaImagem) => void
}) {
  const [posicao, setPosicao] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(ZOOM_MINIMO)

  return (
    <>
      <div className="ei-area">
        <Cropper
          image={url}
          crop={posicao}
          zoom={zoom}
          minZoom={ZOOM_MINIMO}
          maxZoom={ZOOM_MAXIMO}
          aspect={proporcao}
          cropShape={redondo ? 'round' : 'rect'}
          showGrid={!redondo}
          onCropChange={setPosicao}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => onArea(pixels)}
        />
      </div>
      <label className="ei-zoom">
        <ZoomOut aria-hidden="true" size={18} strokeWidth={1.8} />
        <input
          type="range"
          aria-label="Zoom"
          min={ZOOM_MINIMO}
          max={ZOOM_MAXIMO}
          step={0.05}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
        />
        <ZoomIn aria-hidden="true" size={18} strokeWidth={1.8} />
      </label>
    </>
  )
}
