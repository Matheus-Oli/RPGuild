import type { ClasseFu } from './tipos'

/**
 * Symbolist (Atlas High Fantasy, p. 142–147). Nomes em inglês incertos (glossário). Os Símbolos ficam
 * em `../atlas.ts`. "NP" é o nível do personagem.
 */
export const symbolist: ClasseFu = {
  id: 'symbolist',
  nome: 'Symbolist',
  pagina: 142,
  livro: 'high-fantasy',
  frase: 'Tece energia em símbolos, runas e pinturas que seguem os aliados mesmo depois da cena.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'symbolic-connection',
      nome: 'Symbolic Connection',
      maximo: 1,
      resumo:
        'Você sempre sabe a direção exata de qualquer criatura com um símbolo seu, até 2 dias de viagem de distância.',
    },
    {
      id: 'mirage',
      nome: 'Mirage',
      maximo: 1,
      resumo: 'Faz Rituals de Ritualism e também cria ilusões visuais com eles.',
    },
    {
      id: 'symbolism',
      nome: 'Symbolism',
      maximo: 5,
      resumo:
        'Cada nível ensina dois símbolos. Pode ter até NP + 1 símbolos ativos. Com a ação Inventory e 2 IP, cria um símbolo em você, num aliado que vê ou em cada inimigo atingido por um ataque livre (que não causa dano).',
    },
    {
      id: 'magic-symbols',
      nome: 'Magic Symbols',
      maximo: 3,
      resumo:
        'Um aliado com símbolo seu pode fazer a ação Spell para destruí-lo e lançar um feitiço que você conhece, se o custo total em MP for no máximo NP × 10 (ele ainda paga o MP).',
    },
    {
      id: 'personal-touch',
      nome: 'Personal Touch',
      maximo: 5,
      resumo:
        'Quando uma criatura com símbolo seu sofre dano ou recupera HP e/ou MP, ela sofre NP de dano a mais ou recupera NP HP e/ou MP.',
    },
  ],
}
