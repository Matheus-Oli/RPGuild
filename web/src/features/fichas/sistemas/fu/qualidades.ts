import type { TipoDeDano } from '@/lib/api/rolagens'
import { STATUS } from './dados'
import { TIPOS_DE_DANO } from './equipamento'
import { NOME_DO_STATUS, nomeDoCodigo, deDano } from './textos'

/**
 * As Qualities de Rare Items do livro básico (p. 268–285). A licença libera nome e regra exatos
 * (seção 3, "Rare Item Qualities"); como a fonte é a edição brasileira, os nomes em inglês saem do
 * glossário (vários marcados "incerto") e os resumos são nossos. Cada item raro tem uma Quality só
 * (p. 267).
 */

/** Para que tipo de item a Quality vale (cada tabela do livro tem a sua lista). */
export type TipoComQuality = 'weapon' | 'armor' | 'shield' | 'accessory'

export type GrupoDaQuality = 'defensiva' | 'ofensiva' | 'melhoria'

export const NOME_DO_GRUPO: Record<GrupoDaQuality, string> = {
  defensiva: 'Defensivas',
  ofensiva: 'Ofensivas',
  melhoria: 'De melhoria',
}

/**
 * O que a Quality pede para escolher, gravado em `quality.option` (texto):
 * - `status`: um status (`slow`); `status-ataque`: Dazed, Shaken, Slow ou Weak; `status-ataque-2`:
 *   Enraged ou Poisoned;
 * - `tipo`: um tipo de dano menos physical; `dois-tipos`: dois, separados por vírgula (`fire,ice`);
 *   `tipo-qualquer`: qualquer tipo (Damage Change);
 * - `especie` / `duas-especies`: uma ou duas espécies (`beast,monster`);
 * - `alcance`: `melee` ou `ranged` (Damage Up).
 */
export type OpcaoDaQuality =
  | 'status'
  | 'status-ataque'
  | 'status-ataque-2'
  | 'tipo'
  | 'dois-tipos'
  | 'tipo-qualquer'
  | 'especie'
  | 'duas-especies'
  | 'alcance'

/**
 * O efeito que o motor soma (o resto vale como texto): Defense, Magic Defense, Initiative,
 * Accuracy, Magic Check, dano dos ataques e dos feitiços, tipo de dano e mirar a Magic Defense.
 */
export type EfeitoDaQuality =
  | { defense?: number; magicDefense?: number; initiative?: number }
  | { accuracy: number }
  | { magic: number }
  | { dano: number }
  | { danoDosFeiticos: number }
  | { tipoDeDano: true }
  | { magica: true }

export interface Quality {
  /** A chave gravada no `data` (`quality.catalog`). Nunca mude. */
  id: string
  nome: string
  custo: number
  grupo: GrupoDaQuality
  /** Em que tabelas ela aparece. */
  itens: readonly TipoComQuality[]
  /** O que ela faz, em palavras nossas ({x} é a escolha). */
  resumo: string
  opcao?: OpcaoDaQuality
  efeito?: EfeitoDaQuality
}

const TODOS: TipoComQuality[] = ['weapon', 'armor', 'shield', 'accessory']
const SEM_ARMA: TipoComQuality[] = ['armor', 'shield', 'accessory']
const ARMA_E_ACESSORIO: TipoComQuality[] = ['weapon', 'accessory']

