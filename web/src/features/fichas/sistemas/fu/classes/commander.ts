import type { ClasseFu } from './tipos'

/**
 * Commander (Atlas High Fantasy, p. 136–137). Os nomes em inglês das Skills são os mais prováveis a
 * partir da edição brasileira (termos de xadrez) e estão marcados como incertos no glossário. "NP"
 * é o nível do personagem.
 */
export const commander: ClasseFu = {
  id: 'commander',
  nome: 'Comandante',
  pagina: 136,
  livro: 'high-fantasy',
  frase: 'Lidera os aliados na batalha: a força do comandante é a dos que lutam ao lado dele.',
  beneficios: { hp: 5, martial: ['melee', 'ranged'] },
  skills: [
    {
      id: 'cavalry-charge',
      nome: 'Carga de Cavalaria',
      maximo: 5,
      resumo:
        'Com uma ação e 10 PM, um aliado que ouve você faz já um ataque livre com a arma equipada (ou um ataque básico, se for NPC). Ele soma seu NP na Precisão, mas conta a RA como 0 no dano.',
    },
    {
      id: 'devastating-carriage',
      nome: 'Carruagem Devastadora',
      maximo: 1,
      resumo:
        'Depois de Decreto do Bispo, Carga de Cavalaria ou Roque do Rei, outro PJ que ouve você e ainda não agiu na rodada joga o turno dele logo em seguida ao seu.',
    },
    {
      id: 'bishops-decree',
      nome: 'Decreto do Bispo',
      maximo: 5,
      resumo:
        'Com uma ação e 10 PM, escolha um efeito para todos na cena, aliados e inimigos: todos os custos de PM dobram, ou toda fonte de dano causa NP × 3 de dano a mais.',
    },
    {
      id: 'queens-gambit',
      nome: 'Gambito da Dama',
      maximo: 6,
      resumo:
        'Com uma ação, um ataque livre com a arma equipada (RA 0 no dano). Depois, ou usa de graça Decreto do Bispo, Carga de Cavalaria ou Roque do Rei (pagando o PM), ou um aliado que ouve você recupera 5 + NP × 5 PV.',
    },
    {
      id: 'kings-castle',
      nome: 'Roque do Rei',
      maximo: 4,
      resumo:
        'Com uma ação e 10 PM, até o começo do seu próximo turno: ninguém recupera PV nem PM, ou todo efeito que restaura PM restaura NP × 5 a mais. Vale para aliados e inimigos.',
    },
  ],
}
