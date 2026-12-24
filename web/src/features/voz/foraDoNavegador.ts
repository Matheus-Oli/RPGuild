import { create } from 'zustand'
import { useChamada } from './estado'

/**
 * A janelinha que o Chrome e o Edge do PC deixam por cima dos outros programas (Document Picture-in-Picture). O
 * TypeScript ainda não conhece a API.
 */
interface JanelaPorCima {
  requestWindow: (opcoes: { width: number; height: number }) => Promise<Window>
}

const api = () => (window as { documentPictureInPicture?: JanelaPorCima }).documentPictureInPicture

export const podeSairDoNavegador = () => !!api()

export const useForaDoNavegador = create<{ janela: Window | null }>()(() => ({ janela: null }))

/** O navegador só abre a partir de um clique, ou sozinho ao trocar de aba (`abrirAoTrocarDeAba`). */
export async function abrirForaDoNavegador(): Promise<void> {
  if (useForaDoNavegador.getState().janela) return
  // Recusado pelo navegador ou pela pessoa: fica a miniatura da página.
  const janela = await api()
    // A altura acompanha quantas pessoas estão na chamada.
    ?.requestWindow({ width: 240, height: 90 + useChamada.getState().participantes.length * 40 })
    .catch(() => null)
  if (!janela) return
  for (const estilo of document.querySelectorAll('style, link[rel="stylesheet"]'))
    janela.document.head.append(estilo.cloneNode(true))
  janela.document.title = 'Chamada de voz'
  janela.document.documentElement.lang = 'pt-BR'
  janela.document.body.className = 'voz-fora voz-escuro'
  // A chamada acabou: a janelinha fecha junto.
  const parar = useChamada.subscribe(({ status }) => status === 'fora' && janela.close())
  janela.addEventListener('pagehide', () => {
    parar()
    useForaDoNavegador.setState({ janela: null })
  })
  useForaDoNavegador.setState({ janela })
}

/** Com o microfone em uso, o Chrome abre a janelinha sozinho ao trocar de aba. Devolve como desligar. */
export function abrirAoTrocarDeAba(): () => void {
  const acao = 'enterpictureinpicture' as MediaSessionAction
  const ligar = (abrir: (() => void) | null) => {
    try {
      navigator.mediaSession?.setActionHandler(acao, abrir)
    } catch {
      // o navegador não conhece esta ação
    }
  }
  if (podeSairDoNavegador()) ligar(() => void abrirForaDoNavegador())
  return () => ligar(null)
}
