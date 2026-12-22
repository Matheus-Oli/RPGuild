import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'

const CHAVE = 'rpguild-janela-do-youtube'

/** O canto superior esquerdo da janela, em px da tela. */
export interface Posicao {
  x: number
  y: number
}

interface Memoria {
  lado: 'direita' | 'esquerda'
  /** No menor tamanho que o YouTube permite (200 x 200 px). */
  pequena: boolean
  /** Onde a pessoa soltou a janela ao arrastar; null: no canto do `lado`. */
  posicao: Posicao | null
}

interface JanelaDoYoutubeState extends Memoria {
  /** A pessoa fechou: não ouve as músicas do YouTube até reabrir pelo botão de som do menu. */
  fechada: boolean
  /** Volta a janela para o canto pedido. */
  irParaOCanto: (lado: Memoria['lado']) => void
  /** Enquanto arrasta; `guardarPosicao` grava ao soltar. */
  mover: (posicao: Posicao) => void
  guardarPosicao: () => void
  alternarTamanho: () => void
  setFechada: (fechada: boolean) => void
}

const inicial = lerJson<Partial<Memoria>>(CHAVE, {})
const posicaoInicial = inicial.posicao

/** A janelinha do vídeo do YouTube: lugar e tamanho são de cada pessoa (ficam no navegador). */
export const useJanelaDoYoutube = create<JanelaDoYoutubeState>()((set, get) => {
  const guardar = (novo: Partial<Memoria>) => {
    const { lado, pequena, posicao } = { ...get(), ...novo }
    gravarJson(CHAVE, { lado, pequena, posicao })
    set(novo)
  }
  return {
    lado: inicial.lado === 'esquerda' ? 'esquerda' : 'direita',
    pequena: inicial.pequena === true,
    posicao:
      Number.isFinite(posicaoInicial?.x) && Number.isFinite(posicaoInicial?.y)
        ? posicaoInicial!
        : null,
    fechada: false,
    irParaOCanto: (lado) => guardar({ lado, posicao: null }),
    mover: (posicao) => set({ posicao }),
    guardarPosicao: () => guardar({}),
    alternarTamanho: () => guardar({ pequena: !get().pequena }),
    setFechada: (fechada) => set({ fechada }),
  }
})
