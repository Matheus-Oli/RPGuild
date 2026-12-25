/**
 * Título, descrição e indexação de cada página. Usado em dois lugares:
 * - no navegador, pelo useSeo (muda o <head> a cada navegação);
 * - no build, pelo scripts/prerender.mjs (gera o HTML estático das páginas públicas).
 * Endereço público do site: mude aqui se o domínio mudar (e no robots.txt).
 */
export const SITE_URL = 'https://rpguild.pages.dev'

export const NOME_DO_SITE = 'RPGuild'

export const DESCRICAO_PADRAO =
  'RPGuild: fichas, mapa, dados 3D, voz, música e agenda da sua mesa de RPG num só lugar. Grátis, em português, com D&D 2024, Call of Cthulhu e Fabula Ultima.'

export interface SeoDaPagina {
  /** Sem o " | RPGuild": ele é acrescentado sozinho (menos na Início). */
  titulo: string
  descricao: string
  /** false = a página não deve aparecer no Google (telas de conta, páginas logadas, 404). */
  indexar: boolean
}

/** Páginas públicas que entram no sitemap e ganham HTML estático no build. */
export const PAGINAS_PUBLICAS: Record<string, SeoDaPagina> = {
  '/': {
    titulo: 'RPGuild: organize sua mesa de RPG',
    descricao: DESCRICAO_PADRAO,
    indexar: true,
  },
  '/cadastro': {
    titulo: 'Criar conta',
    descricao:
      'Crie sua conta grátis no RPGuild e monte sua mesa de RPG: campanhas, fichas de D&D 2024, Call of Cthulhu e Fabula Ultima, rolagens de dados e agenda de sessões.',
    indexar: true,
  },
  '/creditos': {
    titulo: 'Créditos',
    descricao:
      'Créditos do conteúdo de regras usado no RPGuild: SRD 5.2.1 e SRD 5.1 de D&D, sob a licença Creative Commons CC-BY 4.0.',
    indexar: true,
  },
  '/termos': {
    titulo: 'Termos de Serviço',
    descricao: 'Termos de Serviço do RPGuild, o site para organizar mesas de RPG.',
    indexar: true,
  },
  '/privacidade': {
    titulo: 'Política de Privacidade',
    descricao: 'Como o RPGuild coleta, usa e protege os seus dados.',
    indexar: true,
  },
}

/** Páginas que existem mas não devem ser indexadas (conta, área logada). */
const PAGINAS_PRIVADAS: [RegExp, string][] = [
  [/^\/login\/?$/, 'Entrar'],
  [/^\/entrar\//, 'Entrar'],
  [/^\/esqueci-senha\/?$/, 'Esqueci a senha'],
  [/^\/redefinir-senha\/?$/, 'Redefinir senha'],
  [/^\/confirmar-email\/?$/, 'Confirmar e-mail'],
  [/^\/perfil(\/|$)/, 'Perfil'],
  [/^\/campanhas(\/|$)/, 'Campanhas'],
  [/^\/convites?\//, 'Convite'],
  [/^\/taberna\/?$/, 'Taberna'],
  [/^\/mensagens(\/|$)/, 'Mensagens'],
  [/^\/agenda\/?$/, 'Agenda'],
  [/^\/avisos\//, 'Aviso'],
  [/^\/administracao\/?$/, 'Administração'],
]

export function tituloCompleto(seo: SeoDaPagina) {
  return seo.titulo.includes(NOME_DO_SITE) ? seo.titulo : `${seo.titulo} | ${NOME_DO_SITE}`
}

export function seoDaRota(caminho: string): SeoDaPagina {
  const limpo = caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho
  const publica = PAGINAS_PUBLICAS[limpo]
  if (publica) return publica
  const privada = PAGINAS_PRIVADAS.find(([re]) => re.test(limpo))
  return {
    titulo: privada ? privada[1] : 'Página não encontrada',
    descricao: DESCRICAO_PADRAO,
    indexar: false,
  }
}
