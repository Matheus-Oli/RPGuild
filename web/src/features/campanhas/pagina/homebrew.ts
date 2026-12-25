import type { DetalheDaCampanha } from '@/lib/api/campanhas'

/** A chave da regra da mesa que liga a seção (presente = ligada). */
export const REGRA_HOMEBREW = 'homebrew'

const SISTEMAS = ['coc', 'dnd2024', 'fu']

export const sistemaTemHomebrew = (sistema: string) => SISTEMAS.includes(sistema)

export const temHomebrew = (detalhe: DetalheDaCampanha) =>
  sistemaTemHomebrew(detalhe.system.slug) &&
  detalhe.ruleOptions.optionalRules.includes(REGRA_HOMEBREW)
