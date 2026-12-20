import type { ClasseFu } from './tipos'

/**
 * Commander (Atlas High Fantasy, p. 136–137). Os nomes em inglês das Skills são os mais prováveis a
 * partir da edição brasileira (termos de xadrez) e estão marcados como incertos no glossário. "NP"
 * é o nível do personagem.
 */
export const commander: ClasseFu = {
  id: 'commander',
  nome: 'Commander',
  pagina: 136,
  livro: 'high-fantasy',
  frase: 'Lidera os aliados na batalha: a força do comandante é a dos que lutam ao lado dele.',
  beneficios: { hp: 5, martial: ['melee', 'ranged'] },
  skills: [
    {
      id: 'cavalry-charge',
      nome: 'Cavalry Charge',
      maximo: 5,
      resumo:
        'Com uma ação e 10 MP, um aliado que ouve você faz já um ataque livre com a arma equipada (ou um ataque básico, se for NPC). Ele soma seu NP na Accuracy, mas conta a HR como 0 no dano.',
    },
    {
      id: 'devastating-carriage',
      nome: 'Devastating Carriage',
      maximo: 1,
      resumo:
        'Depois de Bishop’s Decree, Cavalry Charge ou King’s Castle, outro PJ que ouve você e ainda não agiu na rodada joga o turno dele logo em seguida ao seu.',
    },
    {
      id: 'bishops-decree',
      nome: 'Bishop’s Decree',
      maximo: 5,
      resumo:
        'Com uma ação e 10 MP, escolha um efeito para todos na cena, aliados e inimigos: todos os custos de MP dobram, ou toda fonte de dano causa NP × 3 de dano a mais.',
    },
    {
      id: 'queens-gambit',
      nome: 'Queen’s Gambit',
      maximo: 6,
      resumo:
        'Com uma ação, um ataque livre com a arma equipada (HR 0 no dano). Depois, ou usa de graça Bishop’s Decree, Cavalry Charge ou King’s Castle (pagando o MP), ou um aliado que ouve você recupera 5 + NP × 5 HP.',
    },
    {
      id: 'kings-castle',
      nome: 'King’s Castle',
      maximo: 4,
      resumo:
        'Com uma ação e 10 MP, até o começo do seu próximo turno: ninguém recupera HP nem MP, ou todo efeito que restaura MP restaura NP × 5 a mais. Vale para aliados e inimigos.',
    },
  ],
}
