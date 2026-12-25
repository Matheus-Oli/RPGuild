import type { DetalheDaCampanha } from '@/lib/api/campanhas'

/** A chave da regra da mesa que liga a seção (Fabula Ultima; presente = ligada). */
export const REGRA_ITENS_DO_GRUPO = 'groupItems'

/** A seção aparece só no Fabula Ultima, com a regra da mesa ligada pelo mestre. */
export const temItensDoGrupo = (detalhe: DetalheDaCampanha) =>
  detalhe.system.slug === 'fu' && detalhe.ruleOptions.optionalRules.includes(REGRA_ITENS_DO_GRUPO)
