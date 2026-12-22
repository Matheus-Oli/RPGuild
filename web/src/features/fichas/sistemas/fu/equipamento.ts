import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo } from './dados'

/**
 * O equipamento básico do livro básico (p. 126–133), com os nomes do livro em inglês (pelo
 * glossário). Basic Weapons, Basic Armor and Shields e os itens de inventário padrão podem usar os
 * nomes e as regras exatos (licença, seção 3); as descrições são nossas. Não há acessórios básicos:
 * todo acessório é raro (p. 126), então o espaço de acessório recebe um item livre (ou um Rare Item,
 * no passo 7).
 */

/** As categorias de arma (p. 129). */
export const CATEGORIAS_DE_ARMA = [
  'arcane',
  'bow',
  'brawling',
  'dagger',
  'firearm',
  'flail',
  'heavy',
  'spear',
  'sword',
  'thrown',
] as const
export type CategoriaDeArma = (typeof CATEGORIAS_DE_ARMA)[number]

export const NOME_DA_CATEGORIA: Record<CategoriaDeArma, string> = {
  arcane: 'Armas Arcanas',
  bow: 'Arcos',
  brawling: 'Luta',
  dagger: 'Adagas',
  firearm: 'Armas de Fogo',
  flail: 'Malhos',
  heavy: 'Armas Pesadas',
  spear: 'Lanças',
  sword: 'Espadas',
  thrown: 'Armas de Arremesso',
}

/** Os tipos de dano (p. 92), na ordem do livro. */
export const TIPOS_DE_DANO = [
  'physical',
  'air',
  'bolt',
  'dark',
  'earth',
  'fire',
  'ice',
  'light',
  'poison',
] as const satisfies readonly TipoDeDano[]

/** Os números de uma arma. */
export interface NumerosDaArma {
  categoria: CategoriaDeArma
  /** Os dois atributos do Accuracy Check, na ordem do livro. */
  precisao: readonly [Atributo, Atributo]
  /** O bônus no Accuracy Check (+1 nas espadas e na adaga). */
  bonusDePrecisao: number
  /** O "n" do dano: HR + n. */
  dano: number
  tipoDeDano: TipoDeDano
  duasMaos: boolean
  distancia: boolean
  marcial: boolean
}

/** Os números de uma armadura ou escudo. */
export interface NumerosDaProtecao {
  /** Armadura marcial: a Defense fixa (no lugar do dado de DEX). Null = dado atual de DEX + `defesa`. */
  defesaFixa: number | null
  /** Somado à Defense (armadura leve: ao dado de DEX; escudo: a qualquer Defense). */
  defesa: number
  /** Somado à Magic Defense (dado atual de INS). */
  defesaMagica: number
  initiative: number
  marcial: boolean
}

interface ItemDoCatalogo {
  /** A chave gravada no `data` (`inventory.items[].catalog`). Nunca mude. */
  id: string
  nome: string
  custo: number
  /** Uma linha nossa (a "característica" do livro, quando há). */
  nota?: string
}

export interface ArmaDoCatalogo extends ItemDoCatalogo, NumerosDaArma {
  tipo: 'weapon'
}

export interface ProtecaoDoCatalogo extends ItemDoCatalogo, NumerosDaProtecao {
  tipo: 'armor' | 'shield'
}

export type EquipamentoDoCatalogo = ArmaDoCatalogo | ProtecaoDoCatalogo

const arma = (
  id: string,
  nome: string,
  custo: number,
  categoria: CategoriaDeArma,
  precisao: readonly [Atributo, Atributo],
  bonusDePrecisao: number,
  dano: number,
  { duasMaos = false, distancia = false, marcial = false, nota = '' } = {},
): ArmaDoCatalogo => ({
  tipo: 'weapon',
  id,
  nome,
  custo,
  categoria,
  precisao,
  bonusDePrecisao,
  dano,
  tipoDeDano: 'physical',
  duasMaos,
  distancia,
  marcial,
  ...(nota ? { nota } : {}),
})

