import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFilaDosDados, type DestinoDosDados } from '@/features/rolagens/destino'
import { useBandeja } from '@/features/rolagens/estado'
import {
  BANDEJA_LIVRE,
  conferirBandeja,
  erroAoRolar,
  segundoDoPedido,
} from '@/features/rolagens/regras'
import { useBandejaAoVivo } from '@/features/rolagens/useBandejaAoVivo'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Ficha } from '@/lib/api/fichas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import {
  anotarOportunidade,
  chaveDasRolagensDaFicha,
  gastarSorte,
  invocarBond,
  invocarTrait,
  rolarPelaFicha,
  type ModoDaRolagem,
  type PaginaDeRolagens,
  type Rolagem,
  type TraitDoCheck,
} from '@/lib/api/rolagens'
import { trocarRolagemNosCaches } from '@/features/rolagens/useBandejaAoVivo'
import { avisar } from '@/lib/avisos'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import type { Mudanca } from '../remendo'
import { checkDoTeste, type DefinicaoDeSistema, type TesteDaFicha } from '../sistemas/tipos'
import { extrasDoD100, formulaDoTeste, resolverTeste } from './modo'
import type { OpcoesDeRolar, RolarNaFicha } from './contexto'

/** O sistema da ficha aberta: para a marca de melhoria e a Sorte gasta (Call of Cthulhu). */
export interface SistemaDaFicha {
  def: DefinicaoDeSistema<unknown> | null
  dados: unknown
  mudarDados: (mudanca: Mudanca<unknown>) => void
}

/**
 * Rolar pela ficha: confere o modo da bandeja (o mestre nunca é barrado) e o pedido de teste
 * aberto, manda para a API e põe a rolagem na fila do dado 3D. Com a bandeja fechada, os dados
 * caem na tela e, quando o alerta aparece, a rolagem entra no topo do histórico; com ela aberta,
 * os dados caem no pote (sem o alerta). Rolagens desta ficha feitas em outro lugar (outra aba, o
 * jogador quando o mestre está olhando) entram no histórico pelo `RollCreated`, sem animação.
 */
