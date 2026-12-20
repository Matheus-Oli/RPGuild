import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { temRegraDoFu, type RegraDoFu } from '../regrasDaMesa'
import { useFu } from '../useFu'
import { classeExtraDaMesa, modoDaMesa, type ModoDeTecnosferas } from '../techno/tecnosferas'

/** A mesa da ficha aberta liga esta regra opcional do Fabula Ultima (Regras da mesa)? */
export function useRegraDoFu(regra: RegraDoFu): boolean {
  const { ficha } = useFu()
  return temRegraDoFu(useOpcoesDeRegras(ficha.campaignId), regra)
}

/** O modo das Tecnosferas desta mesa (Regras da mesa). */
export function useModoDeTecnosferas(): ModoDeTecnosferas {
  const { ficha } = useFu()
  return modoDaMesa(useOpcoesDeRegras(ficha.campaignId).optionalRules)
}

/** A classe a mais que o mestre liberou nas mnemosferas (id) ou null. */
export function useClasseExtraDeTecnosferas(): string | null {
  const { ficha } = useFu()
  return classeExtraDaMesa(useOpcoesDeRegras(ficha.campaignId).optionalRules)
}
