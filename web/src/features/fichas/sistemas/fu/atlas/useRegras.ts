import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { temRegraDoFu, type RegraDoFu } from '../regrasDaMesa'
import { useFu } from '../useFu'

/** A mesa da ficha aberta liga esta regra opcional do Fabula Ultima (Regras da mesa)? */
export function useRegraDoFu(regra: RegraDoFu): boolean {
  const { ficha } = useFu()
  return temRegraDoFu(useOpcoesDeRegras(ficha.campaignId), regra)
}
