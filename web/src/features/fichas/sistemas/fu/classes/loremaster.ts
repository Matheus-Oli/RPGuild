import type { ClasseFu } from './tipos'

export const loremaster: ClasseFu = {
  id: 'loremaster',
  nome: 'Erudito',
  pagina: 194,
  frase: 'Faminto por descobertas: acredita que saber é poder e ama um bom mistério.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'flash-of-insight',
      nome: 'Lampejo de Saber',
      maximo: 3,
      resumo:
        'Ao tirar 13 ou mais num teste para investigar uma criatura, item ou lugar (inclusive Estudo), faz até NP perguntas ao mestre sobre o assunto, agora ou depois. Uma vez por alvo.',
    },
    {
      id: 'focused',
      nome: 'Concentrado',
      maximo: 5,
      resumo: '+NP × 3 PM máximos. Nos testes abertos de AST + AST, +NP no resultado.',
    },
    {
      id: 'knowledge-is-power',
      nome: 'Conhecimento é Poder',
      maximo: 1,
      resumo: 'Nos testes de Precisão, pode trocar um dos dois atributos por AST.',
    },
    {
      id: 'quick-assessment',
      nome: 'Análise Rápida',
      maximo: 6,
      resumo:
        'No começo do conflito, gasta até NP × 5 PM; a cada 5 PM, o mestre revela um Traço de uma criatura que você vê ou a afinidade dela a um tipo de dano que você escolher.',
    },
    {
      id: 'trained-memory',
      nome: 'Memória Treinada',
      maximo: 1,
      resumo:
        'Lembra em detalhe de qualquer cena da última semana e pode reexaminá-la na memória (Lampejo de Saber também vale nessas lembranças).',
    },
  ],
}
