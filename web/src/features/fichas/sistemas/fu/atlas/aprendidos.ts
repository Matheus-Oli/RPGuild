import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Status, TipoAprendido } from '../dados'
import { DONS } from '../techno/dons'
import { TERIOFORMAS } from '../techno/terioformas'

/**
 * O que as classes do Atlas High Fantasy ensinam: Danças (Dancer, p. 140–141), Símbolos
 * (Symbolist, p. 143–147) e Versos (Chanter, p. 149–151: volumes, escalas e tons). Nomes em inglês
 * incertos (glossário); resumos nossos. "NP" é o nível do personagem.
 */

export interface Aprendivel {
  id: string
  nome: string
  resumo: string
}

export interface Danca extends Aprendivel {
  /** `turno` = vale até o começo do seu próximo turno; `instantanea` = resolve na hora. */
  duracao: 'turno' | 'instantanea'
}

export const DANCAS: Danca[] = [
  {
    id: 'angel',
    nome: 'Dança do Anjo',
    duracao: 'turno',
    resumo:
      'Escolha: Resistente a dano de luz, ou todo o dano dos seus ataques e feitiços vira luz.',
  },
  {
    id: 'banshee',
    nome: 'Dança da Banshee',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está lento fica abalado na hora.',
  },
  {
    id: 'phoenix',
    nome: 'Dança da Fênix',
    duracao: 'turno',
    resumo:
      'Escolha: Resistente a dano de fogo, ou todo o dano dos seus ataques e feitiços vira fogo.',
  },
  {
    id: 'golem',
    nome: 'Dança do Golem',
    duracao: 'turno',
    resumo:
      'Escolha: Resistente a dano de raio, ou todo o dano dos seus ataques e feitiços vira raio.',
  },
  {
    id: 'griffin',
    nome: 'Dança do Grifo',
    duracao: 'turno',
    resumo: 'Escolha: Resistente a dano de ar, ou todo o dano dos seus ataques e feitiços vira ar.',
  },
  {
    id: 'hydra',
    nome: 'Dança da Hidra',
    duracao: 'turno',
    resumo: 'Depois de sofrer dano, escolha: recupera 5 PV ou recupera 5 PM.',
  },
  {
    id: 'yeti',
    nome: 'Dança do Ieti',
    duracao: 'turno',
    resumo:
      'Escolha: Resistente a dano de gelo, ou todo o dano dos seus ataques e feitiços vira gelo.',
  },
  {
    id: 'kraken',
    nome: 'Dança do Kraken',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está atordoado fica lento na hora.',
  },
  {
    id: 'lion',
    nome: 'Dança do Leão',
    duracao: 'instantanea',
    resumo: 'Você se livra de uma condição à sua escolha.',
  },
  {
    id: 'maenad',
    nome: 'Dança da Mênade',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você perde PM igual ao seu dado atual de DES.',
  },
  {
    id: 'myrmidon',
    nome: 'Dança do Mirmidão',
    duracao: 'turno',
    resumo:
      'Escolha: Resistente a dano de terra, ou todo o dano dos seus ataques e feitiços vira terra.',
  },
  {
    id: 'bat',
    nome: 'Dança do Morcego',
    duracao: 'turno',
    resumo:
      'Escolha: Resistente a dano de trevas, ou todo o dano dos seus ataques e feitiços vira trevas.',
  },
  {
    id: 'ouroboros',
    nome: 'Dança do Ouroboros',
    duracao: 'instantanea',
    resumo: 'Um aliado que você vê e que ainda não jogou na rodada age logo depois de você.',
  },
  {
    id: 'peacock',
    nome: 'Dança do Pavão',
    duracao: 'instantanea',
    resumo:
      'Uma criatura que vê você, no próximo ataque ou feitiço ofensivo da cena, precisa incluir você entre os alvos, se possível.',
  },
  {
    id: 'nightmare',
    nome: 'Dança do Pesadelo',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está abalado fica fraco na hora.',
  },
  {
    id: 'satyr',
    nome: 'Dança do Sátiro',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está fraco fica atordoado na hora.',
  },
  {
    id: 'unicorn',
    nome: 'Dança do Unicórnio',
    duracao: 'instantanea',
    resumo:
      'Um aliado que vê você e tem Laço com você: os dois recuperam PV igual ao seu dado atual de DES (+5 no nível 20, +10 no 40).',
  },
]

export interface SimboloDoAtlas extends Aprendivel {
  /** A escolha que o símbolo pede ao ser criado (aviso na tela). */
  escolha?: string
}

