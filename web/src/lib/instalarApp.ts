import { create } from 'zustand'
import { ehIOS } from './aparelho'

/**
 * Instalar o site no celular, como aplicativo. No Android, o Chrome avisa quando dá para abrir a janela de instalação
 * (`beforeinstallprompt`): só depois de um toque e de uns 30 segundos de uso, e nunca se já está instalado. No iPhone e
 * nos outros navegadores não há essa janela, e a tela ensina o caminho pelo menu.
 */
interface PedidoDeInstalacao extends Event {
  prompt: () => Promise<void>
}

const noNavegador = typeof window !== 'undefined'

const abertoComoApp = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

const aparelho = () => {
  if (!noNavegador || abertoComoApp()) return null
  if (ehIOS()) return 'iphone' as const
  return /Android/.test(navigator.userAgent) ? ('android' as const) : null
}

interface InstalarState {
  /** Null: não é celular, ou o site já está aberto como aplicativo. */
  aparelho: 'iphone' | 'android' | null
  /** Instalou agora, nesta visita. */
  instalado: boolean
  pedido: PedidoDeInstalacao | null
}

export const useInstalarApp = create<InstalarState>()(() => ({
  aparelho: aparelho(),
  instalado: false,
  pedido: null,
}))

if (noNavegador) {
  window.addEventListener('beforeinstallprompt', (evento) => {
    if (!useInstalarApp.getState().aparelho) return
    // Sem a barra automática do Chrome: quem oferece é o botão do Perfil.
    evento.preventDefault()
    useInstalarApp.setState({ pedido: evento as PedidoDeInstalacao })
  })
  window.addEventListener('appinstalled', () =>
    useInstalarApp.setState({ instalado: true, pedido: null }),
  )
}

/** Abre a janela de instalação do navegador (precisa vir de um clique). Devolve false se ele não a ofereceu. */
export async function abrirInstalacao(): Promise<boolean> {
  const { pedido } = useInstalarApp.getState()
  if (!pedido) return false
  // Cada pedido só serve uma vez.
  useInstalarApp.setState({ pedido: null })
  await pedido.prompt()
  return true
}
