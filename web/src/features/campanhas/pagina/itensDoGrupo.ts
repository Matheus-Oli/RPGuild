import type { DetalheDaCampanha } from '@/lib/api/campanhas'

/** A chave da regra da mesa que liga a seção (D&D e Fabula Ultima; presente = ligada). */
export const REGRA_ITENS_DO_GRUPO = 'groupItems'

/** A seção aparece só nos sistemas que têm o que mostrar, com a regra da mesa ligada pelo mestre. */
export const temItensDoGrupo = (detalhe: DetalheDaCampanha) =>
  (detalhe.system.slug === 'dnd2024' || detalhe.system.slug === 'fu') &&
  detalhe.ruleOptions.optionalRules.includes(REGRA_ITENS_DO_GRUPO)
