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
    nome: 'Angel Dance',
    duracao: 'turno',
    resumo:
      'Escolha: Resistant a dano light, ou todo o dano dos seus ataques e feitiços vira light.',
  },
  {
    id: 'banshee',
    nome: 'Banshee Dance',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está slow fica shaken na hora.',
  },
  {
    id: 'phoenix',
    nome: 'Phoenix Dance',
    duracao: 'turno',
    resumo: 'Escolha: Resistant a dano fire, ou todo o dano dos seus ataques e feitiços vira fire.',
  },
  {
    id: 'golem',
    nome: 'Golem Dance',
    duracao: 'turno',
    resumo: 'Escolha: Resistant a dano bolt, ou todo o dano dos seus ataques e feitiços vira bolt.',
  },
  {
    id: 'griffin',
    nome: 'Griffin Dance',
    duracao: 'turno',
    resumo: 'Escolha: Resistant a dano air, ou todo o dano dos seus ataques e feitiços vira air.',
  },
  {
    id: 'hydra',
    nome: 'Hydra Dance',
    duracao: 'turno',
    resumo: 'Depois de sofrer dano, escolha: recupera 5 HP ou recupera 5 MP.',
  },
  {
    id: 'yeti',
    nome: 'Yeti Dance',
    duracao: 'turno',
    resumo: 'Escolha: Resistant a dano ice, ou todo o dano dos seus ataques e feitiços vira ice.',
  },
  {
    id: 'kraken',
    nome: 'Kraken Dance',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está dazed fica slow na hora.',
  },
  {
    id: 'lion',
    nome: 'Lion Dance',
    duracao: 'instantanea',
    resumo: 'Você se livra de um status à sua escolha.',
  },
  {
    id: 'maenad',
    nome: 'Maenad Dance',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você perde MP igual ao seu dado atual de DEX.',
  },
  {
    id: 'myrmidon',
    nome: 'Myrmidon Dance',
    duracao: 'turno',
    resumo:
      'Escolha: Resistant a dano earth, ou todo o dano dos seus ataques e feitiços vira earth.',
  },
  {
    id: 'bat',
    nome: 'Bat Dance',
    duracao: 'turno',
    resumo: 'Escolha: Resistant a dano dark, ou todo o dano dos seus ataques e feitiços vira dark.',
  },
  {
    id: 'ouroboros',
    nome: 'Ouroboros Dance',
    duracao: 'instantanea',
    resumo: 'Um aliado que você vê e que ainda não jogou na rodada age logo depois de você.',
  },
  {
    id: 'peacock',
    nome: 'Peacock Dance',
    duracao: 'instantanea',
    resumo:
      'Uma criatura que vê você, no próximo ataque ou feitiço ofensivo da cena, precisa incluir você entre os alvos, se possível.',
  },
  {
    id: 'nightmare',
    nome: 'Nightmare Dance',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está shaken fica weak na hora.',
  },
  {
    id: 'satyr',
    nome: 'Satyr Dance',
    duracao: 'instantanea',
    resumo: 'Uma criatura que vê você e já está weak fica dazed na hora.',
  },
  {
    id: 'unicorn',
    nome: 'Unicorn Dance',
    duracao: 'instantanea',
    resumo:
      'Um aliado que vê você e tem Bond com você: os dois recuperam HP igual ao seu dado atual de DEX (+5 no nível 20, +10 no 40).',
  },
]

export interface SimboloDoAtlas extends Aprendivel {
  /** A escolha que o símbolo pede ao ser criado (aviso na tela). */
  escolha?: string
}

