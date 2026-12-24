import { create } from 'zustand'
import { gravarJson, lerJson } from '@/lib/armazenamento'

const CHAVE = 'rpguild-botao-tour'

interface BotaoDoTourVisivel {
  visivel: boolean
  alternar: () => void
}

/** Se o botão "Tour" aparece nas telas: preferência de cada pessoa, salva no navegador. */
export const useBotaoDoTour = create<BotaoDoTourVisivel>()((set, get) => ({
  visivel: lerJson(CHAVE, true),
  alternar: () => {
    const visivel = !get().visivel
    gravarJson(CHAVE, visivel)
    set({ visivel })
  },
}))