export function useRolagensNaFicha(
  ficha: Ficha,
  campanha: DetalheDaCampanha,
  sistema: SistemaDaFicha,
) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const meuId = usuario?.id
  const mestre = campanha.role === 'gm'
  const [modo, setModo] = useState<ModoDaRolagem>('normal')
  /**
   * Da próxima rolagem. Call of Cthulhu: dados de bônus (positivo) ou de penalidade (negativo).
   * Fabula Ultima: o modificador situacional (−2, 0 ou +2).
   */
  const [extras, setExtras] = useState(0)
  const sistemaRef = useRef(sistema)
  useEffect(() => {
    sistemaRef.current = sistema
  })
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
  /** A marca de melhoria (e o que mais o sistema mudar) depois de uma rolagem desta ficha. */
  const depoisDeRolar = (r: Rolagem, oposto: boolean) => {
    const { def, dados, mudarDados } = sistemaRef.current
    if (!ficha.canEdit || !def?.depoisDeRolar) return
    const remendo = def.depoisDeRolar(dados, r, { oposto, npc: ficha.isNpc })
    if (remendo) mudarDados(remendo)
  }

  /**
   * Põe a rolagem feita aqui na fila do dado 3D e resolve quando os dados param. Bandeja aberta: os
   * dados caem no pote, e o resultado aparece lá (sem o alerta).
   */
  const animar = (r: Rolagem, aoCair?: (rolada: Rolagem) => void) => {
    daqui.current.add(r.id)
    const pote = useBandeja.getState().pote
    return new Promise<Rolagem>((resolver) => {
      entrarNaFila(r, pote ?? destino.current, (rolada) => {
        if (!pote) setAlerta(rolada)
        noHistorico(rolada)
        aoCair?.(rolada)
        resolver(rolada)
      })
    })
  }

  const rolar = async (
    teste: TesteDaFicha,
    opcoes: OpcoesDeRolar = {},
  ): Promise<Rolagem | null> => {
    const check = checkDoTeste(teste)
    // Chamado num pedido aberto, rolando o teste pedido: vale em qualquer modo. Forçar não responde
    // a pedido (a forçada toma o lugar da original no servidor) e quem confere o modo é a API.
    const { aviso, rollRequestId } = opcoes.forcar
      ? { aviso: null, rollRequestId: undefined }
      : conferirBandeja(bandeja, meuId, mestre, check, teste.combate)
    if (aviso) {
      avisar(aviso, 'erro')
      return null
    }
    const oposto = !!rollRequestId && !!bandeja.rollRequest?.check.opposed

    // O seletor, as condições, as ativações e os itens juntos: vantagem e desvantagem se anulam.
    const resolvido = resolverTeste(teste, modo)
    const formula = formulaDoTeste(teste, extras)
    pendentes.current++
    try {
      const r = await rolarPelaFicha(campanha.id, {
        characterId: ficha.id,
        description: resolvido.descricao,
        formula,
        mode: resolvido.mode,
        visibility: escondida && podeEsconder ? 'hidden' : 'public',
        ...(check
          ? {
              check: {
                ...check,
                ...segundoDoPedido(
                  bandeja,
                  rollRequestId,
                  sistemaRef.current.def?.testes(sistemaRef.current.dados) ?? [],
                ),
              },
            }
          : {}),
        ...(rollRequestId ? { rollRequestId } : {}),
        ...extrasDoD100(teste, extras),
        ...(opcoes.forcar
          ? {
              pushedFrom: opcoes.forcar.rolagemId,
              ...(opcoes.forcar.nota.trim() ? { pushNote: opcoes.forcar.nota.trim() } : {}),
            }
          : {}),
      })
      if (teste.usaD20) setModo('normal')
      if (teste.alvo != null || teste.atributos) setExtras(0)
      setEscondida(false)
      return await animar(r, (rolada) => {
        teste.aoRolar?.(rolada)
        depoisDeRolar(rolada, oposto)
      })
    } catch (erro) {
      avisar(erroAoRolar(erro, formula), 'erro')
      // O modo ou o pedido mudou sem o evento chegar: busca a campanha de novo.
      if (isApiError(erro) && erro.status === 409)
        void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
      return null
    } finally {
      pendentes.current--
      soltarAdiados()
    }
  }

  /**
   * Call of Cthulhu: gasta Sorte depois de rolar. A API muda o nível para todos; aqui a Sorte da
   * ficha baixa, e a rolagem troca no histórico e no alerta.
   */
  const gastarSorteNa = async (r: Rolagem, pontos: number): Promise<boolean> => {
    const { def, dados, mudarDados } = sistemaRef.current
    try {
      const nova = await gastarSorte(campanha.id, r.id, pontos)
      trocarRolagemNosCaches(queryClient, nova)
      setAlerta((a) => (a?.id === nova.id ? { ...nova, diceColor: a.diceColor } : a))
      const remendo = def?.sorte?.gastar(dados, pontos)
      if (remendo) mudarDados(remendo)
      return true
    } catch (erro) {
      avisar(
        isApiError(erro)
          ? (erro.problem.detail ?? 'Não foi possível gastar a Sorte.')
          : 'Não foi possível gastar a Sorte. Confira a conexão e tente de novo.',
        'erro',
      )
      return false
    }
  }

  const avisarErroAoInvocar = (erro: unknown) =>
    avisar(
      isApiError(erro)
        ? (erro.problem.detail ?? 'Não foi possível invocar.')
        : 'Não foi possível invocar. Confira a conexão e tente de novo.',
      'erro',
    )

  /** Fabula Ultima: desconta 1 Fabula Point da ficha. */
  const gastarFabulaPoint = () => {
    const { def, mudarDados } = sistemaRef.current
    mudarDados((d: unknown) => def?.invocacoes?.gastar(d) ?? {})
  }

  /**
   * Fabula Ultima: invoca um Trait e rola de novo os dados escolhidos. É uma rolagem nova, com os
   * dados 3D e o alerta; a anterior fica marcada no histórico pelo `RollUpdated`.
   */
  const invocarTraitNa = async (
    r: Rolagem,
    trait: TraitDoCheck,
    dice: number[],
  ): Promise<Rolagem | null> => {
    const { def, dados } = sistemaRef.current
    const name = def?.invocacoes?.ler(dados).traits[trait].trim()
    pendentes.current++
    try {
      const nova = await invocarTrait(campanha.id, r.id, { trait, dice, ...(name ? { name } : {}) })
      gastarFabulaPoint()
      setAlerta(null)
      return await animar(nova, (rolada) => depoisDeRolar(rolada, false))
    } catch (erro) {
      avisarErroAoInvocar(erro)
      return null
    } finally {
      pendentes.current--
      soltarAdiados()
    }
  }

  /** Fabula Ultima: invoca um Bond; o total muda para todos, aqui e no histórico. */
  const invocarBondNa = async (
    r: Rolagem,
    bond: { nome: string; forca: number },
  ): Promise<boolean> => {
    try {
      const nova = await invocarBond(campanha.id, r.id, {
        strength: bond.forca,
        ...(bond.nome ? { name: bond.nome } : {}),
      })
      gastarFabulaPoint()
      trocarRolagemNosCaches(queryClient, nova)
      setAlerta((a) => (a?.id === nova.id ? { ...nova, diceColor: a.diceColor } : a))
      return true
    } catch (erro) {
      avisarErroAoInvocar(erro)
      return false
    }
  }

  /** Fabula Ultima, Critical: anota a Opportunity escolhida na rolagem (todos veem no histórico). */
  const anotarOportunidadeNa = async (
    r: Rolagem,
    escolha: { choice: string; notes: string },
  ): Promise<boolean> => {
    try {
      const notes = escolha.notes.trim()
      const nova = await anotarOportunidade(campanha.id, r.id, {
        choice: escolha.choice,
        ...(notes ? { notes } : {}),
      })
      trocarRolagemNosCaches(queryClient, nova)
      setAlerta((a) => (a?.id === nova.id ? { ...nova, diceColor: a.diceColor } : a))
      return true
    } catch (erro) {
      avisar(
        isApiError(erro)
          ? (erro.problem.detail ?? 'Não foi possível anotar a oportunidade.')
          : 'Não foi possível anotar a oportunidade. Confira a conexão e tente de novo.',
        'erro',
      )
      return false
    }
  }

  /** Força a rolagem fracassada: rola o mesmo teste de novo, com o valor de agora da ficha. */
  const forcar = async (r: Rolagem, nota: string): Promise<Rolagem | null> => {
    const { def, dados } = sistemaRef.current
    const teste = def
      ?.testes(dados)
      .find((t) => t.categoria === r.check?.type && t.key === r.check?.key)
    if (!teste) {
      avisar('Este teste não está mais na ficha.', 'erro')
      return null
    }
    return rolarRef.current(teste, { forcar: { rolagemId: r.id, nota } })
  }

  // Os cards recebem uma função estável; vale sempre a mais recente (o modo e a bandeja mudam).
  const rolarRef = useRef(rolar)
  useEffect(() => {
    rolarRef.current = rolar
  })
  const contexto = useMemo<RolarNaFicha>(
    () => ({
      podeRolar: ficha.canEdit,
      modo,
      extras,
      rolar: (t, o) => rolarRef.current(t, o),
    }),
    [ficha.canEdit, modo, extras],
  )

  return {
    rolarNaFicha: contexto,
    mestre,
    modo,
    setModo,
    extras,
    setExtras,
    forcar,
    gastarSorte: gastarSorteNa,
    invocarTrait: invocarTraitNa,
    invocarBond: invocarBondNa,
    anotarOportunidade: anotarOportunidadeNa,
    escondida: escondida && podeEsconder,
    setEscondida: podeEsconder ? setEscondida : undefined,
    alerta,
    fecharAlerta: useCallback(() => setAlerta(null), []),
    destino,
  }
}
