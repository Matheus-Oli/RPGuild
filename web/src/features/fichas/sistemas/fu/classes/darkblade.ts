import type { ClasseFu } from './tipos'

export const darkblade: ClasseFu = {
  id: 'darkblade',
  nome: 'Guerreiro Sombrio',
  pagina: 204,
  frase: 'Guerreiro de passado triste que tira força da dor e das sombras.',
  beneficios: { hp: 5, martial: ['melee', 'armor'] },
  skills: [
    {
      id: 'agony',
      nome: 'Agonia',
      maximo: 5,
      resumo:
        'Uma vez por turno (de qualquer um), depois de causar dano a inimigos com quem tem Laço, recupera NP × 2 PV e NP × 2 PM.',
    },
    {
      id: 'heart-of-darkness',
      nome: 'Coração da Escuridão',
      maximo: 1,
      resumo:
        'Uma vez por cena, ao entrar em crise, cria um Laço de ódio com uma criatura que você vê e com quem ainda não tem Laço.',
    },
    {
      id: 'shadow-strike',
      nome: 'Golpe das Sombras',
      maximo: 5,
      resumo:
        'Com uma ação, rola o dado atual de VIG e perde esse tanto de PV; se não cair a 0, faz um ataque livre que, se acertar, causa NP + o número rolado de dano a mais, sempre trevas.',
    },
    {
      id: 'painful-lessons',
      nome: 'Lição Dolorosa',
      maximo: 3,
      resumo:
        'Quando outra criatura faz você perder PV, pode fazer Estudo nela na hora, com +NP no teste.',
    },
    {
      id: 'dark-blood',
      nome: 'Sangue das Trevas',
      maximo: 1,
      resumo: 'Em crise, fica Resistente a dano de trevas e veneno.',
    },
  ],
}
