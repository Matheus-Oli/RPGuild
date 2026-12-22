import type { ClasseFu } from './tipos'

/**
 * Chanter (Virtuoso, na edição brasileira; Atlas High Fantasy, p. 148–151). Nomes em inglês
 * incertos (glossário). Os Versos (volumes, escalas e tons) ficam em `../atlas.ts`. "NP" é o nível
 * do personagem.
 */
export const chanter: ClasseFu = {
  id: 'chanter',
  nome: 'Virtuoso',
  pagina: 148,
  livro: 'high-fantasy',
  frase: 'Tece música e canto em magia: apoia os aliados e vira a cena com versos.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'sound-barrier',
      nome: 'Barreira Sonora',
      maximo: 5,
      resumo:
        'Depois de cantar um verso em volume médio ou forte, o dano físico que você sofre até o começo do seu próximo turno cai NP (antes das afinidades).',
    },
    {
      id: 'sirens-song',
      nome: 'Canto da Sereia',
      maximo: 1,
      resumo: 'Faz rituais de ritualismo e também cria ilusões sonoras com eles.',
    },
    {
      id: 'harmony',
      nome: 'Harmonia',
      maximo: 3,
      resumo:
        'Depois de afetar inimigos com um verso (com arma arcana), escolha até o começo do seu próximo turno: os aliados causam NP a mais nesses inimigos, ou você recupera NP PM a cada dano que eles sofrerem.',
    },
    {
      id: 'magichant',
      nome: 'Magicanto',
      maximo: 10,
      resumo:
        'Uma ação por turno de conflito, com PM variável, para cantar um verso (volume + escala + tom). O primeiro nível ensina os 3 volumes, uma escala e um tom; cada nível seguinte, mais uma escala ou um tom.',
    },
    {
      id: 'vibrato',
      nome: 'Vibrato',
      maximo: 1,
      resumo:
        'Depois de cantar um verso em volume fraco ou médio, faz um ataque livre com a arma equipada (RA 0 no dano).',
    },
  ],
}
