import type { ClasseFu } from './tipos'

export const spiritist: ClasseFu = {
  id: 'spiritist',
  nome: 'Spiritist',
  pagina: 196,
  frase: 'Lida com emoção, vida e morte: cura, protege e às vezes assusta.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'healing-power',
      nome: 'Healing Power',
      maximo: 2,
      resumo:
        'Com uma arma Arcane equipada, quando um feitiço seu mira aliados, cada um recupera 3 + SL × o número de Bonds que você tem em HP, além do efeito do feitiço.',
    },
    {
      id: 'ritual-spiritism',
      nome: 'Ritual Spiritism',
      maximo: 1,
      resumo: 'Faz Rituals de Spiritism. O Magic Check usa INS + WLP.',
    },
    {
      id: 'spiritual-magic',
      nome: 'Spiritual Magic',
      maximo: 10,
      resumo:
        'Cada SL ensina um feitiço de Spiritist. Os feitiços ofensivos usam INS + WLP no Magic Check.',
    },
    {
      id: 'support-magic',
      nome: 'Support Magic',
      maximo: 1,
      resumo:
        'Com uma arma Arcane equipada, quando um feitiço seu mira aliados, um deles com quem você tem Bond soma a força do Bond no próximo Check da cena.',
    },
    {
      id: 'vismagus',
      nome: 'Vismagus',
      maximo: 1,
      resumo:
        'Sem MP para um feitiço, paga 10 + o custo total em HP. Se o feitiço fosse curar você, você não se cura.',
    },
  ],
}
