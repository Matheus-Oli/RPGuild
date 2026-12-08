/**
 * Google Identity Services ("Continuar com Google"). O botão oficial devolve um ID token, que vai
 * para a API (`POST /api/auth/google`). Sem `VITE_GOOGLE_CLIENT_ID`, o botão não aparece.
 */
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()

export const googleHabilitado = GOOGLE_CLIENT_ID !== ''

const SCRIPT = 'https://accounts.google.com/gsi/client'

interface RespostaDoGoogle {
  credential: string
}

export interface OpcoesDoBotao {
  type?: 'standard' | 'icon'
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  logo_alignment?: 'left' | 'center'
  /** Em px, de 200 a 400. */
  width?: number
  locale?: string
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string
    callback: (resposta: RespostaDoGoogle) => void
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }): void
  renderButton(elemento: HTMLElement, opcoes: OpcoesDoBotao): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } }
  }
}

let carregando: Promise<GoogleAccountsId> | null = null

/** Carrega o script do Google uma vez, só nas telas que mostram o botão (login, cadastro e Perfil). */
export function carregarGoogle(): Promise<GoogleAccountsId> {
  carregando ??= new Promise<GoogleAccountsId>((resolve, reject) => {
    if (window.google) {
      resolve(window.google.accounts.id)
      return
    }
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.defer = true
    script.onload = () =>
      window.google ? resolve(window.google.accounts.id) : reject(new Error('GIS sem google'))
    script.onerror = () => {
      // Deixa tentar de novo na próxima tela (ex.: sem rede agora).
      carregando = null
      script.remove()
      reject(new Error('Falha ao carregar o Google'))
    }
    document.head.appendChild(script)
  })
  return carregando
}
