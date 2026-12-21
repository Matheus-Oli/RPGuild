import type { ClasseFu } from './tipos'

/**
 * Merchant (Mercador; Atlas Natural Fantasy, p. 158–159). Nomes em inglês incertos (glossário). Os
 * Pontos de Comércio ficam em `../natural/`. "NP" é o SL da Skill na ficha.
 */
export const merchant: ClasseFu = {
  id: 'merchant',
  nome: 'Mercador',
  pagina: 158,
  livro: 'natural-fantasy',
  frase: 'Vive de contatos e trocas: tira o item ou o NPC certo na hora certa.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'expiration-date',
      nome: 'Data de Validade',
      maximo: 3,
      resumo:
        'Poção ou iguaria sua que só cura pode, em vez disso, causar veneno igual a metade do nível + (NP × 10) em cada criatura (dividido ao meio se forem duas ou mais).',
    },
    {
      id: 'personal-stock',
      nome: 'Estoque Pessoal',
      maximo: 3,
      resumo:
        'Quando você ou outro PJ gasta NP + 2 PI ou menos, 1 Ponto de Comércio faz o alvo ignorar o custo.',
    },
    {
      id: 'ive-heard-of-it',
      nome: 'Já Ouvi Falar',
      maximo: 3,
      resumo:
        'Quando você ou um aliado que te ouve examina criatura, item ou local, 1 Ponto de Comércio dá +(NP + 2) ao resultado.',
    },
    {
      id: 'winds-of-commerce',
      nome: 'Ventos do Comércio',
      maximo: 3,
      resumo:
        'Depois de descansar onde há comércio, recebe NP + 1 Pontos de Comércio (máximo NP + 3; começa com 2). Numa cena sem conflito, 2 pontos criam um item raro ou material (até nível × 30 z) ou um NPC local.',
    },
    {
      id: 'true-treasure',
      nome: 'Verdadeiro Tesouro',
      maximo: 3,
      resumo:
        'Uma vez por sessão, ao ajudar um NPC ou comunidade (com Ventos do Comércio), recebe NP + 1 Pontos de Comércio.',
    },
  ],
}
