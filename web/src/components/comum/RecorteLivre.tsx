import { useEffect, useRef, useState } from 'react'
import ReactCrop, { type PercentCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import type { AreaDaImagem } from '@/lib/recortarImagem'

const IMAGEM_INTEIRA: PercentCrop = { unit: '%', x: 0, y: 0, width: 100, height: 100 }

interface Tamanhos {
  /** A imagem original, em pixels. */
  natural: { largura: number; altura: number }
  /** A imagem como aparece no editor. */
  tela: number
}

/** A caixa em pixels da imagem original, sem ficar abaixo do lado mínimo por arredondamento. */
function areaNaImagem(
  caixa: PercentCrop,
  { largura, altura }: Tamanhos['natural'],
  ladoMinimo: number,
): AreaDaImagem {
  const width = Math.min(largura, Math.max(ladoMinimo, Math.round((caixa.width / 100) * largura)))
  const height = Math.min(altura, Math.max(ladoMinimo, Math.round((caixa.height / 100) * altura)))
  return {
    x: Math.min(largura - width, Math.round((caixa.x / 100) * largura)),
    y: Math.min(altura - height, Math.round((caixa.y / 100) * altura)),
    width,
    height,
  }
}

/**
 * Recorte livre do editor (o mapa): a caixa com alças nos cantos e lados, começando com a imagem
 * inteira; ela não fica menor que `ladoMinimo` px (opcional) da imagem original em nenhum dos lados.
 */
export default function RecorteLivre({
  url,
  ladoMinimo = 1,
  onArea,
}: {
  url: string
  /** O menor lado da caixa, em px da imagem original (sem mínimo: 1 px). */
  ladoMinimo?: number
  onArea: (area: AreaDaImagem) => void
}) {
  const imagem = useRef<HTMLImageElement>(null)
  const [caixa, setCaixa] = useState<PercentCrop>(IMAGEM_INTEIRA)
  const [tamanhos, setTamanhos] = useState<Tamanhos | null>(null)

  // O mínimo da caixa é em pixels da tela: acompanha o tamanho da imagem no editor.
  useEffect(() => {
    const el = imagem.current
    if (!el) return
    const observador = new ResizeObserver(() => {
      if (!el.naturalWidth) return
      setTamanhos({
        natural: { largura: el.naturalWidth, altura: el.naturalHeight },
        tela: el.clientWidth / el.naturalWidth,
      })
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const minimo = tamanhos ? ladoMinimo * tamanhos.tela : undefined

  return (
    <div className="ei-livre">
      <ReactCrop
        crop={caixa}
        onChange={(_, porcentagem) => setCaixa(porcentagem)}
        onComplete={(_, porcentagem) =>
          tamanhos && onArea(areaNaImagem(porcentagem, tamanhos.natural, ladoMinimo))
        }
        minWidth={minimo}
        minHeight={minimo}
        keepSelection
        ruleOfThirds
      >
        <img
          ref={imagem}
          src={url}
          alt="Imagem para recortar"
          draggable={false}
          onLoad={(e) => {
            const el = e.currentTarget
            const natural = { largura: el.naturalWidth, altura: el.naturalHeight }
            setTamanhos({ natural, tela: el.clientWidth / el.naturalWidth })
            onArea(areaNaImagem(IMAGEM_INTEIRA, natural, ladoMinimo))
          }}
        />
      </ReactCrop>
    </div>
  )
}