export const QUALITIES: Quality[] = [
  // Defensivas (p. 269, 280 e 284)
  {
    id: 'antistatus',
    nome: 'Anticondição',
    custo: 500,
    grupo: 'defensiva',
    itens: TODOS,
    resumo: 'Imune à condição {x}.',
    opcao: 'status',
  },
  {
    id: 'resistance',
    nome: 'Resistência',
    custo: 700,
    grupo: 'defensiva',
    itens: TODOS,
    resumo: 'Resistente a dano {x}.',
    opcao: 'tipo',
  },
  {
    id: 'amulet',
    nome: 'Amuleto',
    custo: 800,
    grupo: 'defensiva',
    itens: ARMA_E_ACESSORIO,
    resumo: '+1 na Defesa Mágica.',
    efeito: { magicDefense: 1 },
  },
  {
    id: 'bulwark',
    nome: 'Baluarte',
    custo: 800,
    grupo: 'defensiva',
    itens: ARMA_E_ACESSORIO,
    resumo: '+1 na Defesa.',
    efeito: { defense: 1 },
  },
  {
    id: 'dual-resistance',
    nome: 'Dupla resistência',
    custo: 1000,
    grupo: 'defensiva',
    itens: TODOS,
    resumo: 'Resistente a dano {x}.',
    opcao: 'dois-tipos',
  },
  {
    id: 'bladebreaker',
    nome: 'Quebra-lâminas',
    custo: 1000,
    grupo: 'defensiva',
    itens: TODOS,
    resumo: 'Resistente a dano físico.',
  },
  {
    id: 'immunity',
    nome: 'Imunidade',
    custo: 1500,
    grupo: 'defensiva',
    itens: TODOS,
    resumo: 'Imune a dano {x}.',
    opcao: 'tipo',
  },
  {
    id: 'omnishield',
    nome: 'Omniescudo',
    custo: 2000,
    grupo: 'defensiva',
    itens: ARMA_E_ACESSORIO,
    resumo: '+1 na Defesa e na Defesa Mágica.',
    efeito: { defense: 1, magicDefense: 1 },
  },
  {
    id: 'perfect-health',
    nome: 'Saúde perfeita',
    custo: 2000,
    grupo: 'defensiva',
    itens: TODOS,
    resumo: 'Imune a todas as condições.',
  },
  // Ofensivas: só armas (p. 269)
  {
    id: 'magical',
    nome: 'Mágica',
    custo: 100,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: 'O ataque mira a Defesa Mágica, não a Defesa.',
    efeito: { magica: true },
  },
  {
    id: 'hunter',
    nome: 'Caçadora',
    custo: 300,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: '+5 de dano contra {x}.',
    opcao: 'especie',
  },
  {
    id: 'piercing',
    nome: 'Perfuradora',
    custo: 400,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: 'O dano ignora Resistências.',
  },
  {
    id: 'dual-hunter',
    nome: 'Dupla caçadora',
    custo: 500,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: '+5 de dano contra {x}.',
    opcao: 'duas-especies',
  },
  {
    id: 'multi',
    nome: 'Multi',
    custo: 1000,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: 'Os ataques têm multi (2).',
  },
  {
    id: 'conditional',
    nome: 'Condicional',
    custo: 1500,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: 'Quem é atingido fica {x}.',
    opcao: 'status-ataque',
  },
  {
    id: 'dual-conditional',
    nome: 'Multicondicional',
    custo: 2000,
    grupo: 'ofensiva',
    itens: ['weapon'],
    resumo: 'Quem é atingido fica {x}.',
    opcao: 'status-ataque-2',
  },
  // De melhoria: armaduras, escudos e acessórios (p. 280 e 284–285)
  {
    id: 'damage-change',
    nome: 'Mudar dano',
    custo: 300,
    grupo: 'melhoria',
    itens: ['accessory'],
    resumo: 'O dano das suas armas, feitiços e poderes vira {x}.',
    opcao: 'tipo-qualquer',
    efeito: { tipoDeDano: true },
  },
  {
    id: 'initiative-up',
    nome: 'Mais Iniciativa',
    custo: 500,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: '+4 na Iniciativa.',
    efeito: { initiative: 4 },
  },
  {
    id: 'accuracy-up',
    nome: 'Mais Precisão',
    custo: 1000,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: '+1 nos testes de Precisão.',
    efeito: { accuracy: 1 },
  },
  {
    id: 'magic-up',
    nome: 'Mais Magia',
    custo: 1000,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: '+1 nos testes de Magia.',
    efeito: { magic: 1 },
  },
  {
    id: 'vitality-up',
    nome: 'Mais vitalidade',
    custo: 1000,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: 'Quando você recupera PV, recupera 5 a mais.',
  },
  {
    id: 'healing-up',
    nome: 'Mais cura',
    custo: 1500,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: 'Seus feitiços que recuperam PV recuperam 5 a mais.',
  },
  {
    id: 'spellcasting-up',
    nome: 'Mais conjuração',
    custo: 2000,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: '+5 de dano nos seus feitiços.',
    efeito: { danoDosFeiticos: 5 },
  },
  {
    id: 'damage-up',
    nome: 'Mais dano',
    custo: 2000,
    grupo: 'melhoria',
    itens: SEM_ARMA,
    resumo: '+5 de dano nos seus ataques {x}.',
    opcao: 'alcance',
    efeito: { dano: 5 },
  },
]

export const qualityDoCatalogo = (id: string | null | undefined) =>
  (id && QUALITIES.find((q) => q.id === id)) || null

