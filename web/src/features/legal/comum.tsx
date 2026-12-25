/** Contato das páginas legais (pedidos sobre dados, dúvidas e denúncias). */
export const EMAIL_DE_CONTATO = 'rpguildbr@gmail.com'

/** Data da versão atual dos textos. Mude junto com o texto. */
export const ULTIMA_ATUALIZACAO = '25 de dezembro de 2026'

export function EmailDeContato() {
  return <a href={`mailto:${EMAIL_DE_CONTATO}`}>{EMAIL_DE_CONTATO}</a>
}
