import type { ClasseFu } from './tipos'

export const chimerist: ClasseFu = {
  id: 'chimerist',
  nome: 'Quimerista',
  pagina: 218,
  frase: 'Tira poder das almas de feras e monstros e imita a magia deles.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'consume',
      nome: 'Consumir',
      maximo: 5,
      resumo:
        'Com adaga, arcana ou malho equipada, ao causar dano com um feitiço, recupera NP × 2 PM.',
    },
    {
      id: 'spell-mimic',
      nome: 'Imitação Mágica',
      maximo: 10,
      resumo:
        'Aprende feitiços que vê fera, monstro ou planta lançar (anote a espécie), até NP + 2 feitiços. No primeiro NP, escolhe AST + VON ou VIG + VON para o teste de Magia dos ofensivos.',
    },
    {
      id: 'feral-speech',
      nome: 'Língua das Feras',
      maximo: 1,
      resumo: 'Conversa com criaturas das espécies fera, monstro e planta.',
    },
    {
      id: 'pathogenesis',
      nome: 'Patogênese',
      maximo: 1,
      resumo:
        'Ao causar dano com um feitiço de Quimerista, os alvos da mesma espécie da criatura de quem você o aprendeu ficam envenenados.',
    },
    {
      id: 'ritual-chimerism',
      nome: 'Quimerismo Ritualista',
      maximo: 1,
      resumo:
        'Faz rituais de quimerismo. Ao pegar, escolhe AST + VON ou VIG + VON para o teste de Magia deles.',
    },
  ],
}
