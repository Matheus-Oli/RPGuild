import type { ClasseFu } from './tipos'

/**
 * Symbolist (Atlas High Fantasy, p. 142–147). Nomes em inglês incertos (glossário). Os Símbolos ficam
 * em `../atlas.ts`. "NP" é o nível do personagem.
 */
export const symbolist: ClasseFu = {
  id: 'symbolist',
  nome: 'Simbolista',
  pagina: 142,
  livro: 'high-fantasy',
  frase: 'Tece energia em símbolos, runas e pinturas que seguem os aliados mesmo depois da cena.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'symbolic-connection',
      nome: 'Conexão Simbólica',
      maximo: 1,
      resumo:
        'Você sempre sabe a direção exata de qualquer criatura com um símbolo seu, até 2 dias de viagem de distância.',
    },
    {
      id: 'mirage',
      nome: 'Miragem',
      maximo: 1,
      resumo: 'Faz rituais de ritualismo e também cria ilusões visuais com eles.',
    },
    {
      id: 'symbolism',
      nome: 'Simbolismo',
      maximo: 5,
      resumo:
        'Cada nível ensina dois símbolos. Pode ter até NP + 1 símbolos ativos. Com a ação Inventário e 2 PI, cria um símbolo em você, num aliado que vê ou em cada inimigo atingido por um ataque livre (que não causa dano).',
    },
    {
      id: 'magic-symbols',
      nome: 'Símbolos Mágicos',
      maximo: 3,
      resumo:
        'Um aliado com símbolo seu pode fazer a ação Feitiço para destruí-lo e lançar um feitiço que você conhece, se o custo total em PM for no máximo NP × 10 (ele ainda paga o PM).',
    },
    {
      id: 'personal-touch',
      nome: 'Toque Pessoal',
      maximo: 5,
      resumo:
        'Quando uma criatura com símbolo seu sofre dano ou recupera PV e/ou PM, ela sofre NP de dano a mais ou recupera NP PV e/ou PM.',
    },
  ],
}