/** Basic Weapons (p. 130–131). */
export const ARMAS: ArmaDoCatalogo[] = [
  arma('staff', 'Cajado', 100, 'arcane', ['wlp', 'wlp'], 0, 6, { duasMaos: true }),
  arma('tome', 'Tomo', 100, 'arcane', ['ins', 'ins'], 0, 6, { duasMaos: true }),
  arma('crossbow', 'Besta', 150, 'bow', ['dex', 'ins'], 0, 8, {
    duasMaos: true,
    distancia: true,
  }),
  arma('shortbow', 'Arco curto', 200, 'bow', ['dex', 'dex'], 0, 8, {
    duasMaos: true,
    distancia: true,
    marcial: true,
  }),
  arma('improvised-melee', 'Improvisada (corpo a corpo)', 0, 'brawling', ['dex', 'mig'], 0, 2, {
    nota: 'Quebra depois do ataque.',
  }),
  arma('iron-knuckle', 'Soqueira de ferro', 150, 'brawling', ['dex', 'mig'], 0, 6),
  arma('steel-dagger', 'Adaga de aço', 150, 'dagger', ['dex', 'ins'], 1, 4),
  arma('pistol', 'Pistola', 250, 'firearm', ['dex', 'ins'], 0, 8, {
    distancia: true,
    marcial: true,
  }),
  arma('chain-whip', 'Chicote de correntes', 150, 'flail', ['dex', 'dex'], 0, 8, {
    duasMaos: true,
    marcial: true,
  }),
  arma('iron-hammer', 'Martelo de ferro', 200, 'heavy', ['mig', 'mig'], 0, 6),
  arma('broadaxe', 'Machado largo', 250, 'heavy', ['mig', 'mig'], 0, 10, { marcial: true }),
  arma('waraxe', 'Machado de guerra', 250, 'heavy', ['mig', 'mig'], 0, 14, {
    duasMaos: true,
    marcial: true,
  }),
  arma('light-spear', 'Lança leve', 200, 'spear', ['dex', 'mig'], 0, 8, { marcial: true }),
  arma('heavy-spear', 'Lança pesada', 200, 'spear', ['dex', 'mig'], 0, 12, {
    duasMaos: true,
    marcial: true,
  }),
  arma('bronze-sword', 'Espada de bronze', 200, 'sword', ['dex', 'mig'], 1, 6, { marcial: true }),
  arma('greatsword', 'Montante', 200, 'sword', ['dex', 'mig'], 1, 10, {
    duasMaos: true,
    marcial: true,
  }),
  arma('katana', 'Katana', 200, 'sword', ['dex', 'ins'], 1, 10, { duasMaos: true, marcial: true }),
  arma('rapier', 'Rapieira', 200, 'sword', ['dex', 'ins'], 1, 6, { marcial: true }),
  arma('improvised-ranged', 'Improvisada (à distância)', 0, 'thrown', ['dex', 'mig'], 0, 2, {
    distancia: true,
    nota: 'Quebra depois do ataque.',
  }),
  arma('shuriken', 'Shuriken', 150, 'thrown', ['dex', 'ins'], 0, 4, { distancia: true }),
]

/**
 * Unarmed Strike (p. 129–130): não se compra nem vai para a mochila; vale em cada mão vazia.
 */
export const ATAQUE_DESARMADO: ArmaDoCatalogo = arma(
  'unarmed-strike',
  'Ataque desarmado',
  0,
  'brawling',
  ['dex', 'mig'],
  0,
  0,
)

const protecao = (
  tipo: 'armor' | 'shield',
  id: string,
  nome: string,
  custo: number,
  defesaFixa: number | null,
  defesa: number,
  defesaMagica: number,
  initiative: number,
  marcial = false,
): ProtecaoDoCatalogo => ({
  tipo,
  id,
  nome,
  custo,
  defesaFixa,
  defesa,
  defesaMagica,
  initiative,
  marcial,
})

