/** Link do login que volta para `destino` depois de entrar (o login é do módulo Contas). */
export function linkDeLogin(destino?: string): string {
  return destino ? `/login?redirect=${encodeURIComponent(destino)}` : '/login'
}
