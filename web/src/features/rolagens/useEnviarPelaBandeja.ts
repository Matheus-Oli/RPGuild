import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { chaveDaCampanha } from '@/lib/api/campanhas'
import { isApiError } from '@/lib/api/problem'
import { rolarPelaBandeja, type Rolagem, type RolagemPelaBandeja } from '@/lib/api/rolagens'
import { useBandeja } from './estado'
import { erroAoRolar } from './regras'

/** Espera entre rolagens de bandeja (a API confere; aqui é só para o botão). */
export const ESPERA_MS = 4000

/** Os segundos que faltam até `ate`, contando para baixo. */
function useSegundosAte(ate: number) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (ate <= Date.now()) return
    const relogio = window.setInterval(() => {
      const t = Date.now()
      setAgora(t)
      if (t >= ate) window.clearInterval(relogio)
    }, 250)
    return () => window.clearInterval(relogio)
  }, [ate])
  return Math.max(0, Math.ceil((ate - agora) / 1000))
}

/**
 * Manda uma rolagem pela bandeja (o rolar da bandeja e o botão do card do pedido): a espera de 4 s
 * é a mesma para os dois ("AGUARDE Xs"; no 429, o `retryAfterSeconds` da API). Deu certo: a
 * rolagem vai para o pote e, quando os dados terminam de cair, `aoRolar` recebe o resultado (o 20
 * natural e o dano em dobro do ataque da ficha, o mesmo caminho do botão da ficha). Deu errado: o texto do erro (o 409 também busca a campanha de novo).
 */
export function useEnviarPelaBandeja(campanhaId: string) {
  const queryClient = useQueryClient()
  const esperaAte = useBandeja((s) => s.esperaAte)
  const segundos = useSegundosAte(esperaAte)
  const [rolando, setRolando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const enviar = async (
    corpo: RolagemPelaBandeja,
    aoRolar?: (rolagem: Rolagem) => void,
  ): Promise<boolean> => {
    if (rolando || segundos > 0) return false
    setRolando(true)
    setErro(null)
    try {
      const r = await rolarPelaBandeja(campanhaId, corpo)
      useBandeja.getState().esperar(ESPERA_MS)
      const animacao = useBandeja.getState().pote?.animar(r)
      if (aoRolar) void Promise.resolve(animacao).then(() => aoRolar(r))
      return true
    } catch (e) {
      if (isApiError(e) && e.status === 429) {
        const { retryAfterSeconds } = e.problem
        useBandeja
          .getState()
          .esperar(typeof retryAfterSeconds === 'number' ? retryAfterSeconds * 1000 : ESPERA_MS)
        return false
      }
      setErro(erroAoRolar(e, corpo.formula))
      if (isApiError(e) && e.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanhaId), exact: true })
      return false
    } finally {
      setRolando(false)
    }
  }

  return { enviar, rolando, erro, setErro, segundos, aguardando: segundos > 0 }
}