/** Basic Armor (p. 132). */
export const ARMADURAS: ProtecaoDoCatalogo[] = [
  protecao('armor', 'silk-shirt', 'Camisa de seda', 100, null, 0, 2, -1),
  protecao('armor', 'travel-garb', 'Traje de viagem', 100, null, 1, 1, -1),
  protecao('armor', 'combat-tunic', 'Túnica de combate', 150, null, 1, 1, 0),
  protecao('armor', 'sage-robe', 'Vestes de sábio', 200, null, 1, 2, -2),
  protecao('armor', 'brigandine', 'Brigantina', 150, 10, 0, 0, -2, true),
  protecao('armor', 'bronze-plate', 'Placa de bronze', 200, 11, 0, 0, -3, true),
  protecao('armor', 'runic-plate', 'Placa rúnica', 250, 11, 0, 1, -3, true),
  protecao('armor', 'steel-plate', 'Placa de aço', 300, 12, 0, 0, -4, true),
]

/** Basic Shields (p. 133). */
export const ESCUDOS: ProtecaoDoCatalogo[] = [
  protecao('shield', 'bronze-shield', 'Escudo de bronze', 100, null, 2, 0, 0),
  protecao('shield', 'runic-shield', 'Escudo rúnico', 150, null, 2, 2, 0, true),
]

export const EQUIPAMENTO: EquipamentoDoCatalogo[] = [...ARMAS, ...ARMADURAS, ...ESCUDOS]

/** O item do catálogo pelo id (null se não for do catálogo). */
export const equipamentoDoCatalogo = (id: string | null | undefined) =>
  (id && EQUIPAMENTO.find((e) => e.id === id)) || null

// ---------------------------------------------------------------- inventário (IP)

export type EfeitoDoItemDeIp = 'mp' | 'hp' | 'status' | 'dano' | 'descanso'

export interface ItemDeIp {
  id: string
  nome: string
  ip: number
  efeito: EfeitoDoItemDeIp
  /** O que ele faz, em palavras nossas. */
  resumo: string
}

/** Os itens de inventário padrão (p. 104): gastam IP e o efeito vale na hora. */
export const ITENS_DE_IP: ItemDeIp[] = [
  { id: 'elixir', nome: 'Elixir', ip: 3, efeito: 'mp', resumo: 'Uma criatura recupera 50 PM.' },
  { id: 'remedy', nome: 'Remédio', ip: 3, efeito: 'hp', resumo: 'Uma criatura recupera 50 PV.' },
  {
    id: 'tonic',
    nome: 'Tônico',
    ip: 2,
    efeito: 'status',
    resumo: 'Uma criatura se livra de todas as condições.',
  },
  {
    id: 'elemental-shard',
    nome: 'Fragmento elemental',
    ip: 2,
    efeito: 'dano',
    resumo: '10 de dano de ar, raio, terra, fogo ou gelo (à escolha) numa criatura que você vê.',
  },
  {
    id: 'magic-tent',
    nome: 'Barraca Mágica',
    ip: 4,
    efeito: 'descanso',
    resumo: 'O grupo descansa em lugares ermos.',
  },
]

/** Quanto o Elixir e o Remedy recuperam. */
export const RECUPERACAO_DA_POCAO = 50
/** O dano do Elemental Shard. */
export const DANO_DO_FRAGMENTO = 10
/** Os tipos de dano que o Elemental Shard escolhe. */
export const TIPOS_DO_FRAGMENTO: TipoDeDano[] = ['air', 'bolt', 'earth', 'fire', 'ice']
/** Recarga de IP (p. 125): 10 zenit por ponto. */
export const ZENIT_POR_IP = 10
/** Vender um item: metade do preço (p. 124). */
export const FRACAO_DA_VENDA = 0.5