export const SIMBOLOS: SimboloDoAtlas[] = [
  {
    id: 'bonds',
    nome: 'Symbol of Bonds',
    resumo:
      'Os dados atuais dos atributos da criatura nunca passam dos dados base (não encerra efeitos, mas impede que eles aumentem os atributos).',
  },
  {
    id: 'growth',
    nome: 'Symbol of Growth',
    resumo:
      'Feitiços da criatura com “até três criaturas” de alvo passam a ter “até quatro” (o MP do quarto alvo continua sendo pago).',
  },
  {
    id: 'creation',
    nome: 'Symbol of Creation',
    resumo: 'Ao precisar gastar IP em conflito, a criatura destrói o símbolo para não gastar.',
  },
  {
    id: 'despair',
    nome: 'Symbol of Despair',
    resumo: 'Em conflito, a criatura recupera só a metade do HP e do MP que recuperaria.',
  },
  {
    id: 'destiny',
    nome: 'Symbol of Destiny',
    resumo:
      'Depois que a criatura rola um teste, você pode gastar 1 Fabula Point para ela rolar os dois dados de novo (uma vez por teste, e não em Critical nem Fumble).',
  },
  {
    id: 'elements',
    nome: 'Symbol of Elements',
    escolha: 'um tipo de dano (air, fire, ice, light, bolt, earth, dark ou poison)',
    resumo:
      'Quando a criatura causa dano e você a vê, pode gastar MP igual a um terço do dano total para transformar tudo em dano do tipo escolhido.',
  },
  {
    id: 'sorcery',
    nome: 'Symbol of Sorcery',
    resumo:
      'O custo total em MP dos feitiços que têm a criatura como alvo cai 5 (mínimo 5), cumulativo por alvo com o símbolo.',
  },
  {
    id: 'flow',
    nome: 'Symbol of Flow',
    escolha: 'um status (shaken, dazed, slow ou weak) e se dá imunidade ou tira a imunidade',
    resumo:
      'A criatura fica imune ao status escolhido, ou perde a imunidade a ele e não a recupera.',
  },
  {
    id: 'weakness',
    nome: 'Symbol of Weakness',
    escolha: 'um tipo de dano (air, fire, ice, light, bolt, earth, dark ou poison)',
    resumo: 'A criatura sofre 5 de dano a mais de fontes do tipo escolhido.',
  },
  {
    id: 'enmity',
    nome: 'Symbol of Enmity',
    resumo:
      'Enquanto a criatura estiver em Crisis, os inimigos que a veem precisam incluí-la entre os alvos de ataques e feitiços ofensivos, se possível.',
  },
  {
    id: 'metamorphosis',
    nome: 'Symbol of Metamorphosis',
    escolha: 'uma espécie (beast, construct, demon, elemental, monster, plant ou undead)',
    resumo:
      'A criatura conta como da espécie escolhida para efeitos e poderes (não muda mais nada). Não pode ser posto em PJ.',
  },
  {
    id: 'prohibition',
    nome: 'Symbol of Prohibition',
    escolha: 'uma ação (Attack, Guard, Spell, Objective ou Skill)',
    resumo:
      'Quando a criatura faz a ação escolhida, antes dela perde 5 HP e 5 MP (15 no nível 20, 25 no 40).',
  },
  {
    id: 'prosperity',
    nome: 'Symbol of Prosperity',
    resumo:
      'Quando a criatura gasta 1 Fabula Point para invocar um Trait ou Bond, também recebe 100 zenit.',
  },
  {
    id: 'protection',
    nome: 'Symbol of Protection',
    escolha: 'um tipo de dano (air, fire, ice, light, bolt, earth, dark ou poison)',
    resumo: 'A criatura fica Resistant ao tipo de dano escolhido.',
  },
  {
    id: 'rebellion',
    nome: 'Symbol of Rebellion',
    resumo:
      'Com um vilão na cena, os Opposed Checks da criatura têm Critical Success quando os dois dados saem iguais (sem ser Fumble).',
  },
  {
    id: 'rebirth',
    nome: 'Symbol of Rebirth',
    resumo: 'Ao ir a 0 HP, a criatura pode destruir o símbolo para ficar com exatamente 1 HP.',
  },
  {
    id: 'sacrifice',
    nome: 'Symbol of Sacrifice',
    resumo:
      'Quando a criatura sofre dano e você a vê, pode destruir o símbolo para sofrer esse dano no lugar dela.',
  },
  {
    id: 'truth',
    nome: 'Symbol of Truth',
    resumo:
      '+2 nos testes para examinar ou localizar a criatura e nos Accuracy e Magic Checks ofensivos que a têm como alvo (cumulativo por alvo).',
  },
  {
    id: 'vengeance',
    nome: 'Symbol of Vengeance',
    resumo:
      'Quando uma criatura em Crisis acerta a criatura com o símbolo com ataque ou feitiço ofensivo, ela recupera 5 HP e 5 MP.',
  },
]

