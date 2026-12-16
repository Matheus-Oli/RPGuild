import type { ClasseFu } from './tipos'

export const loremaster: ClasseFu = {
  id: 'loremaster',
  nome: 'Loremaster',
  pagina: 194,
  frase: 'Faminto por descobertas: acredita que saber é poder e ama um bom mistério.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'flash-of-insight',
      nome: 'Flash of Insight',
      maximo: 3,
      resumo:
        'Ao tirar 13 ou mais num Check para investigar uma criatura, item ou lugar (inclusive Study), faz até SL perguntas ao mestre sobre o assunto, agora ou depois. Uma vez por alvo.',
    },
    {
      id: 'focused',
      nome: 'Focused',
      maximo: 5,
      resumo: '+SL × 3 MP máximos. Nos Open Checks de INS + INS, +SL no resultado.',
    },
    {
      id: 'knowledge-is-power',
      nome: 'Knowledge Is Power',
      maximo: 1,
      resumo: 'Nos Accuracy Checks, pode trocar um dos dois atributos por INS.',
    },
    {
      id: 'quick-assessment',
      nome: 'Quick Assessment',
      maximo: 6,
      resumo:
        'No começo do conflito, gasta até SL × 5 MP; a cada 5 MP, o mestre revela um Trait de uma criatura que você vê ou a Affinity dela a um tipo de dano que você escolher.',
    },
    {
      id: 'trained-memory',
      nome: 'Trained Memory',
      maximo: 1,
      resumo:
        'Lembra em detalhe de qualquer cena da última semana e pode reexaminá-la na memória (Flash of Insight também vale nessas lembranças).',
    },
  ],
}
