import type { ClasseFu } from './tipos'

export const spiritist: ClasseFu = {
  id: 'spiritist',
  nome: 'Espiritualista',
  pagina: 196,
  frase: 'Lida com emoção, vida e morte: cura, protege e às vezes assusta.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'healing-power',
      nome: 'Poder Curativo',
      maximo: 2,
      resumo:
        'Com uma arma arcana equipada, quando um feitiço seu mira aliados, cada um recupera 3 + NP × o número de Laços que você tem em PV, além do efeito do feitiço.',
    },
    {
      id: 'ritual-spiritism',
      nome: 'Espiritualismo Ritualista',
      maximo: 1,
      resumo: 'Faz rituais de espiritualismo. O teste de Magia usa AST + VON.',
    },
    {
      id: 'spiritual-magic',
      nome: 'Magia Espiritual',
      maximo: 10,
      resumo:
        'Cada NP ensina um feitiço de Espiritualista. Os feitiços ofensivos usam AST + VON no teste de Magia.',
    },
    {
      id: 'support-magic',
      nome: 'Magia de Suporte',
      maximo: 1,
      resumo:
        'Com uma arma arcana equipada, quando um feitiço seu mira aliados, um deles com quem você tem Laço soma a força do Laço no próximo teste da cena.',
    },
    {
      id: 'vismagus',
      nome: 'Vismagus',
      maximo: 1,
      resumo:
        'Sem PM para um feitiço, paga 10 + o custo total em PV. Se o feitiço fosse curar você, você não se cura.',
    },
  ],
}
