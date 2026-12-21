import type { ClasseFu } from './tipos'

export const entropist: ClasseFu = {
  id: 'entropist',
  nome: 'Entropista',
  pagina: 190,
  frase: 'Puxa a energia do Cosmos, o caos além das estrelas, e distorce tempo e sorte.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'absorb-mp',
      nome: 'Absorver PM',
      maximo: 5,
      resumo: 'Depois de sofrer dano, recupera NP × 2 PM.',
    },
    {
      id: 'entropic-magic',
      nome: 'Magia Entrópica',
      maximo: 10,
      resumo:
        'Cada NP ensina um feitiço de Entropista. Os feitiços ofensivos usam AST + VON no teste de Magia.',
    },
    {
      id: 'lucky-seven',
      nome: 'Sete da Sorte',
      maximo: 1,
      resumo:
        'Seu número da sorte começa cada sessão em 7. Uma vez por cena, depois de um teste, troca um dado pelo número da sorte (mesmo um 7 num d6); o valor trocado vira o novo número da sorte.',
    },
    {
      id: 'ritual-entropism',
      nome: 'Entropismo Ritualista',
      maximo: 1,
      resumo: 'Faz rituais de entropismo. O teste de Magia usa AST + VON.',
    },
    {
      id: 'stolen-time',
      nome: 'Tempo Roubado',
      maximo: 4,
      resumo:
        'No conflito, com uma ação e até NP × 5 PM, escolhe uma opção diferente por 5 PM: deixar alguém lento, tirar o lento de alguém, dar uma ação Equipamento grátis, um inimigo lento perde 10 + NP × 5 PV, ou um aliado que ainda não agiu joga logo depois de você.',
    },
  ],
}
