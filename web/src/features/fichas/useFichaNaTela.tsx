import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { BotoesDoD100, type AcoesDoD100 } from '@/features/rolagens/AcoesDoD100'
import { BotoesDoFu, type AcoesDoFu } from '@/features/rolagens/AcoesDoFu'
import { useOpcoesDeRegras, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { chaveDaFicha, chaveDasFichas, type Ficha } from '@/lib/api/fichas'
import type { Rolagem } from '@/lib/api/rolagens'
import { useCampanhaAoVivo, useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import type { FichaAberta } from './contexto'
import type { Mudanca } from './remendo'
import { useRolagensNaFicha } from './rolagens/useRolagensNaFicha'
import { definicaoDoSistema } from './sistemas/registro'
import type { DefinicaoDeSistema } from './sistemas/tipos'
import { useLayoutDaFicha } from './useLayoutDaFicha'
import { useSalvamentoAutomatico } from './useSalvamentoAutomatico'

/**
 * Tudo que uma ficha aberta precisa para jogar, sem a tela: os dados lidos pelo sistema da campanha, o
 * salvamento, o layout, as rolagens e o tempo real. A página da ficha e o Modo sessão desenham por cima.
 */
export function useFichaNaTela(ficha: Ficha, campanha: DetalheDaCampanha) {
  const queryClient = useQueryClient()
  const doSistema = definicaoDoSistema(campanha.system.slug)
  const dados = useMemo(() => doSistema?.lerDados(ficha.data), [doSistema, ficha.data])
  // A forma da ficha (Call of Cthulhu: investigador ou criatura) troca os cards e o layout padrão.
  const variante = doSistema && dados !== undefined ? doSistema.variante?.(dados as never) : null
  const def = useMemo(
    () => (doSistema && variante ? { ...doSistema, ...variante } : doSistema) as typeof doSistema,
    [doSistema, variante],
  )
  const opcoesDeRegras = useOpcoesDeRegras(campanha.id, campanha.ruleOptions)
  const salvamento = useSalvamentoAutomatico(ficha.id)
  const layout = useLayoutDaFicha(ficha.id)
  const { mudar } = salvamento

  const contexto = useMemo<FichaAberta | null>(() => {
    if (!def || dados === undefined) return null
    return {
      ficha,
      dados,
      podeEditar: ficha.canEdit,
      mudarDados: (mudanca: Mudanca<unknown>) => {
        if (!ficha.canEdit) return
        mudar((atual) => ({
          data: (typeof mudanca === 'function'
            ? mudanca(def.lerDados(atual.data))
            : mudanca) as Record<string, unknown>,
        }))
      },
      mestre: campanha.role === 'gm',
      mudarComoMestre: (mudanca: Mudanca<unknown>) => {
        if (campanha.role !== 'gm') return
        mudar((atual) => ({
          data: (typeof mudanca === 'function'
            ? mudanca(def.lerDados(atual.data))
            : mudanca) as Record<string, unknown>,
        }))
      },
      mudarNotas: (mudanca) => {
        if (!ficha.canEdit) return
        mudar((atual) => ({
          notes: (typeof mudanca === 'function' ? mudanca(atual.notes) : mudanca) as Record<
            string,
            unknown
          >,
        }))
      },
    }
  }, [def, dados, ficha, mudar, campanha.role])

  const rolagens = useRolagensNaFicha(ficha, campanha, {
    def: (def as DefinicaoDeSistema<unknown> | null) ?? null,
    dados,
    mudarDados: contexto?.mudarDados ?? (() => {}),
  })
  const { rolarNaFicha, mestre, modo, setModo, escondida, setEscondida } = rolagens
  const d100 = def?.rolagem === 'd100'
  /** Call of Cthulhu: o forçar e o gastar Sorte, no histórico e no alerta. */
  const acoesDoD100: AcoesDoD100 | undefined =
    d100 && ficha.canEdit
      ? {
          sorte:
            def?.sorte && dados !== undefined && (def.sorte.mesaDeixa?.(opcoesDeRegras) ?? true)
              ? def.sorte.atual(dados)
              : 0,
          forcar: rolagens.forcar,
          gastarSorte: rolagens.gastarSorte,
        }
      : undefined
  /** Fabula Ultima: invocar Trait e Bond (só personagem de jogador tem Fabula Points). */
  const acoesDoFu: AcoesDoFu | undefined =
    def?.invocacoes &&
    dados !== undefined &&
    ficha.canEdit &&
    (def.invocacoes.valem ? def.invocacoes.valem(dados, ficha.isNpc) : !ficha.isNpc)
      ? {
          ...def.invocacoes.ler(dados),
          invocarTrait: rolagens.invocarTrait,
          invocarBond: rolagens.invocarBond,
          anotarOportunidade: rolagens.anotarOportunidade,
        }
      : undefined
  const acoesDaRolagem = acoesDoD100
    ? (r: Rolagem) => <BotoesDoD100 rolagem={r} acoes={acoesDoD100} />
    : acoesDoFu
      ? (r: Rolagem) => <BotoesDoFu rolagem={r} acoes={acoesDoFu} />
      : undefined
  const conteudoDasRolagens = {
    fichaId: ficha.id,
    podeRolar: rolarNaFicha.podeRolar,
    mestre,
    modo,
    aoMudarModo: setModo,
    rolagem: def?.rolagem,
    extras: rolagens.extras,
    aoMudarExtras: rolagens.setExtras,
    acoes: acoesDaRolagem,
    escondida,
    aoMudarEscondida: setEscondida,
  }

  // Os eventos da ficha chegam direto para o dono e o mestre; a conexão fica aberta com a campanha.
  useCampanhaAoVivo(campanha.id)
  useEventoDaCampanha('CharacterUpdated', ({ characterId, patch, updatedAt }) => {
    if (characterId === ficha.id) salvamento.aplicarRemoto(patch, updatedAt)
  })
  // Personagem pronto escolhido, devolvido ou pego de volta: muda quem pode ver e editar.
  useEventoDaCampanha('ReadyCharactersChanged', ({ characterId, campaignId }) => {
    if (campaignId === campanha.id)
      void queryClient.invalidateQueries({ queryKey: chaveDasFichas(campanha.id) })
    if (characterId === ficha.id)
      void queryClient.invalidateQueries({ queryKey: chaveDaFicha(ficha.id), exact: true })
  })

  return {
    doSistema,
    def,
    dados,
    contexto,
    opcoesDeRegras,
    salvamento,
    layout,
    rolagens,
    conteudoDasRolagens,
    acoesDaRolagem,
  }
}
