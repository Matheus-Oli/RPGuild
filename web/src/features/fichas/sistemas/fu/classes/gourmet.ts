import type { ClasseFu } from './tipos'

/**
 * Gourmet (Atlas Natural Fantasy, p. 148–153). Nomes em inglês incertos (glossário). Ingredientes,
 * sabores e iguarias ficam em `../natural/`. "NP" é o SL da Skill na ficha.
 */
export const gourmet: ClasseFu = {
  id: 'gourmet',
  nome: 'Gourmet',
  pagina: 148,
  livro: 'natural-fantasy',
  frase: 'Combina ingredientes e sabores em iguarias cujos efeitos o próprio personagem descobre.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'traveling-cook',
      nome: 'Cozinheiro Viajante',
      maximo: 3,
      resumo: 'Depois de cada rolagem de viagem, com Culinária, recebe NP × 2 ingredientes.',
    },
    {
      id: 'cooking',
      nome: 'Culinária',
      maximo: 5,
      resumo:
        'Ao descansar num assentamento, recebe NP ingredientes. Uma ação combina 2 ou 3 ingredientes numa iguaria: aplica em você e num aliado, ou faz um ataque livre que não causa dano e aplica a iguaria em cada inimigo atingido. Guarda até 10 + (NP × 5) ingredientes.',
    },
    {
      id: 'made-with-love',
      nome: 'Feito com Amor',
      maximo: 3,
      resumo:
        'Ao usar Culinária em você ou num aliado, gasta até NP × 10 PM: a cada 10 PM, a iguaria vale para mais um aliado que você vê.',
    },
    {
      id: 'fork-and-knife',
      nome: 'Garfo e Faca',
      maximo: 1,
      resumo:
        'Culinária com ataque livre e só 2 ingredientes: o ataque também causa dano normal, com RA 0 no dano.',
    },
    {
      id: 'salt-and-pepper',
      nome: 'Sal e Pimenta',
      maximo: 1,
      resumo: 'Ao preparar uma iguaria, gasta 2 PI para mudar o sabor de um ingrediente.',
    },
  ],
}
