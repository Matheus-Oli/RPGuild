import type { ClasseFu } from './tipos'

export const entropist: ClasseFu = {
  id: 'entropist',
  nome: 'Entropist',
  pagina: 190,
  frase: 'Puxa a energia do Cosmos, o caos além das estrelas, e distorce tempo e sorte.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'absorb-mp',
      nome: 'Absorb MP',
      maximo: 5,
      resumo: 'Depois de sofrer dano, recupera SL × 2 MP.',
    },
    {
      id: 'entropic-magic',
      nome: 'Entropic Magic',
      maximo: 10,
      resumo:
        'Cada SL ensina um feitiço de Entropist. Os feitiços ofensivos usam INS + WLP no Magic Check.',
    },
    {
      id: 'lucky-seven',
      nome: 'Lucky Seven',
      maximo: 1,
      resumo:
        'Seu número da sorte começa cada sessão em 7. Uma vez por cena, depois de um Check, troca um dado pelo número da sorte (mesmo um 7 num d6); o valor trocado vira o novo número da sorte.',
    },
    {
      id: 'ritual-entropism',
      nome: 'Ritual Entropism',
      maximo: 1,
      resumo: 'Faz Rituals de Entropism. O Magic Check usa INS + WLP.',
    },
    {
      id: 'stolen-time',
      nome: 'Stolen Time',
      maximo: 4,
      resumo:
        'No conflito, com uma ação e até SL × 5 MP, escolhe uma opção diferente por 5 MP: deixar alguém Slow, tirar o Slow de alguém, dar uma ação Equipment grátis, um inimigo Slow perde 10 + SL × 5 HP, ou um aliado que ainda não agiu joga logo depois de você.',
    },
  ],
}
