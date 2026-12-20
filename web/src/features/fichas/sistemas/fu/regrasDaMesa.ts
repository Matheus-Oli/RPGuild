import type { OpcoesDeRegras } from '@/lib/api/campanhas'

/**
 * As regras da mesa do Fabula Ultima: chaves em `ruleOptions.optionalRules` (presente = ligada).
 * A API não confere: quem aplica é o front.
 */
export const REGRA_FU = {
  /** Rare Items na compra do equipamento inicial (o livro deixa para o grupo decidir, p. 164). */
  raroNaCriacao: 'fu.rareItemsAtCreation',
  /** Peculiaridades (Quirks) do Atlas High Fantasy, p. 114: regra opcional avançada. */
  quirks: 'fu.quirks',
  /** Poderes Zero (Zero Powers) do Atlas High Fantasy, p. 124. */
  zeroPowers: 'fu.zeroPowers',
  /** Armas Personalizadas (Custom Weapons) do Atlas High Fantasy, p. 106. */
  customWeapons: 'fu.customWeapons',
  /** Atividades de Acampamento (Camp Activities) do Atlas Natural Fantasy. */
  campActivities: 'fu.campActivities',
  /** Materiais e fabricação de itens raros (Atlas Natural Fantasy). */
  materials: 'fu.materials',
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
  {
    chave: REGRA_FU.quirks,
    rotulo: 'Peculiaridades (Atlas High Fantasy)',
    dica: 'Cada PJ pode ter uma Peculiaridade (Quirk), com efeitos marcantes de personagem de protagonista. Liga o campo na ficha. Atlas High Fantasy, p. 114.',
  },
  {
    chave: REGRA_FU.zeroPowers,
    rotulo: 'Poderes Zero (Atlas High Fantasy)',
    dica: 'Cada PJ tem um Poder Zero (estopim e efeito) e um Relógio Zero de 6 seções, que deixa a mesa bem mais poderosa. Liga o campo na ficha. Atlas High Fantasy, p. 124.',
  },
  {
    chave: REGRA_FU.customWeapons,
    rotulo: 'Armas Personalizadas (Atlas High Fantasy)',
    dica: 'O jogador pode criar uma arma personalizada (300 zenit, três personalizações) no Equipamento. Atlas High Fantasy, p. 106.',
  },
  {
    chave: REGRA_FU.campActivities,
    rotulo: 'Atividades de Acampamento (Atlas Natural Fantasy)',
    dica: 'Cada PJ faz duas atividades de acampamento por descanso, com benefícios até o próximo descanso. Liga o card Acampamento na ficha. Atlas Natural Fantasy.',
  },
  {
    chave: REGRA_FU.materials,
    rotulo: 'Materiais e fabricação (Atlas Natural Fantasy)',
    dica: 'Liga o card Materiais e fabricação: materiais de uso único (500 a 3.000 zenit) na ficha e no estoque da campanha, o gerador de Materiais, o pagamento de Projects com materiais e a fabricação de itens raros com a sua aprovação. Atlas Natural Fantasy.',
  },
]
