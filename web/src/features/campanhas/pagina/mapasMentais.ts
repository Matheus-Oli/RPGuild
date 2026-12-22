import type { DetalheDaCampanha } from '@/lib/api/campanhas'

/** A chave da regra da mesa que liga a seção (presente = ligada). */
export const REGRA_MAPAS_MENTAIS = 'mindMaps'

export const temMapasMentais = (detalhe: DetalheDaCampanha) =>
  detalhe.ruleOptions.optionalRules.includes(REGRA_MAPAS_MENTAIS)
