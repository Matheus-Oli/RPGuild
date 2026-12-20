import type { ClasseFu } from './tipos'

/**
 * Mutant (Atlas Techno Fantasy, p. 154–157). Nomes em inglês incertos (glossário). As terioformas
 * ficam em `../techno/terioformas.ts`. "SL" é o nível da Skill (o "NP" do livro).
 */
export const mutant: ClasseFu = {
  id: 'mutant',
  nome: 'Mutant',
  pagina: 154,
  livro: 'techno-fantasy',
  frase: 'Sacrifica a própria força vital para mudar o corpo e ganhar poderes monstruosos.',
  beneficios: { hp: 5 },
  skills: [
    {
      id: 'acromorphosis',
      nome: 'Acromorphosis',
      maximo: 3,
      resumo:
        'Seus ataques desarmados ganham SL no Accuracy Check e causam 6 + SL × 2 de dano a mais. No início do turno em conflito, pode trocar a categoria dos ataques desarmados por outra que não seja luta (arco, arma de fogo e arremesso viram à distância), até o próximo turno.',
    },
    {
      id: 'biophagy',
      nome: 'Biophagy',
      maximo: 4,
      resumo:
        'Em Crisis, depois que um ataque ou feitiço ofensivo seu faz inimigos perderem HP, você recupera SL × 5 HP.',
    },
    {
      id: 'ecdysis',
      nome: 'Ecdysis',
      maximo: 1,
      resumo:
        'Depois de perder HP por dano que não seja físico, gaste 10 HP para ficar Resistant ao tipo do dano sofrido, até usar o poder de novo.',
    },
    {
      id: 'genoclepsis',
      nome: 'Genoclepsis',
      maximo: 2,
      resumo:
        'Ao causar dano a NPCs, descobre a espécie deles; o mestre escolhe SL terioformas que os reflitam, e você pode pagar o custo da Theriomorphosis para manifestá-las, mesmo sem tê-las aprendido.',
    },
    {
      id: 'theriomorphosis',
      nome: 'Theriomorphosis',
      maximo: 6,
      resumo:
        'Cada nível ensina uma terioforma. Com uma ação e um terço do HP atual (para baixo), manifesta os efeitos de até duas terioformas aprendidas, até o fim da cena (ou até Guard, ou usar o poder de novo). Estender para a próxima cena custa 10 MP.',
    },
  ],
}
