import type { ClasseFu } from './tipos'

export const elementalist: ClasseFu = {
  id: 'elementalist',
  nome: 'Elementalista',
  pagina: 186,
  frase: 'Canaliza as almas da água, da terra, do fogo e do ar em feitiços devastadores.',
  beneficios: { mp: 5, rituals: true },
  skills: [
    {
      id: 'cataclysm',
      nome: 'Cataclismo',
      maximo: 3,
      resumo:
        'Com uma arma arcana equipada, ao lançar um feitiço de duração instantânea, pode somar até NP × 10 PM ao custo; cada 10 PM a mais dá +5 de dano.',
    },
    {
      id: 'elemental-magic',
      nome: 'Magia Elemental',
      maximo: 10,
      resumo:
        'Cada NP ensina um feitiço de Elementalista. Os feitiços ofensivos usam AST + VON no teste de Magia.',
    },
    {
      id: 'magic-artillery',
      nome: 'Artilharia Mágica',
      maximo: 3,
      resumo: 'Com uma arma arcana equipada, +NP × 2 no teste de Magia dos feitiços ofensivos.',
    },
    {
      id: 'ritual-elementalism',
      nome: 'Elementalismo Ritualista',
      maximo: 1,
      resumo: 'Faz rituais de elementalismo. O teste de Magia usa AST + VON.',
    },
    {
      id: 'spellblade',
      nome: 'Lâmina Mágica',
      maximo: 4,
      resumo:
        'Num feitiço ofensivo de um alvo só, com custo total até NP × 20 PM, pode lançá-lo pela arma equipada que não seja arcana: o teste de Magia usa a fórmula de Precisão da arma e, se ela tiver DES, soma +NP.',
    },
  ],
}
