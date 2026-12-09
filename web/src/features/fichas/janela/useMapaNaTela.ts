import { useMapa } from '@/lib/api/mapa'

/** O mapa só entra na janela ligado e com imagem (igual à página da campanha). */
export function useMapaNaTela(campanhaId: string) {
  const mapa = useMapa(campanhaId).data
  return mapa?.enabled && mapa.imageUrl ? { ...mapa, imageUrl: mapa.imageUrl } : null
}
