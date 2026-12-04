import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFilaDosDados, type DestinoDosDados } from '@/features/rolagens/destino'
import { useBandejaAoVivo } from '@/features/rolagens/useBandejaAoVivo'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Ficha } from '@/lib/api/fichas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import {
  chaveDasRolagensDaFicha,
  rolarPelaFicha,
  type Bandeja,
  type ModoDaRolagem,
  type PaginaDeRolagens,
  type Rolagem,
} from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { CATEGORIAS_COM_CHECK, type TesteDaFicha } from '../sistemas/tipos'
import type { RolarNaFicha } from './contexto'

export const AVISO_PAUSADA = 'A bandeja está pausada pelo mestre.'
export const AVISO_SO_PEDIDO = 'Agora o mestre só libera o teste que ele pedir.'

/** O texto do aviso quando a API recusa a rolagem. */
function erroAoRolar(erro: unknown, teste: TesteDaFicha): string {
  if (!isApiError(erro)) return 'Não foi possível rolar agora. Tente de novo.'
  const { status, code, position, reason, detail } = erro.problem
  if (status === 409 && code === 'tray_paused') return AVISO_PAUSADA
  if (status === 409 && code === 'not_requested') return AVISO_SO_PEDIDO
  if (status === 400 && typeof position === 'number')
    return `A fórmula ${teste.formula} não vale${typeof reason === 'string' ? `: ${reason}` : '.'}`
  if (status === 403) return 'Só o dono da ficha rola com ela.'
  return detail ?? 'Não foi possível rolar agora. Tente de novo.'
}

/** Se o detalhe vier sem `tray`, a API decide (ela confere o modo de novo). */
const BANDEJA_LIVRE: Bandeja = { mode: 'free', openBy: [], rollRequest: null }

const ehCheck = (teste: TesteDaFicha) => CATEGORIAS_COM_CHECK.includes(teste.categoria)

/**
 * Rolar pela ficha: confere o modo da bandeja (o mestre nunca é barrado) e o pedido de teste
 * aberto, manda para a API, põe a rolagem na fila do dado 3D e, quando o alerta aparece, no topo
 * do histórico. Rolagens desta ficha feitas em outro lugar (outra aba, o jogador quando o mestre
 * está olhando) entram no histórico pelo `RollCreated`, sem animação.
 */
export function useRolagensNaFicha(ficha: Ficha, campanha: DetalheDaCampanha) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const meuId = usuario?.id
  const mestre = campanha.role === 'gm'
  const [modo, setModo] = useState<ModoDaRolagem>('normal')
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
  const rolar = async (teste: TesteDaFicha) => {
    // Chamado num pedido aberto, rolando o teste pedido: vale em qualquer modo.
    const pedido = bandeja.rollRequest
    const chamado =
      pedido?.status === 'open' &&
      pedido.targets.some((t) => t.userId === meuId && !t.roll) &&
      ehCheck(teste) &&
      pedido.check.type === teste.categoria &&
      pedido.check.key === teste.key
    if (!chamado && !mestre && bandeja.mode !== 'free') {
      avisar(bandeja.mode === 'paused' ? AVISO_PAUSADA : AVISO_SO_PEDIDO, 'erro')
      return
    }

    pendentes.current++
    try {
      const r = await rolarPelaFicha(campanha.id, {
        characterId: ficha.id,
        description: teste.label,
        formula: teste.formula,
        mode: teste.usaD20 ? modo : 'normal',
        ...(ehCheck(teste) ? { check: { type: teste.categoria, key: teste.key } } : {}),
        ...(chamado && pedido ? { rollRequestId: pedido.id } : {}),
      })
      daqui.current.add(r.id)
      if (teste.usaD20) setModo('normal')
      entrarNaFila(r, destino.current, (rolada) => {
        setAlerta(rolada)
        noHistorico(rolada)
      })
    } catch (erro) {
      avisar(erroAoRolar(erro, teste), 'erro')
      // O modo ou o pedido mudou sem o evento chegar: busca a campanha de novo.
      if (isApiError(erro) && erro.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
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
    () => ({ podeRolar: ficha.canEdit, rolar: (t) => void rolarRef.current(t) }),
    [ficha.canEdit],
  )

  return {
    rolarNaFicha: contexto,
    mestre,
    modo,
    setModo,
    alerta,
    fecharAlerta: useCallback(() => setAlerta(null), []),
    destino,
  }
}
