/** Telas de conta: não faz sentido voltar para elas depois de entrar. */
const TELAS_DE_CONTA = [
  '/login',
  '/cadastro',
  '/esqueci-senha',
  '/redefinir-senha',
  '/confirmar-email',
  '/entrar/google/nick',
]

/** Link do login que volta para `destino` (caminho + query) depois de entrar. */
export function linkDeLogin(destino?: string): string {
  const caminho = destino?.split('?')[0]
  if (!destino || destino === '/' || TELAS_DE_CONTA.includes(caminho ?? '')) return '/login'
  return `/login?redirect=${encodeURIComponent(destino)}`
}

/** Link do cadastro que leva o mesmo `?redirect=` adiante. */
export function linkDeCadastro(destino?: string | null): string {
  return destino ? `/cadastro?redirect=${encodeURIComponent(destino)}` : '/cadastro'
}

/**
 * O `?redirect=` só vale para caminhos internos (começam com uma barra só); qualquer outro
 * (outro site, `//site`, `/\site`) vai para a Início.
 */
export function destinoSeguro(redirect: string | null | undefined): string {
  if (
    !redirect ||
    !redirect.startsWith('/') ||
    redirect.startsWith('//') ||
    redirect.startsWith('/\\')
  ) {
    return '/'
  }
  return redirect
}
