import type { DetalheDaCampanha } from '@/lib/api/campanhas'

/** A chave da regra da mesa que desliga o chat (ele vem ligado; presente = desligado). */
export const REGRA_SEM_CHAT = 'chatOff'

export const temChat = (detalhe: DetalheDaCampanha) =>
  !detalhe.ruleOptions.optionalRules.includes(REGRA_SEM_CHAT)