export const SIMBOLOS: SimboloDoAtlas[] = [
  {
    id: 'bonds',
    nome: 'Símbolo das Amarras',
    resumo:
      'Os dados atuais dos atributos da criatura nunca passam dos dados base (não encerra efeitos, mas impede que eles aumentem os atributos).',
  },
  {
    id: 'growth',
    nome: 'Símbolo do Crescimento',
    resumo:
      'Feitiços da criatura com “até três criaturas” de alvo passam a ter “até quatro” (o PM do quarto alvo continua sendo pago).',
  },
  {
    id: 'creation',
    nome: 'Símbolo da Criação',
    resumo: 'Ao precisar gastar PI em conflito, a criatura destrói o símbolo para não gastar.',
  },
  {
    id: 'despair',
    nome: 'Símbolo do Desespero',
    resumo: 'Em conflito, a criatura recupera só a metade do PV e do PM que recuperaria.',
  },
  {
    id: 'destiny',
    nome: 'Símbolo do Destino',
    resumo:
      'Depois que a criatura rola um teste, você pode gastar 1 Ponto de Fabula para ela rolar os dois dados de novo (uma vez por teste, e não em sucesso crítico nem falha crítica).',
  },
  {
    id: 'elements',
    nome: 'Símbolo dos Elementos',
    escolha: 'um tipo de dano (ar, fogo, gelo, luz, raio, terra, trevas ou veneno)',
    resumo:
      'Quando a criatura causa dano e você a vê, pode gastar PM igual a um terço do dano total para transformar tudo em dano do tipo escolhido.',
  },
  {
    id: 'sorcery',
    nome: 'Símbolo da Feitiçaria',
    resumo:
      'O custo total em PM dos feitiços que têm a criatura como alvo cai 5 (mínimo 5), cumulativo por alvo com o símbolo.',
  },
  {
    id: 'flow',
    nome: 'Símbolo do Fluxo',
    escolha:
      'uma condição (abalado, atordoado, lento ou fraco) e se dá imunidade ou tira a imunidade',
    resumo:
      'A criatura fica imune à condição escolhida, ou perde a imunidade a ela e não a recupera.',
  },
  {
    id: 'weakness',
    nome: 'Símbolo da Fraqueza',
    escolha: 'um tipo de dano (ar, fogo, gelo, luz, raio, terra, trevas ou veneno)',
    resumo: 'A criatura sofre 5 de dano a mais de fontes do tipo escolhido.',
  },
  {
    id: 'enmity',
    nome: 'Símbolo da Inimizade',
    resumo:
      'Enquanto a criatura estiver em crise, os inimigos que a veem precisam incluí-la entre os alvos de ataques e feitiços ofensivos, se possível.',
  },
  {
    id: 'metamorphosis',
    nome: 'Símbolo da Metamorfose',
    escolha: 'uma espécie (fera, construto, demônio, elemental, monstro, planta ou morto-vivo)',
    resumo:
      'A criatura conta como da espécie escolhida para efeitos e poderes (não muda mais nada). Não pode ser posto em PJ.',
  },
  {
    id: 'prohibition',
    nome: 'Símbolo da Proibição',
    escolha: 'uma ação (Ataque, Guarda, Feitiço, Objetivo ou Poder)',
    resumo:
      'Quando a criatura faz a ação escolhida, antes dela perde 5 PV e 5 PM (15 no nível 20, 25 no 40).',
  },
  {
    id: 'prosperity',
    nome: 'Símbolo da Prosperidade',
    resumo:
      'Quando a criatura gasta 1 Ponto de Fabula para invocar um Traço ou Laço, também recebe 100 zênites.',
  },
  {
    id: 'protection',
    nome: 'Símbolo da Proteção',
    escolha: 'um tipo de dano (ar, fogo, gelo, luz, raio, terra, trevas ou veneno)',
    resumo: 'A criatura fica Resistente ao tipo de dano escolhido.',
  },
  {
    id: 'rebellion',
    nome: 'Símbolo da Rebelião',
    resumo:
      'Com um vilão na cena, os testes opostos da criatura têm sucesso crítico quando os dois dados saem iguais (sem ser falha crítica).',
  },
  {
    id: 'rebirth',
    nome: 'Símbolo do Renascimento',
    resumo: 'Ao ir a 0 PV, a criatura pode destruir o símbolo para ficar com exatamente 1 PV.',
  },
  {
    id: 'sacrifice',
    nome: 'Símbolo do Sacrifício',
    resumo:
      'Quando a criatura sofre dano e você a vê, pode destruir o símbolo para sofrer esse dano no lugar dela.',
  },
  {
    id: 'truth',
    nome: 'Símbolo da Verdade',
    resumo:
      '+2 nos testes para examinar ou localizar a criatura e nos testes de Precisão e de Magia ofensivos que a têm como alvo (cumulativo por alvo).',
  },
  {
    id: 'vengeance',
    nome: 'Símbolo da Vingança',
    resumo:
      'Quando uma criatura em crise acerta a criatura com o símbolo com ataque ou feitiço ofensivo, ela recupera 5 PV e 5 PM.',
  },
]

