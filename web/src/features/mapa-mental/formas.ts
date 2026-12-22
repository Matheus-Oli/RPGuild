/**
 * As formas do quadro. `pontos`: os cantos num quadrado de 100 (sem eles, é o círculo). `largura`: quanto
 * dela o texto ocupa. `vezes`: quantas vezes a altura do texto cabe na forma, para ele nunca sair dela.
 */
export const FORMAS = [
  {
    chave: 'retangulo',
    nome: 'Retângulo',
    pontos: '0,0 100,0 100,100 0,100',
    largura: 100,
    vezes: 1,
  },
  { chave: 'circulo', nome: 'Círculo', pontos: null, largura: 70, vezes: 2 },
  { chave: 'losango', nome: 'Losango', pontos: '50,0 100,50 50,100 0,50', largura: 50, vezes: 2 },
  { chave: 'triangulo', nome: 'Triângulo', pontos: '50,0 100,100 0,100', largura: 50, vezes: 2 },
  {
    chave: 'hexagono',
    nome: 'Hexágono',
    pontos: '20,0 80,0 100,50 80,100 20,100 0,50',
    largura: 72,
    vezes: 1,
  },
  {
    chave: 'estrela',
    nome: 'Estrela',
    pontos: '50,0 63,36 100,38 71,61 81,98 50,77 19,98 29,61 0,38 37,36',
    largura: 44,
    vezes: 3,
  },
] as const

export type Forma = (typeof FORMAS)[number]
export type ChaveDaForma = Forma['chave']

/** Uma forma que este site ainda não conhece aparece como retângulo. */
export const formaDe = (chave: string | null): Forma =>
  FORMAS.find((f) => f.chave === chave) ?? FORMAS[0]
