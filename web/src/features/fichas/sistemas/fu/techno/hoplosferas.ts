import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo, Status } from '../dados'
import { nomeDoCodigo, deDano } from '../textos'

/**
 * As 36 hoplosferas de exemplo do Atlas Techno Fantasy (p. 139–143, tabela d66). Nomes em inglês
 * incertos (`livro` guarda o nome da edição brasileira); resumos nossos. O motor lê só o que muda
 * número (`efeito`); o resto fica como texto. Coagulação (Coag.): com N esferas iguais no mesmo
 * item, vale o efeito de "Coag. N" (e o das menores).
 */

/** O que o motor soma de uma hoplosfera. */
export interface EfeitoDaHoplosfera {
  /** O dado atual deste atributo conta como um tamanho maior (até d12). */
  dadoMaior?: Atributo
  /** O tipo elemental: Resistant (1 esfera), Immune (Coag. 2), ignora Resistances (Coag. 3). */
  tipo?: TipoDeDano
  /** Imune a este status (Cristalino, Energizadora, Firme, Rápida). */
  imuneA?: Status
  /** Bônus por esfera quando há Coag. 2 ou mais esferas iguais. */
  coag2?: { defense?: number; magicDefense?: number; initiative?: number; accuracy?: number }
  /** Bônus por esfera sempre (Afiada: +1 no Accuracy Check). */
  sempre?: { accuracy?: number }
}

export interface Hoplosfera {
  id: string
  /** O número no d66 (11 a 66). */
  d66: number
  nome: string
  /** O nome na edição brasileira. */
  livro: string
  /** Só em armas (marcada com asterisco no livro). */
  soArma?: boolean
  /** Quantos espaços ocupa (1 ou 2). */
  espacos: 1 | 2
  resumo: string
  /** O texto da coagulação, se houver (para mostrar). */
  coag?: string
  efeito?: EfeitoDaHoplosfera
}

const elemental = (
  d66: number,
  id: string,
  nome: string,
  livro: string,
  tipo: TipoDeDano,
): Hoplosfera => ({
  id,
  d66,
  nome,
  livro,
  espacos: 1,
  resumo: `Resistente a dano ${deDano(tipo)}. Numa arma, todo o dano dela vira ${nomeDoCodigo(tipo)}.`,
  coag: `Coag. 2: Imune a ${nomeDoCodigo(tipo)}. Coag. 3: todo o seu dano ${deDano(tipo)} ignora Resistências e você pode mudar o tipo do dano para ${nomeDoCodigo(tipo)}.`,
  efeito: { tipo },
})

const dado = (
  d66: number,
  id: string,
  nome: string,
  livro: string,
  atributo: Atributo,
  sigla: string,
): Hoplosfera => ({
  id,
  d66,
  nome,
  livro,
  espacos: 2,
  resumo: `${sigla} conta como um tamanho de dado maior (até d12). Ocupa 2 espaços.`,
  efeito: { dadoMaior: atributo },
})

const contra = (
  d66: number,
  id: string,
  nome: string,
  livro: string,
  quem: string,
  coag: string,
  coag2: NonNullable<EfeitoDaHoplosfera['coag2']>,
): Hoplosfera => ({
  id,
  d66,
  nome,
  livro,
  soArma: true,
  espacos: 1,
  resumo: `A arma causa 2 de dano a mais contra ${quem}.`,
  coag: `Coag. 2: ${coag}.`,
  efeito: { coag2 },
})

const condicao = (
  d66: number,
  id: string,
  nome: string,
  livro: string,
  texto: string,
): Hoplosfera => ({
  id,
  d66,
  nome,
  livro,
  soArma: true,
  espacos: 2,
  resumo: `Cada alvo atingido pela arma fica ${texto}. Ocupa 2 espaços.`,
})

