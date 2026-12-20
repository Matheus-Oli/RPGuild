import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo, Status } from '../dados'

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
  resumo: `Resistant a dano ${tipo}. Numa arma, todo o dano dela vira ${tipo}.`,
  coag: `Coag. 2: Immune a ${tipo}. Coag. 3: todo o seu dano ${tipo} ignora Resistances e você pode mudar o tipo do dano para ${tipo}.`,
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
  dado(11, 'agile', 'Agile', 'Ágil', 'dex', 'DEX'),
  elemental(12, 'arctic', 'Arctic', 'Ártica', 'ice'),
  contra(13, 'blessed', 'Blessed', 'Abençoada', 'mortos-vivos', 'sua Magic Defense +1', {
    magicDefense: 1,
  }),
  dado(14, 'brave', 'Brave', 'Bravo', 'wlp', 'WLP'),
  {
    id: 'crystalline',
    d66: 15,
    nome: 'Crystalline',
    livro: 'Cristalino',
    espacos: 1,
    resumo: 'Immune a dazed.',
    coag: 'Coag. 2: +2 nos Open Checks para examinar criaturas, itens e locais.',
    efeito: { imuneA: 'dazed' },
  },
  elemental(16, 'cyclonic', 'Cyclonic', 'Ciclônica', 'air'),
  elemental(21, 'umbral', 'Umbral', 'Trevas', 'dark'),
  condicao(22, 'stunning', 'Stunning', 'Atordoante', 'dazed'),
  contra(23, 'disruptive', 'Disruptive', 'Disruptora', 'construtos', 'sua Defense +1', {
    defense: 1,
  }),
  {
    id: 'drain',
    d66: 24,
    nome: 'Drain',
    livro: 'Dreno',
    soArma: true,
    espacos: 1,
    resumo: 'Ao atingir uma ou mais criaturas com a arma, recupera 3 HP e 3 MP.',
  },
  {
    id: 'energizing',
    d66: 25,
    nome: 'Energizing',
    livro: 'Energizadora',
    espacos: 1,
    resumo: 'Immune a weak.',
    coag: 'Coag. 2: ao recuperar HP, recupera 2 HP a mais.',
    efeito: { imuneA: 'weak' },
  },
  {
    id: 'expansive',
    d66: 26,
    nome: 'Expansive',
    livro: 'Expansivo',
    soArma: true,
    espacos: 2,
    resumo: 'Ataques com a arma têm a propriedade multi (2). Ocupa 2 espaços.',
  },
  condicao(31, 'frightening', 'Frightening', 'Assustadora', 'shaken'),
  contra(32, 'gladiatorial', 'Gladiatorial', 'Gladiadora', 'humanoides', 'sua Defense +1', {
    defense: 1,
  }),
  contra(33, 'knightly', 'Knightly', 'Cavaleiresca', 'monstros', 'sua Magic Defense +1', {
    magicDefense: 1,
  }),
  {
    id: 'medical',
    d66: 34,
    nome: 'Medical',
    livro: 'Médica',
    espacos: 1,
    resumo: 'Poções que você usa em criaturas recuperam 2 HP e/ou MP a mais.',
    coag: 'Coag. 2: poções recuperam 1 HP e/ou MP a mais.',
  },
  dado(35, 'strong', 'Strong', 'Forte', 'mig', 'MIG'),
  contra(36, 'occult', 'Occult', 'Oculta', 'elementais', 'sua Magic Defense +1', {
    magicDefense: 1,
  }),
  {
    id: 'piercing',
    d66: 41,
    nome: 'Piercing',
    livro: 'Perfurante',
    soArma: true,
    espacos: 1,
    resumo: 'O dano da arma ignora Resistances.',
    coag: 'Coag. 2: o dano da arma ignora Resistances e Immunities.',
  },
  elemental(42, 'venomous', 'Venomous', 'Venenosa', 'poison'),
  contra(43, 'predatory', 'Predatory', 'Predadora', 'feras', 'sua Defense +1', { defense: 1 }),
  {
    id: 'swift',
    d66: 44,
    nome: 'Swift',
    livro: 'Rápida',
    espacos: 1,
    resumo: 'Immune a slow.',
    coag: 'Coag. 2: +2 no modificador de Initiative.',
    efeito: { imuneA: 'slow', coag2: { initiative: 2 } },
  },
  elemental(45, 'radiant', 'Radiant', 'Radiante', 'light'),
  contra(46, 'reaping', 'Reaping', 'Colheita', 'plantas', 'sua Defense +1', { defense: 1 }),
  dado(51, 'revealing', 'Revealing', 'Reveladora', 'ins', 'INS'),
  {
    id: 'sharp',
    d66: 52,
    nome: 'Sharp',
    livro: 'Afiada',
    soArma: true,
    espacos: 1,
    resumo: 'Accuracy Checks com a arma ganham +1.',
    coag: 'Coag. 2: a arma causa 2 de dano a mais.',
    efeito: { sempre: { accuracy: 1 } },
  },
  condicao(53, 'mocking', 'Mocking', 'Debochada', 'enraged'),
  elemental(54, 'seismic', 'Seismic', 'Sísmica', 'earth'),
  contra(55, 'skeptical', 'Skeptical', 'Cética', 'demônios', 'sua Magic Defense +1', {
    magicDefense: 1,
  }),
  condicao(56, 'gripping', 'Gripping', 'Agarradora', 'slow'),
  {
    id: 'sorcerous',
    d66: 61,
    nome: 'Sorcerous',
    livro: 'Feiticeira',
    soArma: true,
    espacos: 1,
    resumo: 'Ataques com a arma miram a Magic Defense.',
    coag: 'Coag. 2: seus feitiços causam 2 de dano a mais e os que fazem criaturas recuperarem HP recuperam 2 HP a mais.',
  },
  {
    id: 'steadfast',
    d66: 62,
    nome: 'Steadfast',
    livro: 'Firme',
    espacos: 1,
    resumo: 'Immune a shaken.',
    coag: 'Coag. 2: ao recuperar MP, recupera 2 MP a mais.',
    efeito: { imuneA: 'shaken' },
  },
  condicao(63, 'tiring', 'Tiring', 'Cansativa', 'weak'),
  condicao(64, 'toxic', 'Toxic', 'Tóxica', 'poisoned'),
  elemental(65, 'volcanic', 'Volcanic', 'Vulcânica', 'fire'),
  elemental(66, 'voltaic', 'Voltaic', 'Voltaica', 'bolt'),
]

const POR_ID = new Map(HOPLOSFERAS.map((h) => [h.id, h]))
export const hoplosferaDoCatalogo = (id: string) => POR_ID.get(id)

/** Os tipos elementais das hoplosferas (uma arma não mistura tipos diferentes). */
export const tipoElementalDaHoplosfera = (id: string) => POR_ID.get(id)?.efeito?.tipo ?? null