/** Os volumes de um verso: o MP e quem alcança (o Chanter aprende os três no primeiro nível). */
export const VOLUMES = [
  { id: 'soft', nome: 'Fraco', mp: 10, alvos: 'você ou uma criatura que vê e que ouve' },
  { id: 'medium', nome: 'Médio', mp: 20, alvos: 'todos os aliados que ouvem' },
  { id: 'loud', nome: 'Forte', mp: 30, alvos: 'todos os inimigos que ouvem' },
] as const

export interface EscalaDoVerso extends Aprendivel {
  tipo: TipoDeDano
  condicao: Status
  atributo: 'dex' | 'ins' | 'mig' | 'wlp'
  recupera: 'PV' | 'PM'
}

/** As escalas (p. 150). Atributos como na ficha: VIG = mig, WLP = wlp, AST = ins, DES = dex. */
export const ESCALAS: EscalaDoVerso[] = [
  {
    id: 'flame',
    nome: 'Chama',
    tipo: 'fire',
    condicao: 'shaken',
    atributo: 'mig',
    recupera: 'PV',
    resumo: 'Chama',
  },
  {
    id: 'frost',
    nome: 'Geada',
    tipo: 'ice',
    condicao: 'weak',
    atributo: 'wlp',
    recupera: 'PM',
    resumo: 'Geada',
  },
  {
    id: 'iron',
    nome: 'Ferro',
    tipo: 'physical',
    condicao: 'slow',
    atributo: 'wlp',
    recupera: 'PM',
    resumo: 'Ferro',
  },
  {
    id: 'radiance',
    nome: 'Resplendor',
    tipo: 'light',
    condicao: 'dazed',
    atributo: 'ins',
    recupera: 'PV',
    resumo: 'Resplendor',
  },
  {
    id: 'shadow',
    nome: 'Sombra',
    tipo: 'dark',
    condicao: 'weak',
    atributo: 'dex',
    recupera: 'PM',
    resumo: 'Sombra',
  },
  {
    id: 'stone',
    nome: 'Pedra',
    tipo: 'earth',
    condicao: 'dazed',
    atributo: 'mig',
    recupera: 'PV',
    resumo: 'Pedra',
  },
  {
    id: 'thunder',
    nome: 'Trovão',
    tipo: 'bolt',
    condicao: 'shaken',
    atributo: 'dex',
    recupera: 'PV',
    resumo: 'Trovão',
  },
  {
    id: 'wind',
    nome: 'Vento',
    tipo: 'air',
    condicao: 'slow',
    atributo: 'ins',
    recupera: 'PM',
    resumo: 'Vento',
  },
]

/** Os tons (p. 151): o efeito geral do verso, modificado pela escala. */
export const TONS: Aprendivel[] = [
  {
    id: 'agitated',
    nome: 'Agitado',
    resumo:
      'Cada alvo sofre dano do tipo da escala igual ao dobro do seu dado atual de VON (+10 no nível 20, +20 no 40).',
  },
  {
    id: 'menacing',
    nome: 'Ameaçador',
    resumo:
      'A primeira vez que cada alvo sofre dano antes do seu próximo turno, esse dano vira do tipo da escala.',
  },
  {
    id: 'lively',
    nome: 'Animado',
    resumo:
      'Até o seu próximo turno, quando um alvo passa num teste com o atributo da escala que avança ou recua um relógio, ele mexe uma seção a mais.',
  },
  {
    id: 'calm',
    nome: 'Calmo',
    resumo:
      'Cada alvo recupera (PV ou PM, pela escala) 10 + o dobro do seu dado de VON (+10 no nível 20, +20 no 40). O PM recuperado não vale para quem canta.',
  },
  {
    id: 'morbid',
    nome: 'Mórbido',
    resumo:
      'Cada alvo sofre a condição da escala e perde a Resistência ao tipo dela (e não a ganha) até o seu próximo turno.',
  },
  {
    id: 'solemn',
    nome: 'Solene',
    resumo:
      'Cada alvo se livra da condição da escala e fica Resistente ao tipo dela até o seu próximo turno.',
  },
  {
    id: 'vibrant',
    nome: 'Vibrante',
    resumo:
      'Cada alvo trata o atributo da escala como um tamanho de dado maior (até d12) até o seu próximo turno.',
  },
]

/** A lista de cada tipo aprendido. */
export const LISTA_APRENDIDA: Record<TipoAprendido, Aprendivel[]> = {
  dance: DANCAS,
  symbol: SIMBOLOS,
  scale: ESCALAS,
  tone: TONS,
  gift: DONS,
  therioform: TERIOFORMAS,
}

export const aprendivelDoCatalogo = (tipo: TipoAprendido, id: string) =>
  LISTA_APRENDIDA[tipo].find((x) => x.id === id)
