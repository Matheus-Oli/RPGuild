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
  /** Poderes Combinados: um efeito zero por dupla de PJs e Relógio Zero de 4 seções (Atlas High Fantasy, p. 131). */
  zeroCombined: 'fu.zeroPowers.combined',
  /** Armas Personalizadas (Custom Weapons) do Atlas High Fantasy, p. 106. */
  customWeapons: 'fu.customWeapons',
  /** Atividades de Acampamento (Camp Activities) do Atlas Natural Fantasy. */
  campActivities: 'fu.campActivities',
  /** Materiais e fabricação de itens raros (Atlas Natural Fantasy). */
  materials: 'fu.materials',
  /** Comprar características (Encomendar Quality) em armas, armaduras e escudos, p. 267. */
  buyFeatures: 'fu.buyFeatures',
  /** Evocando Falhas: falhar de propósito pelos Traços e Laços para ganhar 1 Fabula Point, p. 47. */
  failEvoke: 'fu.failEvoke',
  /** Laços Iniciais: cada PJ começa com um Laço de uma só emoção, p. 230. */
  initialBonds: 'fu.initialBonds',
  /** Sucesso Custoso: no fracasso o jogador propõe um sucesso com preço, p. 45. */
  costlySuccess: 'fu.costlySuccess',
} as const
export type RegraDoFu = (typeof REGRA_FU)[keyof typeof REGRA_FU]

export const temRegraDoFu = (opcoes: Pick<OpcoesDeRegras, 'optionalRules'>, regra: RegraDoFu) =>
  opcoes.optionalRules.includes(regra)

/** As regras do Fabula Ultima nas Regras da mesa, com o livro de onde vêm. */
export const REGRAS_DO_FU: {
  chave: RegraDoFu
  livro: 'basico' | 'high' | 'natural'
  rotulo: string
  /** Uma frase, sempre à vista; a `dica` tem o resto. */
  resumo: string
  dica: string
}[] = [
  {
    chave: REGRA_FU.raroNaCriacao,
    livro: 'basico',
    rotulo: 'Itens raros na criação do personagem',
    resumo: 'Na criação, o jogador também pode comprar itens raros.',
    dica: 'No assistente de criação, o jogador também pode comprar itens raros com os zênites do equipamento inicial. Desligado, só armas, armaduras e escudos básicos, como o livro sugere. Livro, p. 164.',
  },
  {
    chave: REGRA_FU.quirks,
    livro: 'high',
    rotulo: 'Peculiaridades',
    resumo: 'Cada PJ pode ter uma Peculiaridade marcante. Liga o campo na ficha.',
    dica: 'Cada PJ pode ter uma Peculiaridade, com efeitos marcantes de personagem de protagonista. Liga o campo na ficha. Atlas High Fantasy, p. 114.',
  },
  {
    chave: REGRA_FU.zeroPowers,
    livro: 'high',
    rotulo: 'Poderes Zero',
    resumo: 'Cada PJ ganha um Poder Zero e um Relógio Zero de 6 seções.',
    dica: 'Cada PJ tem um Poder Zero (estopim e efeito) e um Relógio Zero de 6 seções, que deixa a mesa bem mais poderosa. Liga o campo na ficha. Atlas High Fantasy, p. 124.',
  },
  {
    chave: REGRA_FU.zeroCombined,
    livro: 'high',
    rotulo: 'Poderes Zero Combinados',
    resumo: 'Cada dupla de PJs decide um efeito em conjunto. Precisa dos Poderes Zero.',
    dica: 'Com os Poderes Zero ligados: cada PJ tem um estopim e um Relógio Zero de 4 seções, e cada dupla de PJs decide um efeito zero em conjunto. O efeito só sai com os dois relógios cheios e apaga os dois. Para grupos de até quatro PJs. Atlas High Fantasy, p. 131.',
  },
  {
    chave: REGRA_FU.customWeapons,
    livro: 'high',
    rotulo: 'Armas Personalizadas',
    resumo: 'O jogador monta a própria arma por 300 zênites.',
    dica: 'O jogador pode criar uma arma personalizada (300 zênites, três personalizações) no Equipamento. Atlas High Fantasy, p. 106.',
  },
  {
    chave: REGRA_FU.campActivities,
    livro: 'natural',
    rotulo: 'Atividades de Acampamento',
    resumo: 'Duas atividades por descanso, com benefícios. Liga o card na ficha.',
    dica: 'Cada PJ faz duas atividades de acampamento por descanso, com benefícios até o próximo descanso. Liga o card Acampamento na ficha. Atlas Natural Fantasy.',
  },
  {
    chave: REGRA_FU.materials,
    livro: 'natural',
    rotulo: 'Materiais e fabricação',
    resumo: 'Materiais, projetos e itens raros feitos com a sua aprovação.',
    dica: 'Liga o card Materiais e fabricação: materiais de uso único (500 a 3.000 zênites) na ficha e no estoque da campanha, o gerador de Materiais, o pagamento de projetos com materiais e a fabricação de itens raros com a sua aprovação. Atlas Natural Fantasy.',
  },
  {
    chave: REGRA_FU.buyFeatures,
    livro: 'basico',
    rotulo: 'Comprar características',
    resumo: 'Pagar um artesão para melhorar armas, armaduras e escudos.',
    dica: 'Liga o botão Encomendar nos itens: pagar um artesão para pôr uma característica de custo até +1.000 zênites em arma, armadura ou escudo comum, ou trocar a de um item raro. Livro, p. 267.',
  },
  {
    chave: REGRA_FU.failEvoke,
    livro: 'basico',
    rotulo: 'Evocando Falhas',
    resumo: 'Falhar de propósito, uma vez por cena, e ganhar 1 Ponto de Fabula.',
    dica: 'Uma vez por cena, antes do teste, o jogador descreve como um Laço ou Traço o impede de ter sucesso: falha automática (resultado 0) e +1 Ponto de Fabula. Liga o botão no card Pontos de Fabula. Livro, p. 47.',
  },
  {
    chave: REGRA_FU.initialBonds,
    livro: 'basico',
    rotulo: 'Laços Iniciais',
    resumo: 'Cada PJ começa o jogo com um Laço de uma só emoção.',
    dica: 'Cada PJ começa o jogo com um Laço de uma só emoção; o assistente de criação passa a exigir isso. Livro, p. 230.',
  },
  {
    chave: REGRA_FU.costlySuccess,
    livro: 'basico',
    rotulo: 'Sucesso Custoso',
    resumo: 'No fracasso, o jogador propõe um sucesso com um preço.',
    dica: 'Num fracasso, o jogador pode propor um sucesso com um preço que o mestre ajusta; não vale depois de falha crítica. Mostra um lembrete nos testes. Livro, p. 45.',
  },
]
