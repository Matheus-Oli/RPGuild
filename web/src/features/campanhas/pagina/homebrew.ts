import type { DetalheDaCampanha } from '@/lib/api/campanhas'

/** A chave da regra da mesa que liga a seção (só Call of Cthulhu; presente = ligada). */
export const REGRA_HOMEBREW = 'coc.homebrew'

export const temHomebrew = (detalhe: DetalheDaCampanha) =>
  detalhe.system.slug === 'coc' && detalhe.ruleOptions.optionalRules.includes(REGRA_HOMEBREW)
