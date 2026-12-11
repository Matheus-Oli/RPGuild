import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { useFichaAberta } from '../../contexto'
import type { DadosCoc } from './dados'
import { epocaDa } from './regras'

/** A ficha aberta, com o `data` do Call of Cthulhu. */
export const useCoc = () => useFichaAberta<DadosCoc>()

/** A época da campanha da ficha aberta (anos 1920 enquanto o detalhe não chega). */
export function useEpoca() {
  const { ficha } = useCoc()
  return epocaDa(useOpcoesDeRegras(ficha.campaignId).era)
}
