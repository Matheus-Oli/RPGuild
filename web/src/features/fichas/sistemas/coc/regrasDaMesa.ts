import { useOpcoesDeRegras, type OpcoesDeRegras } from '@/lib/api/campanhas'

/**
 * As regras opcionais do Call of Cthulhu nas Regras da mesa: chaves em `ruleOptions.optionalRules`
 * (presente = ligada). Campanha nova já vem com gastar e recuperar Sorte (a API põe); as outras
 * começam desligadas. A API só impõe o gastar Sorte; o resto quem aplica é a ficha.
 */
export const REGRA = {
  /** Gastar Sorte para mudar o resultado de um teste (p. 99). */
  gastarSorte: 'coc.spendLuck',
  /** A verificação de melhoria da Sorte na fase de desenvolvimento (p. 99). */
  recuperarSorte: 'coc.recoverLuck',
  /** Nenhuma perícia passa de 75 na criação (p. 48). */
  limiteDePericia: 'coc.skillCap75',
  /** Com o Mythos acima da Sanidade, toda perda de Sanidade cai pela metade, para sempre (p. 169). */
  calejado: 'coc.mythosHardened',
  /** Gastar Sorte para continuar consciente depois de uma lesão grave: 1, 2, 4, 8... (p. 125). */
  sorteConsciente: 'coc.luckConscious',
  /** Os dois falham no Lutar (luta contra luta): os dois se acertam e rolam dano (p. 125–126). */
  lutaSemVencedor: 'coc.fightingBothHit',
} as const
export type RegraOpcional = (typeof REGRA)[keyof typeof REGRA]

/**
 * Como gerar as características na criação (p. 47–48). Fica em `optionalRules` como
 * `coc.chars.<id>`; sem nenhuma, é a rolagem padrão.
 */
export const FORMAS_DE_GERAR = [
  { id: 'roll', rotulo: 'Rolar', dica: 'O padrão: o servidor rola tudo uma vez só.' },
  {
    id: 'arrange',
    rotulo: 'Rolar e distribuir',
    dica: 'Opção 3 do livro: o servidor rola cinco 3D6 e três 2D6+6, e o jogador escolhe onde vai cada resultado.',
  },
  {
    id: 'pointBuy',
    rotulo: 'Comprar pontos',
    dica: 'Opção 4 do livro: 460 pontos divididos entre as oito, de 15 a 90 cada.',
  },
  {
    id: 'quick',
    rotulo: 'Valores prontos',
    dica: 'Opção 5 do livro (tiro rápido): 40, 50, 50, 50, 60, 60, 70 e 80, onde o jogador quiser. A Sorte continua rolada.',
  },
] as const
export type FormaDeGerar = (typeof FORMAS_DE_GERAR)[number]['id']

const PREFIXO_DA_FORMA = 'coc.chars.'

export const temRegra = (opcoes: Pick<OpcoesDeRegras, 'optionalRules'>, regra: RegraOpcional) =>
  opcoes.optionalRules.includes(regra)

export function formaDeGerar(opcoes: Pick<OpcoesDeRegras, 'optionalRules'>): FormaDeGerar {
  const chave = opcoes.optionalRules.find((r) => r.startsWith(PREFIXO_DA_FORMA))
  const id = chave?.slice(PREFIXO_DA_FORMA.length)
  return FORMAS_DE_GERAR.find((f) => f.id === id)?.id ?? 'roll'
}

/** A lista de regras com a forma de gerar trocada (a padrão não grava nada). */
export const comFormaDeGerar = (regras: string[], forma: FormaDeGerar) => [
  ...regras.filter((r) => !r.startsWith(PREFIXO_DA_FORMA)),
  ...(forma === 'roll' ? [] : [`${PREFIXO_DA_FORMA}${forma}`]),
]

/** As regras do Call of Cthulhu da campanha, sempre vivas. */
export function useRegrasDoCoc(campanhaId: string, inicial?: OpcoesDeRegras) {
  const opcoes = useOpcoesDeRegras(campanhaId, inicial)
  return {
    opcoes,
    tem: (regra: RegraOpcional) => temRegra(opcoes, regra),
    forma: formaDeGerar(opcoes),
    /** A fase de desenvolvimento aberta pelo mestre (o id), ou null. */
    fase: opcoes.developmentPhase ?? null,
  }
}
