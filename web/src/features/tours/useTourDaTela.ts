import { useCallback, useEffect, useRef } from 'react'
import { useUsuario } from '@/lib/api/me'
import { useMarcarTourVisto, useToursVistos, type NomeDoTour } from '@/lib/api/tours'
import { bandejaAberta, modalAberto } from './dom'
import type { Tour } from './tipos'

/** O que falta ver: os passos que entraram depois da versão vista, ou o tour inteiro. */
function novidadesDe(tour: Tour, visto: number): Tour {
  const novos = visto > 0 ? tour.steps.filter((p) => (p.desde ?? 1) > visto) : []
  return novos.length > 0 ? { ...tour, steps: novos } : tour
}

/** Tours que já abriram sozinhos nesta visita ao site: se o PUT falhar, não insiste. */
const abertosSozinhos = new Set<NomeDoTour>()

const ESPERA_ANTES_DE_ABRIR_MS = 700
const ESPERA_DO_MODAL_MS = 800 // também espera a bandeja fechar

interface Opcoes {
  /** A tela terminou de carregar (dados e layout): só então o tour pode abrir sozinho. */
  pronto: boolean
  /** A tela chegou por um deep link com modal (ex.: `/agenda?sessao=`): abre na próxima visita. */
  bloqueado?: boolean
}

/**
 * O tour de uma tela. Abre sozinho na primeira visita (ou quando a versão do código é maior que
 * a vista, e aí só com os passos novos), depois que a tela carregou e nunca por cima de um modal nem com a bandeja aberta (espera
 * fechar). `abrir` serve ao botão
 * "Tour", que mostra o tour mesmo já visto. Ao concluir ou pular, grava a versão vista.
 */
export function useTourDaTela(tour: Tour, { pronto, bloqueado = false }: Opcoes) {
  const { logado } = useUsuario()
  const vistos = useToursVistos()
  const { mutate: marcar } = useMarcarTourVisto()
  const controle = useRef<AbortController | null>(null)

  const abrir = useCallback(
    async (oque: Tour) => {
      if (controle.current || modalAberto()) return
      const sinal = new AbortController()
      controle.current = sinal
      try {
        const { executarTour } = await import('./executar')
        const resultado = await executarTour(oque, sinal.signal)
        if (resultado === 'concluido' || resultado === 'pulado') {
          marcar({ tour: oque.id, version: oque.version })
        }
      } finally {
        controle.current = null
      }
    },
    [marcar],
  )

  // Saiu da tela com o tour aberto: fecha, sem marcar como visto.
  useEffect(() => () => controle.current?.abort(), [])

  const visto = vistos.data?.find((v) => v.tour === tour.id)?.version ?? 0
  const novo = vistos.isSuccess && visto < tour.version

  useEffect(() => {
    if (!logado || !pronto || bloqueado || !novo || abertosSozinhos.has(tour.id)) return
    let espera = window.setTimeout(function tentar() {
      if (modalAberto() || bandejaAberta()) {
        espera = window.setTimeout(tentar, ESPERA_DO_MODAL_MS)
        return
      }
      abertosSozinhos.add(tour.id)
      void abrir(novidadesDe(tour, visto))
    }, ESPERA_ANTES_DE_ABRIR_MS)
    return () => window.clearTimeout(espera)
  }, [logado, pronto, bloqueado, novo, visto, tour, abrir])

  return { abrir: () => void abrir(tour) }
}
