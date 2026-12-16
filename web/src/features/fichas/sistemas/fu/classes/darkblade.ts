import type { ClasseFu } from './tipos'

export const darkblade: ClasseFu = {
  id: 'darkblade',
  nome: 'Darkblade',
  pagina: 204,
  frase: 'Guerreiro de passado triste que tira força da dor e das sombras.',
  beneficios: { hp: 5, martial: ['melee', 'armor'] },
  skills: [
    {
      id: 'agony',
      nome: 'Agony',
      maximo: 5,
      resumo:
        'Uma vez por turno (de qualquer um), depois de causar dano a inimigos com quem tem Bond, recupera SL × 2 HP e SL × 2 MP.',
    },
    {
      id: 'heart-of-darkness',
      nome: 'Heart of Darkness',
      maximo: 1,
      resumo:
        'Uma vez por cena, ao entrar em Crisis, cria um Bond de Hatred com uma criatura que você vê e com quem ainda não tem Bond.',
    },
    {
      id: 'shadow-strike',
      nome: 'Shadow Strike',
      maximo: 5,
      resumo:
        'Com uma ação, rola o dado atual de MIG e perde esse tanto de HP; se não cair a 0, faz um ataque livre que, se acertar, causa SL + o número rolado de dano a mais, sempre dark.',
    },
    {
      id: 'painful-lessons',
      nome: 'Painful Lessons',
      maximo: 3,
      resumo:
        'Quando outra criatura faz você perder HP, pode fazer Study nela na hora, com +SL no Check.',
    },
    {
      id: 'dark-blood',
      nome: 'Dark Blood',
      maximo: 1,
      resumo: 'Em Crisis, fica Resistant a dano dark e poison.',
    },
  ],
}
