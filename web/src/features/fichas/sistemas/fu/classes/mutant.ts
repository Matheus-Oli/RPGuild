import type { ClasseFu } from './tipos'

/**
 * Mutant (Atlas Techno Fantasy, p. 154–157). Nomes em inglês incertos (glossário). As terioformas
 * ficam em `../techno/terioformas.ts`. "SL" é o nível da Skill (o "NP" do livro).
 */
export const mutant: ClasseFu = {
  id: 'mutant',
  nome: 'Mutante',
  pagina: 154,
  livro: 'techno-fantasy',
  frase: 'Sacrifica a própria força vital para mudar o corpo e ganhar poderes monstruosos.',
  beneficios: { hp: 5 },
  skills: [
    {
      id: 'acromorphosis',
      nome: 'Acromorfose',
      maximo: 3,
      resumo:
        'Seus ataques desarmados ganham NP no teste de Precisão e causam 6 + NP × 2 de dano a mais. No início do turno em conflito, pode trocar a categoria dos ataques desarmados por outra que não seja luta (arco, arma de fogo e arremesso viram à distância), até o próximo turno.',
    },
    {
      id: 'biophagy',
      nome: 'Biofagia',
      maximo: 4,
      resumo:
        'Em crise, depois que um ataque ou feitiço ofensivo seu faz inimigos perderem PV, você recupera NP × 5 PV.',
    },
    {
      id: 'ecdysis',
      nome: 'Ecdise',
      maximo: 1,
      resumo:
        'Depois de perder PV por dano que não seja físico, gaste 10 PV para ficar Resistente ao tipo do dano sofrido, até usar o poder de novo.',
    },
    {
      id: 'genoclepsis',
      nome: 'Genoclepse',
      maximo: 2,
      resumo:
        'Ao causar dano a NPCs, descobre a espécie deles; o mestre escolhe NP terioformas que os reflitam, e você pode pagar o custo da Teriomorfose para manifestá-las, mesmo sem tê-las aprendido.',
    },
    {
      id: 'theriomorphosis',
      nome: 'Teriomorfose',
      maximo: 6,
      resumo:
        'Cada nível ensina uma terioforma. Com uma ação e um terço do PV atual (para baixo), manifesta os efeitos de até duas terioformas aprendidas, até o fim da cena (ou até Guarda, ou usar o poder de novo). Estender para a próxima cena custa 10 PM.',
    },
  ],
}
