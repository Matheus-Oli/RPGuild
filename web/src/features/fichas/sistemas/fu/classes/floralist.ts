import type { ClasseFu } from './tipos'

/**
 * Floralist (Floralista; Atlas Natural Fantasy, p. 138–147). Nomes em inglês incertos (glossário). O
 * jardim, o Relógio de Germinação e as magissementes (Seeds) ficam em `../natural/`. "NP" é o nível
 * de poder da Skill, ou seja, o SL dela na ficha.
 */
export const floralist: ClasseFu = {
  id: 'floralist',
  nome: 'Floralista',
  pagina: 138,
  livro: 'natural-fantasy',
  frase: 'Cultiva magissementes que brotam no meio do conflito e dão efeitos a cada turno.',
  beneficios: { hpOuMp: 5 },
  skills: [
    {
      id: 'tree-of-life',
      nome: 'Árvore da Vida',
      maximo: 5,
      resumo:
        'Ao tirar uma magissemente do jardim, escolhe uma criatura que você vê: se ela está em crise, recupera 5 + (NP × 5) PV.',
    },
    {
      id: 'chloromancy',
      nome: 'Cloromancia',
      maximo: 10,
      resumo:
        'Cada nível ensina um tipo de magissemente. Em conflito, sem magissemente no jardim, uma ação e 20 PM plantam uma que você conhece. Dá o jardim e o Relógio de Germinação.',
    },
    {
      id: 'graft',
      nome: 'Enxerto',
      maximo: 1,
      resumo:
        'Com uma magissemente no jardim e o Relógio de Germinação com seção preenchida, uma ação troca a magissemente por outra que você conhece (o relógio fica como está).',
    },
    {
      id: 'verdant-influence',
      nome: 'Influência Verdejante',
      maximo: 1,
      resumo:
        'Faz rituais de ritualismo e usa o ritualismo para criar, animar e controlar vegetação, pólen, esporos e toxinas (não NPCs da espécie planta).',
    },
    {
      id: 'martial-gardening',
      nome: 'Jardinagem Marcial',
      maximo: 3,
      resumo:
        'Depois de plantar com Cloromancia (não com Enxerto), faz um ataque livre ou a ação Feitiço sem gastar ação, com feitiço de custo total até 5 + (NP × 5) PM. A RA do teste conta como 0 no dano.',
    },
  ],
}