/** Os volumes de um verso: o MP e quem alcança (o Chanter aprende os três no primeiro nível). */
export const VOLUMES = [
  { id: 'soft', nome: 'Soft (fraco)', mp: 10, alvos: 'você ou uma criatura que vê e que ouve' },
  { id: 'medium', nome: 'Medium (médio)', mp: 20, alvos: 'todos os aliados que ouvem' },
  { id: 'loud', nome: 'Loud (forte)', mp: 30, alvos: 'todos os inimigos que ouvem' },
] as const

export interface EscalaDoVerso extends Aprendivel {
  tipo: TipoDeDano
  condicao: Status
  atributo: 'dex' | 'ins' | 'mig' | 'wlp'
  recupera: 'HP' | 'MP'
}

/** As escalas (p. 150). Atributos como na ficha: VIG = mig, WLP = wlp, AST = ins, DES = dex. */
export const ESCALAS: EscalaDoVerso[] = [
  {
    id: 'flame',
    nome: 'Flame',
    tipo: 'fire',
    condicao: 'shaken',
    atributo: 'mig',
    recupera: 'HP',
    resumo: 'Chama',
  },
  {
    id: 'frost',
    nome: 'Frost',
    tipo: 'ice',
    condicao: 'weak',
    atributo: 'wlp',
    recupera: 'MP',
    resumo: 'Geada',
  },
  {
    id: 'iron',
    nome: 'Iron',
    tipo: 'physical',
    condicao: 'slow',
    atributo: 'wlp',
    recupera: 'MP',
    resumo: 'Ferro',
  },
  {
    id: 'radiance',
    nome: 'Radiance',
    tipo: 'light',
    condicao: 'dazed',
    atributo: 'ins',
    recupera: 'HP',
    resumo: 'Resplendor',
  },
  {
    id: 'shadow',
    nome: 'Shadow',
    tipo: 'dark',
    condicao: 'weak',
    atributo: 'dex',
    recupera: 'MP',
    resumo: 'Sombra',
  },
  {
    id: 'stone',
    nome: 'Stone',
    tipo: 'earth',
    condicao: 'dazed',
    atributo: 'mig',
    recupera: 'HP',
    resumo: 'Pedra',
  },
  {
    id: 'thunder',
    nome: 'Thunder',
    tipo: 'bolt',
    condicao: 'shaken',
    atributo: 'dex',
    recupera: 'HP',
    resumo: 'Trovão',
  },
  {
    id: 'wind',
    nome: 'Wind',
    tipo: 'air',
    condicao: 'slow',
    atributo: 'ins',
    recupera: 'MP',
    resumo: 'Vento',
  },
]

/** Os tons (p. 151): o efeito geral do verso, modificado pela escala. */
export const TONS: Aprendivel[] = [
  {
    id: 'agitated',
    nome: 'Agitated',
    resumo:
      'Cada alvo sofre dano do tipo da escala igual ao dobro do seu dado atual de WLP (+10 no nível 20, +20 no 40).',
  },
  {
    id: 'menacing',
    nome: 'Menacing',
    resumo:
      'A primeira vez que cada alvo sofre dano antes do seu próximo turno, esse dano vira do tipo da escala.',
  },
  {
    id: 'lively',
    nome: 'Lively',
    resumo:
      'Até o seu próximo turno, quando um alvo passa num Check com o atributo da escala que avança ou recua um Clock, ele mexe uma seção a mais.',
  },
  {
    id: 'calm',
    nome: 'Calm',
    resumo:
      'Cada alvo recupera (HP ou MP, pela escala) 10 + o dobro do seu dado de WLP (+10 no nível 20, +20 no 40). O MP recuperado não vale para quem canta.',
  },
  {
    id: 'morbid',
    nome: 'Morbid',
    resumo:
      'Cada alvo sofre o status da escala e perde a Resistance ao tipo dela (e não a ganha) até o seu próximo turno.',
  },
  {
    id: 'solemn',
    nome: 'Solemn',
    resumo:
      'Cada alvo se livra do status da escala e fica Resistant ao tipo dela até o seu próximo turno.',
  },
  {
    id: 'vibrant',
    nome: 'Vibrant',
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
