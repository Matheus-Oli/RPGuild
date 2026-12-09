import { Secao } from '../Secao'
import type { IdDaSecao } from '../secoes'
import { useMapaComAlfinetes, type MapaComAlfinetesProps } from './useMapaComAlfinetes'

interface SecaoMapaProps extends MapaComAlfinetesProps {
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}

/**
 * Mapa da campanha (só aparece ligado e com imagem). Todos veem todos os alfinetes; quem pode coloca
 * (o jogador, nas fichas dele; o mestre, nos NPCs dele), arrasta e remove. Colocar é opcional.
 */
export function SecaoMapa({ aberta, onAlternar, ...props }: SecaoMapaProps) {
  const { acoes, corpo } = useMapaComAlfinetes(props)
  return (
    <Secao id="mapa" titulo="Mapa" aberta={aberta} onAlternar={onAlternar} acoes={acoes}>
      {corpo}
    </Secao>
  )
}
