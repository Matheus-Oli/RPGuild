import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFilaDosDados, type DestinoDosDados } from '@/features/rolagens/destino'
import { useBandeja } from '@/features/rolagens/estado'
import { BANDEJA_LIVRE, conferirBandeja, erroAoRolar } from '@/features/rolagens/regras'
import { useBandejaAoVivo } from '@/features/rolagens/useBandejaAoVivo'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Ficha } from '@/lib/api/fichas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import {
  chaveDasRolagensDaFicha,
  rolarPelaFicha,
  type ModoDaRolagem,
  type PaginaDeRolagens,
  type Rolagem,
} from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { checkDoTeste, type TesteDaFicha } from '../sistemas/tipos'
import { resolverTeste } from './modo'
import type { RolarNaFicha } from './contexto'

/**
 * Rolar pela ficha: confere o modo da bandeja (o mestre nunca é barrado) e o pedido de teste
 * aberto, manda para a API e põe a rolagem na fila do dado 3D. Com a bandeja fechada, os dados
 * caem na tela e, quando o alerta aparece, a rolagem entra no topo do histórico; com ela aberta,
 * os dados caem no pote (sem o alerta). Rolagens desta ficha feitas em outro lugar (outra aba, o
 * jogador quando o mestre está olhando) entram no histórico pelo `RollCreated`, sem animação.
 */
export function useRolagensNaFicha(ficha: Ficha, campanha: DetalheDaCampanha) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const meuId = usuario?.id
  const mestre = campanha.role === 'gm'
  const [modo, setModo] = useState<ModoDaRolagem>('normal')
  /** A próxima rolagem sai escondida; volta a pública depois de rolar. */
  const [escondida, setEscondida] = useState(false)
  /** O mestre sempre pode; o jogador, se a mesa deixar. */
  const podeEsconder = mestre || (campanha.ruleOptions?.allowHiddenRolls ?? true)
  const [alerta, setAlerta] = useState<Rolagem | null>(null)
  const destino = useRef<DestinoDosDados>(null)
  const entrarNaFila = useFilaDosDados()
  /** Rolagens desta aba: o `RollCreated` delas é ignorado (entram quando o alerta aparece). */
  const daqui = useRef(new Set<string>())
  /** POSTs sem resposta: o evento pode chegar antes dela. */
  const pendentes = useRef(0)
  const adiados = useRef<Rolagem[]>([])

  useBandejaAoVivo(campanha.id)

  const noHistorico = useCallback(
    (r: Rolagem) =>
      queryClient.setQueryData<InfiniteData<PaginaDeRolagens>>(
        chaveDasRolagensDaFicha(ficha.id),
        (velho) => {
          if (!velho?.pages.length) return velho
          if (velho.pages.some((p) => p.items.some((i) => i.id === r.id))) return velho
          const [primeira, ...resto] = velho.pages
          return { ...velho, pages: [{ ...primeira, items: [r, ...primeira.items] }, ...resto] }
        },
      ),
    [queryClient, ficha.id],
  )

  const soltarAdiados = () => {
    if (pendentes.current > 0) return
    adiados.current
      .splice(0)
      .filter((r) => !daqui.current.has(r.id))
      .forEach(noHistorico)
  }

  useEventoDaCampanha('RollCreated', (r) => {
    if (r.character?.id !== ficha.id || daqui.current.has(r.id)) return
    if (r.author.userId === meuId && pendentes.current > 0) adiados.current.push(r)
    else noHistorico(r)
  })

  const bandeja = campanha.tray ?? BANDEJA_LIVRE
  const rolar = async (teste: TesteDaFicha): Promise<Rolagem | null> => {
    const check = checkDoTeste(teste)
    // Chamado num pedido aberto, rolando o teste pedido: vale em qualquer modo.
    const { aviso, rollRequestId } = conferirBandeja(bandeja, meuId, mestre, check)
    if (aviso) {
      avisar(aviso, 'erro')
      return null
    }

    // O seletor, as condições, as ativações e os itens juntos: vantagem e desvantagem se anulam.
    const resolvido = resolverTeste(teste, modo)
    pendentes.current++
    try {
      const r = await rolarPelaFicha(campanha.id, {
        characterId: ficha.id,
        description: resolvido.descricao,
        formula: teste.formula,
        mode: resolvido.mode,
        visibility: escondida && podeEsconder ? 'hidden' : 'public',
        ...(check ? { check } : {}),
        ...(rollRequestId ? { rollRequestId } : {}),
      })
      daqui.current.add(r.id)
      if (teste.usaD20) setModo('normal')
      setEscondida(false)
      // Bandeja aberta: os dados caem no pote, e o resultado aparece lá (sem o alerta).
      const pote = useBandeja.getState().pote
      return await new Promise<Rolagem>((resolver) => {
        entrarNaFila(r, pote ?? destino.current, (rolada) => {
          if (!pote) setAlerta(rolada)
          noHistorico(rolada)
          teste.aoRolar?.(rolada)
          resolver(rolada)
        })
      })
    } catch (erro) {
      avisar(erroAoRolar(erro, teste.formula), 'erro')
      // O modo ou o pedido mudou sem o evento chegar: busca a campanha de novo.
      if (isApiError(erro) && erro.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
      return null
    } finally {
      pendentes.current--
      soltarAdiados()
    }
  }

  // Os cards recebem uma função estável; vale sempre a mais recente (o modo e a bandeja mudam).
  const rolarRef = useRef(rolar)
  useEffect(() => {
    rolarRef.current = rolar
  })
  const contexto = useMemo<RolarNaFicha>(
    () => ({ podeRolar: ficha.canEdit, modo, rolar: (t) => rolarRef.current(t) }),
    [ficha.canEdit, modo],
  )

  return {
    rolarNaFicha: contexto,
    mestre,
    modo,
    setModo,
    escondida: escondida && podeEsconder,
    setEscondida: podeEsconder ? setEscondida : undefined,
    alerta,
    fecharAlerta: useCallback(() => setAlerta(null), []),
    destino,
  }
}
