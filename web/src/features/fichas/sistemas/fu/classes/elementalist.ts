import type { ClasseFu } from './tipos'

export const elementalist: ClasseFu = {
  id: 'elementalist',
  nome: 'Elementalist',
  pagina: 186,
  frase: 'Canaliza as almas da água, da terra, do fogo e do ar em feitiços devastadores.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'cataclysm',
      nome: 'Cataclysm',
      maximo: 3,
      resumo:
        'Com uma arma Arcane equipada, ao lançar um feitiço de duração instantânea, pode somar até SL × 10 MP ao custo; cada 10 MP a mais dá +5 de dano.',
    },
    {
      id: 'elemental-magic',
      nome: 'Elemental Magic',
      maximo: 10,
      resumo:
        'Cada SL ensina um feitiço de Elementalist. Os feitiços ofensivos usam INS + WLP no Magic Check.',
    },
    {
      id: 'magic-artillery',
      nome: 'Magic Artillery',
      maximo: 3,
      resumo: 'Com uma arma Arcane equipada, +SL × 2 no Magic Check dos feitiços ofensivos.',
    },
    {
      id: 'ritual-elementalism',
      nome: 'Ritual Elementalism',
      maximo: 1,
      resumo: 'Faz Rituals de Elementalism. O Magic Check usa INS + WLP.',
    },
    {
      id: 'spellblade',
      nome: 'Spellblade',
      maximo: 4,
      resumo:
        'Num feitiço ofensivo de um alvo só, com custo total até SL × 20 MP, pode lançá-lo pela arma equipada que não seja Arcane: o Magic Check usa a fórmula de Accuracy da arma e, se ela tiver DEX, soma +SL.',
    },
  ],
}
