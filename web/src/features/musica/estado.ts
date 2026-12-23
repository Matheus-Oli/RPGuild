import { create } from 'zustand'
import type { Musica, SomPorCima, Tocador } from '@/lib/api/musicas'

/** A música da mesa da campanha aberta na tela, para o botão de som do menu. */
export interface MesaNaTela {
  campanhaId: string
  tocador: Tocador
  /** Os sons que tocam por cima agora. */
  sons: SomPorCima[]
  /** O navegador segurou o som até um clique na página. */
  bloqueado: boolean
  /** Mestre: pausa e passa a música pelo próprio menu. */
  podeControlar: boolean
  /** A lista (só o mestre recebe), para o "próxima". */
  musicas: Musica[]
}

export const useMesaNaTela = create<{ mesa: MesaNaTela | null }>()(() => ({ mesa: null }))

/** O botão de som do menu vira o da mesa: com música ou som tocando, ou pausada para o mestre. */
export const mesaNoMenu = (mesa: MesaNaTela | null) =>
  !!mesa &&
  (mesa.sons.length > 0 || (!!mesa.tocador.track && (mesa.tocador.playing || mesa.podeControlar)))
