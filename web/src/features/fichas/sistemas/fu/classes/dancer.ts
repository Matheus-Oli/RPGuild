import type { ClasseFu } from './tipos'

/**
 * Dancer (Atlas High Fantasy, p. 138–141). Nomes em inglês incertos (glossário). As Danças ficam em
 * `../atlas.ts`. "NP" é o nível do personagem.
 */
export const dancer: ClasseFu = {
  id: 'dancer',
  nome: 'Dançarino',
  pagina: 138,
  livro: 'high-fantasy',
  frase: 'Treina o corpo até a dança virar magia: combatente ágil que muda de efeito a cada passo.',
  beneficios: { hpOuMp: 5 },
  skills: [
    {
      id: 'dance',
      nome: 'Dança',
      maximo: 10,
      resumo:
        'Cada nível ensina uma Dança. No seu turno, sem armadura marcial, gasta 10 PM (5 se mudar de Dança em relação ao turno anterior) para apresentar uma, sem ação, antes ou depois da sua ação e uma vez por turno.',
    },
    {
      id: 'war-dancer',
      nome: 'Dançarino de Guerra',
      maximo: 5,
      resumo:
        'Depois de apresentar uma Dança, ataques com adaga, arremesso, luta e malho causam NP a mais até o começo do seu próximo turno; com arma arcana, os feitiços ofensivos também.',
    },
    {
      id: 'follow-me',
      nome: 'Me Acompanhe',
      maximo: 1,
      resumo:
        'Ao apresentar uma Dança que dura até o seu próximo turno, gasta 10 PM: um personagem com quem você tem Laço de afeto recebe os mesmos efeitos.',
    },
    {
      id: 'frantic-tapdance',
      nome: 'Sapateado Frenético',
      maximo: 2,
      resumo:
        'Ao apresentar uma Dança que dura até o seu próximo turno, os testes opostos de acrobacia, coordenação ou velocidade ganham NP × 2 até lá.',
    },
    {
      id: 'costume-change',
      nome: 'Troca de Figurino',
      maximo: 1,
      resumo: 'Depois de apresentar uma Dança, faz a ação Equipamento sem gastar ação.',
    },
  ],
}
