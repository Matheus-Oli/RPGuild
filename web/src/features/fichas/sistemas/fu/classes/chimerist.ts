import type { ClasseFu } from './tipos'

export const chimerist: ClasseFu = {
  id: 'chimerist',
  nome: 'Chimerist',
  pagina: 218,
  frase: 'Tira poder das almas de feras e monstros e imita a magia deles.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'consume',
      nome: 'Consume',
      maximo: 5,
      resumo:
        'Com Dagger, Arcane ou Flail equipada, ao causar dano com um feitiço, recupera SL × 2 MP.',
    },
    {
      id: 'spell-mimic',
      nome: 'Spell Mimic',
      maximo: 10,
      resumo:
        'Aprende feitiços que vê fera, monstro ou planta lançar (anote a espécie), até SL + 2 feitiços. No primeiro SL, escolhe INS + WLP ou MIG + WLP para o Magic Check dos ofensivos.',
    },
    {
      id: 'feral-speech',
      nome: 'Feral Speech',
      maximo: 1,
      resumo: 'Conversa com criaturas das espécies fera, monstro e planta.',
    },
    {
      id: 'pathogenesis',
      nome: 'Pathogenesis',
      maximo: 1,
      resumo:
        'Ao causar dano com um feitiço de Chimerist, os alvos da mesma espécie da criatura de quem você o aprendeu ficam Poisoned.',
    },
    {
      id: 'ritual-chimerism',
      nome: 'Ritual Chimerism',
      maximo: 1,
      resumo:
        'Faz Rituals de Chimerism. Ao pegar, escolhe INS + WLP ou MIG + WLP para o Magic Check deles.',
    },
  ],
}
