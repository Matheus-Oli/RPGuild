import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'

const CHAVE = 'rpguild-janela-do-youtube'

interface Memoria {
  lado: 'direita' | 'esquerda'
  /** No menor tamanho que o YouTube permite (200 x 200 px). */
  pequena: boolean
}

interface JanelaDoYoutubeState extends Memoria {
  /** A pessoa fechou: não ouve as músicas do YouTube até reabrir pelo botão de som do menu. */
  fechada: boolean
  trocarDeLado: () => void
  alternarTamanho: () => void
  setFechada: (fechada: boolean) => void
}

const inicial = lerJson<Partial<Memoria>>(CHAVE, {})

/** A janelinha do vídeo do YouTube: lado e tamanho são de cada pessoa (ficam no navegador). */
export const useJanelaDoYoutube = create<JanelaDoYoutubeState>()((set, get) => {
  const guardar = (novo: Partial<Memoria>) => {
    const { lado, pequena } = { ...get(), ...novo }
    gravarJson(CHAVE, { lado, pequena })
    set(novo)
  }
  return {
    lado: inicial.lado === 'esquerda' ? 'esquerda' : 'direita',
    pequena: inicial.pequena === true,
    fechada: false,
    trocarDeLado: () => guardar({ lado: get().lado === 'direita' ? 'esquerda' : 'direita' }),
    alternarTamanho: () => guardar({ pequena: !get().pequena }),
    setFechada: (fechada) => set({ fechada }),
  }
})
