import { useCallback, useEffect, useRef } from 'react'
import { useUsuario } from '@/lib/api/me'
import { useMarcarTourVisto, useToursVistos, type NomeDoTour } from '@/lib/api/tours'
import { bandejaAberta, modalAberto } from './dom'
import type { Tour } from './tipos'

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
 * a vista), depois que a tela carregou e nunca por cima de um modal nem com a bandeja aberta (espera
 * fechar). `abrir` serve ao botão
 * "Tour", que mostra o tour mesmo já visto. Ao concluir ou pular, grava a versão vista.
 */
export function useTourDaTela(tour: Tour, { pronto, bloqueado = false }: Opcoes) {
  const { logado } = useUsuario()
  const vistos = useToursVistos()
  const { mutate: marcar } = useMarcarTourVisto()
  const controle = useRef<AbortController | null>(null)

  const abrir = useCallback(async () => {
    if (controle.current || modalAberto()) return
    const sinal = new AbortController()
    controle.current = sinal
    try {
      const { executarTour } = await import('./executar')
      const resultado = await executarTour(tour, sinal.signal)
      if (resultado === 'concluido' || resultado === 'pulado') {
        marcar({ tour: tour.id, version: tour.version })
      }
    } finally {
      controle.current = null
    }
  }, [tour, marcar])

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
      void abrir()
    }, ESPERA_ANTES_DE_ABRIR_MS)
    return () => window.clearTimeout(espera)
  }, [logado, pronto, bloqueado, novo, tour.id, abrir])

  return { abrir: () => void abrir() }
}
