import type { OpcoesDeRegras } from '@/lib/api/campanhas'

/**
 * As regras da mesa do Fabula Ultima: chaves em `ruleOptions.optionalRules` (presente = ligada).
 * A API não confere: quem aplica é o front.
 */
export const REGRA_FU = {
  /** Rare Items na compra do equipamento inicial (o livro deixa para o grupo decidir, p. 164). */
  raroNaCriacao: 'fu.rareItemsAtCreation',
} as const
export type RegraDoFu = (typeof REGRA_FU)[keyof typeof REGRA_FU]

export const temRegraDoFu = (opcoes: Pick<OpcoesDeRegras, 'optionalRules'>, regra: RegraDoFu) =>
  opcoes.optionalRules.includes(regra)

/** As regras do Fabula Ultima nas Regras da mesa. */
export const REGRAS_DO_FU: { chave: RegraDoFu; rotulo: string; dica: string }[] = [
  {
    chave: REGRA_FU.raroNaCriacao,
    rotulo: 'Rare Items na criação do personagem',
    dica: 'No assistente de criação, o jogador também pode comprar Rare Items com os zenit do equipamento inicial. Desligado, só armas, armaduras e escudos básicos, como o livro sugere. Livro, p. 164.',
  },
]
