import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { chaveDaFicha, remendarFicha, type Ficha, type RemendoDaFicha } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { aoServidorVoltar } from '@/lib/servidor'
import { aplicarRemendo, juntarRemendos } from './remendo'

/** Mudanças do mesmo intervalo viram um PATCH só. */
const ESPERA_MS = 600

export type EstadoDoSalvamento = 'parado' | 'salvando' | 'salvo' | 'erro'

/**
 * Salvamento automático da ficha. Cada mudança entra na hora no cache do TanStack Query
 * (otimista) e se junta às outras do mesmo intervalo; depois de ~600 ms sem mudança, vai um
 * `PATCH` (merge patch) só com o que mudou. Um `PATCH` por vez: o que chegar no meio espera.
 *
 * - 400 (ex.: passou de 512 KB): aviso com o texto da API e a mudança some da tela.
 * - Outra falha: as mudanças ficam guardadas e o indicador oferece "Tentar de novo";
 *   se a API estava fora do ar, elas vão sozinhas quando ela volta.
 * - Sair da página com mudança na fila manda o `PATCH` na hora; fechar a aba mostra o aviso nativo.
 */
export function useSalvamentoAutomatico(fichaId: string) {
  const qc = useQueryClient()
  const [estado, setEstado] = useState<EstadoDoSalvamento>('parado')

  // A ficha como está no servidor, o que ainda não foi e o que está indo.
  const base = useRef<Ficha | null>(null)
  const pendente = useRef<RemendoDaFicha | null>(null)
  const emVoo = useRef<RemendoDaFicha | null>(null)
  const timer = useRef(0)
  const enviarRef = useRef<() => void>(() => {})

  const mostrar = useCallback(
    (ficha: Ficha | null) => {
      if (ficha)
        qc.setQueryData(chaveDaFicha(fichaId), aplicarRemendo(ficha, pendente.current ?? {}))
    },
    [qc, fichaId],
  )

  const enviar = useCallback(() => {
    window.clearTimeout(timer.current)
    if (emVoo.current || !pendente.current) return
    const remendo = pendente.current
    emVoo.current = remendo
    pendente.current = null
    setEstado('salvando')

    remendarFicha(fichaId, remendo).then(
      (resposta) => {
        base.current = resposta
        emVoo.current = null
        mostrar(resposta)
        if (pendente.current) enviarRef.current()
        else setEstado('salvo')
      },
      (erro: unknown) => {
        emVoo.current = null
        if (isApiError(erro) && erro.status === 400) {
          avisar(erro.message, 'erro')
          mostrar(base.current)
          if (pendente.current) enviarRef.current()
          else setEstado('salvo')
          return
        }
        pendente.current = juntarRemendos(remendo, pendente.current ?? {})
        setEstado('erro')
      },
    )
  }, [fichaId, mostrar])

  useEffect(() => {
    enviarRef.current = enviar
  }, [enviar])

  useEffect(() => aoServidorVoltar(() => enviarRef.current()), [])

  const mudar = useCallback(
    (remendo: RemendoDaFicha | ((atual: Ficha) => RemendoDaFicha)) => {
      const atual = qc.getQueryData<Ficha>(chaveDaFicha(fichaId))
      if (!atual) return
      base.current ??= atual
      const r = typeof remendo === 'function' ? remendo(atual) : remendo
      if (!Object.keys(r).length) return
      pendente.current = juntarRemendos(pendente.current, r)
      qc.setQueryData(chaveDaFicha(fichaId), aplicarRemendo(atual, r))
      setEstado('salvando')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => enviarRef.current(), ESPERA_MS)
    },
    [qc, fichaId],
  )

  /**
   * `CharacterUpdated` de outra conexão (outra aba, ou o jogador editando enquanto o mestre olha):
   * entra no cache se for mais novo que o local. O que está pendente aqui vale por cima (sai logo
   * depois), e o eco do próprio PATCH (mesmo `updatedAt`) é ignorado. Retrato novo só chega com a
   * URL buscando a ficha de novo.
   */
  const aplicarRemoto = useCallback(
    (patch: unknown, updatedAt: string) => {
      const chave = chaveDaFicha(fichaId)
      const atual = qc.getQueryData<Ficha>(chave)
      if (!atual || Date.parse(updatedAt) <= Date.parse(atual.updatedAt)) return
      if (typeof patch === 'object' && patch !== null && 'portraitPath' in patch) {
        void qc.invalidateQueries({ queryKey: chave, exact: true })
      }
      const doServidor = aplicarRemendo(base.current ?? atual, patch)
      base.current = { ...doServidor, updatedAt }
      const comOsMeus = aplicarRemendo(
        aplicarRemendo(aplicarRemendo(atual, patch), emVoo.current ?? {}),
        pendente.current ?? {},
      )
      qc.setQueryData(chave, { ...comOsMeus, updatedAt })
    },
    [qc, fichaId],
  )

  // Saiu da página: o que estava na fila vai agora.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      enviarRef.current()
    },
    [],
  )

  const temPendencia = estado === 'salvando' || estado === 'erro'
  useEffect(() => {
    if (!temPendencia) return
    const segurar = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      // Navegadores mais antigos só mostram o aviso com o returnValue.
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', segurar)
    return () => window.removeEventListener('beforeunload', segurar)
  }, [temPendencia])

  return { estado, mudar, tentarDeNovo: enviar, aplicarRemoto }
}