/** As Qualities da tabela do tipo de item. */
export const qualitiesPara = (tipo: TipoComQuality) =>
  QUALITIES.filter((q) => q.itens.includes(tipo))

/** A regra opcional "Comprar Qualities" (p. 267): só da lista padrão e de até 1.000 zenit. */
export const CUSTO_MAXIMO_DA_ENCOMENDA = 1000

// ---------------------------------------------------------------- escolhas

export const ESPECIES = [
  'beast',
  'construct',
  'demon',
  'elemental',
  'humanoid',
  'monster',
  'plant',
  'undead',
] as const
export type Especie = (typeof ESPECIES)[number]

export const NOME_DA_ESPECIE: Record<Especie, string> = {
  beast: 'Feras',
  construct: 'Construtos',
  demon: 'Demônios',
  elemental: 'Elementais',
  humanoid: 'Humanoides',
  monster: 'Monstros',
  plant: 'Plantas',
  undead: 'Mortos-Vivos',
}

export const ALCANCES = ['melee', 'ranged'] as const
export const NOME_DO_ALCANCE: Record<(typeof ALCANCES)[number], string> = {
  melee: 'corpo a corpo',
  ranged: 'à distância',
}

export interface OpcaoDaEscolhaDaQuality {
  valor: string
  rotulo: string
}

/** Quantos valores a escolha pede (1 ou 2). */
export const quantosValores = (o: OpcaoDaQuality) =>
  o === 'dois-tipos' || o === 'duas-especies' ? 2 : 1

/** Os valores possíveis de cada escolha. */
export function valoresDaOpcao(o: OpcaoDaQuality): OpcaoDaEscolhaDaQuality[] {
  switch (o) {
    case 'status':
      return STATUS.map((s) => ({ valor: s, rotulo: NOME_DO_STATUS[s].nome }))
    case 'status-ataque':
      return (['dazed', 'shaken', 'slow', 'weak'] as const).map((s) => ({
        valor: s,
        rotulo: NOME_DO_STATUS[s].nome,
      }))
    case 'status-ataque-2':
      return (['enraged', 'poisoned'] as const).map((s) => ({
        valor: s,
        rotulo: NOME_DO_STATUS[s].nome,
      }))
    case 'tipo':
    case 'dois-tipos':
      return TIPOS_DE_DANO.filter((t) => t !== 'physical').map((t) => ({
        valor: t,
        rotulo: nomeDoCodigo(t),
      }))
    case 'tipo-qualquer':
      return TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))
    case 'especie':
    case 'duas-especies':
      return ESPECIES.map((e) => ({ valor: e, rotulo: NOME_DA_ESPECIE[e] }))
    case 'alcance':
      return ALCANCES.map((a) => ({ valor: a, rotulo: NOME_DO_ALCANCE[a] }))
  }
}

/** Os valores escolhidos (`fire,ice` → ['fire', 'ice']), só os que a escolha aceita. */
export function valoresEscolhidos(q: Quality, option: string): string[] {
  if (!q.opcao) return []
  const validos = new Set(valoresDaOpcao(q.opcao).map((v) => v.valor))
  const lista = option
    .split(',')
    .map((v) => v.trim())
    .filter((v, i, todos) => validos.has(v) && todos.indexOf(v) === i)
  return lista.slice(0, quantosValores(q.opcao))
}

/** A escolha está completa (uma ou duas, conforme a Quality). */
export const escolhaCompleta = (q: Quality, option: string) =>
  !q.opcao || valoresEscolhidos(q, option).length === quantosValores(q.opcao)

/** O resumo com a escolha no lugar do {x} ("Resistente a dano de fogo e de gelo."). */
export function resumoDaQuality(q: Quality, option: string) {
  if (!q.opcao) return q.resumo
  const rotulos = new Map(valoresDaOpcao(q.opcao).map((v) => [v.valor, v.rotulo]))
  const comDano = q.resumo.includes('dano {x}')
  const escolhidos = valoresEscolhidos(q, option).map((v) =>
    comDano ? deDano(v) : (rotulos.get(v) ?? v),
  )
  return q.resumo.replace('{x}', escolhidos.length ? escolhidos.join(' e ') : '…')
}

/** O tipo de dano escolhido no Damage Change (null se a escolha não é um tipo). */
export const tipoEscolhido = (q: Quality, option: string): TipoDeDano | null =>
  q.opcao === 'tipo-qualquer'
    ? ((valoresEscolhidos(q, option)[0] as TipoDeDano | undefined) ?? null)
    : null