export const HOPLOSFERAS: Hoplosfera[] = [
  dado(11, 'agile', 'Ágil', 'Ágil', 'dex', 'DES'),
  elemental(12, 'arctic', 'Ártica', 'Ártica', 'ice'),
  contra(13, 'blessed', 'Abençoada', 'Abençoada', 'mortos-vivos', 'sua Defesa Mágica +1', {
    magicDefense: 1,
  }),
  dado(14, 'brave', 'Bravo', 'Bravo', 'wlp', 'VON'),
  {
    id: 'crystalline',
    d66: 15,
    nome: 'Cristalino',
    livro: 'Cristalino',
    espacos: 1,
    resumo: 'Imune a atordoado.',
    coag: 'Coag. 2: +2 nos testes abertos para examinar criaturas, itens e locais.',
    efeito: { imuneA: 'dazed' },
  },
  elemental(16, 'cyclonic', 'Ciclônica', 'Ciclônica', 'air'),
  elemental(21, 'umbral', 'Trevas', 'Trevas', 'dark'),
  condicao(22, 'stunning', 'Atordoante', 'Atordoante', 'dazed'),
  contra(23, 'disruptive', 'Disruptora', 'Disruptora', 'construtos', 'sua Defesa +1', {
    defense: 1,
  }),
  {
    id: 'drain',
    d66: 24,
    nome: 'Dreno',
    livro: 'Dreno',
    soArma: true,
    espacos: 1,
    resumo: 'Ao atingir uma ou mais criaturas com a arma, recupera 3 PV e 3 PM.',
  },
  {
    id: 'energizing',
    d66: 25,
    nome: 'Energizadora',
    livro: 'Energizadora',
    espacos: 1,
    resumo: 'Imune a fraco.',
    coag: 'Coag. 2: ao recuperar PV, recupera 2 PV a mais.',
    efeito: { imuneA: 'weak' },
  },
  {
    id: 'expansive',
    d66: 26,
    nome: 'Expansivo',
    livro: 'Expansivo',
    soArma: true,
    espacos: 2,
    resumo: 'Ataques com a arma têm a propriedade multi (2). Ocupa 2 espaços.',
  },
  condicao(31, 'frightening', 'Assustadora', 'Assustadora', 'shaken'),
  contra(32, 'gladiatorial', 'Gladiadora', 'Gladiadora', 'humanoides', 'sua Defesa +1', {
    defense: 1,
  }),
  contra(33, 'knightly', 'Cavaleiresca', 'Cavaleiresca', 'monstros', 'sua Defesa Mágica +1', {
    magicDefense: 1,
  }),
  {
    id: 'medical',
    d66: 34,
    nome: 'Médica',
    livro: 'Médica',
    espacos: 1,
    resumo: 'Poções que você usa em criaturas recuperam 2 PV e/ou PM a mais.',
    coag: 'Coag. 2: poções recuperam 1 PV e/ou PM a mais.',
  },
  dado(35, 'strong', 'Forte', 'Forte', 'mig', 'VIG'),
  contra(36, 'occult', 'Oculta', 'Oculta', 'elementais', 'sua Defesa Mágica +1', {
    magicDefense: 1,
  }),
  {
    id: 'piercing',
    d66: 41,
    nome: 'Perfuradora',
    livro: 'Perfurante',
    soArma: true,
    espacos: 1,
    resumo: 'O dano da arma ignora Resistências.',
    coag: 'Coag. 2: o dano da arma ignora Resistências e Imunidades.',
  },
  elemental(42, 'venomous', 'Venenosa', 'Venenosa', 'poison'),
  contra(43, 'predatory', 'Predadora', 'Predadora', 'feras', 'sua Defesa +1', { defense: 1 }),
  {
    id: 'swift',
    d66: 44,
    nome: 'Rápida',
    livro: 'Rápida',
    espacos: 1,
    resumo: 'Imune a lento.',
    coag: 'Coag. 2: +2 no modificador de Iniciativa.',
    efeito: { imuneA: 'slow', coag2: { initiative: 2 } },
  },
  elemental(45, 'radiant', 'Radiante', 'Radiante', 'light'),
  contra(46, 'reaping', 'Colheita', 'Colheita', 'plantas', 'sua Defesa +1', { defense: 1 }),
  dado(51, 'revealing', 'Reveladora', 'Reveladora', 'ins', 'AST'),
  {
    id: 'sharp',
    d66: 52,
    nome: 'Afiada',
    livro: 'Afiada',
    soArma: true,
    espacos: 1,
    resumo: 'Testes de Precisão com a arma ganham +1.',
    coag: 'Coag. 2: a arma causa 2 de dano a mais.',
    efeito: { sempre: { accuracy: 1 } },
  },
  condicao(53, 'mocking', 'Debochada', 'Debochada', 'enraged'),
  elemental(54, 'seismic', 'Sísmica', 'Sísmica', 'earth'),
  contra(55, 'skeptical', 'Cética', 'Cética', 'demônios', 'sua Defesa Mágica +1', {
    magicDefense: 1,
  }),
  condicao(56, 'gripping', 'Agarradora', 'Agarradora', 'slow'),
  {
    id: 'sorcerous',
    d66: 61,
    nome: 'Feiticeira',
    livro: 'Feiticeira',
    soArma: true,
    espacos: 1,
    resumo: 'Ataques com a arma miram a Defesa Mágica.',
    coag: 'Coag. 2: seus feitiços causam 2 de dano a mais e os que fazem criaturas recuperarem PV recuperam 2 PV a mais.',
  },
  {
    id: 'steadfast',
    d66: 62,
    nome: 'Firme',
    livro: 'Firme',
    espacos: 1,
    resumo: 'Imune a abalado.',
    coag: 'Coag. 2: ao recuperar PM, recupera 2 PM a mais.',
    efeito: { imuneA: 'shaken' },
  },
  condicao(63, 'tiring', 'Cansativa', 'Cansativa', 'weak'),
  condicao(64, 'toxic', 'Tóxica', 'Tóxica', 'poisoned'),
  elemental(65, 'volcanic', 'Vulcânica', 'Vulcânica', 'fire'),
  elemental(66, 'voltaic', 'Voltaica', 'Voltaica', 'bolt'),
]

const POR_ID = new Map(HOPLOSFERAS.map((h) => [h.id, h]))
export const hoplosferaDoCatalogo = (id: string) => POR_ID.get(id)

/** Os tipos elementais das hoplosferas (uma arma não mistura tipos diferentes). */
export const tipoElementalDaHoplosfera = (id: string) => POR_ID.get(id)?.efeito?.tipo ?? null
