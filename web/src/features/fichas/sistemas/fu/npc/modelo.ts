import type { Atributo } from '../dados'
import { ATRIBUTOS } from '../dados'
import { TIPOS_DE_DANO } from '../equipamento'

/**
 * O modelo de NPC simplificado (livro básico, p. 302–303), reutilizável: o Veículo de Grupo usa agora
 * e os veículos inimigos (passo 18) usam depois. Só números e texto: nada de ficha completa.
 */

export const ESPECIES_DE_NPC = [
  'construct',
  'demon',
  'elemental',
  'beast',
  'humanoid',
  'monster',
  'undead',
  'plant',
] as const
export type EspecieDeNpc = (typeof ESPECIES_DE_NPC)[number]

export const NOME_DA_ESPECIE: Record<EspecieDeNpc, string> = {
  construct: 'Construto',
  demon: 'Demônio',
  elemental: 'Elemental',
  beast: 'Fera',
  humanoid: 'Humanoide',
  monster: 'Monstro',
  undead: 'Morto-vivo',
  plant: 'Planta',
}

/** Os poderes iniciais por espécie (p. 302). */
export const PODERES_INICIAIS: Record<EspecieDeNpc, number> = {
  construct: 2,
  demon: 3,
  elemental: 2,
  beast: 4,
  humanoid: 3,
  monster: 4,
  undead: 2,
  plant: 3,
}

export const POSTOS_DE_NPC = ['soldier', 'elite', 'champion'] as const
export type PostoDeNpc = (typeof POSTOS_DE_NPC)[number]
export const NOME_DO_POSTO: Record<PostoDeNpc, string> = {
  soldier: 'Soldado',
  elite: 'Elite',
  champion: 'Campeão',
}

export const DADOS = [6, 8, 10, 12] as const
export type Dado = (typeof DADOS)[number]

export const AFINIDADES_DE_NPC = ['vulnerable', 'resistant', 'immune', 'absorb'] as const
export type AfinidadeDeNpc = (typeof AFINIDADES_DE_NPC)[number]

export interface AtaqueDeNpc {
  id: string
  name: string
  attributes: [Atributo, Atributo]
  /** Bônus fixo no Accuracy (além do nível). */
  accuracy: number
  /** O "n" do dano: HR + n. */
  damage: number
  type: string
  ranged: boolean
  notes: string
}

export interface FeiticoDeNpc {
  id: string
  name: string
  cost: number
  target: string
  /** O "n" do dano: HR + n (null = sem dano). */
  damage: number | null
  type: string
  /** Os dois atributos do Magic Check. */
  attributes: [Atributo, Atributo]
  effect: string
  /** Bônus fixo no Magic Check, além do nível. */
  accuracy?: number
}

/** Ajustes fixos de poderes e equipamento (o bestiário traz os números já com eles). */
export interface AjustesDeNpc {
  hp: number
  mp: number
  defense: number
  magicDefense: number
  initiative: number
  /**
   * PV e PM de poderes (Mais Pontos de Vida, Conjurador), somados antes da patente multiplicar (p. 295):
   * no elite e no campeão entram na conta do soldado. `hp` e `mp` somam no valor final.
   */
  powerHp: number
  powerMp: number
}
export const SEM_AJUSTES: AjustesDeNpc = {
  hp: 0,
  mp: 0,
  defense: 0,
  magicDefense: 0,
  initiative: 0,
  powerHp: 0,
  powerMp: 0,
}

export interface RegraDeNpc {
  id: string
  name: string
  text: string
}

export interface DadosDoNpc {
  name: string
  level: number
  species: EspecieDeNpc
  rank: PostoDeNpc
  /** Soldados substituídos (só Campeão). */
  replaces: number
  attributes: Record<Atributo, Dado>
  /** Os atributos que subiram um passo nos níveis 20, 40 e 60 (um por faixa; livro, p. 302). */
  raises: Atributo[]
  /** Afinidade por tipo de dano ('' = normal). */
  affinities: Record<string, AfinidadeDeNpc | ''>
  /** Condições às quais o NPC é imune. */
  immunities: string[]
  attacks: AtaqueDeNpc[]
  spells: FeiticoDeNpc[]
  specials: RegraDeNpc[]
  notes: string
  adjust: AjustesDeNpc
}

/** O que cada uso do modelo acrescenta ou limita (o Veículo de Grupo, p. 66). */
export interface PerfilDeNpc {
  maxAttacks: number | null
  extraPowers: number
  extraDamage: number
  noInitiative: boolean
  /** Bônus fixo nos Accuracy e Magic Checks (o familiar do Diabolist, +3). */
  extraAccuracy?: number
  /** O nível de quem tem o familiar: troca a conta dos PV (`hpDoFamiliar`). */
  ownerLevel?: number
}

export const PERFIL_COMUM: PerfilDeNpc = {
  maxAttacks: null,
  extraPowers: 0,
  extraDamage: 0,
  noInitiative: false,
}

/** O Veículo de Grupo: até 3 ataques básicos, +3 poderes, +5 de dano, sem Iniciativa. */
export const PERFIL_DO_VEICULO: PerfilDeNpc = {
  maxAttacks: 3,
  extraPowers: 3,
  extraDamage: 5,
  noInitiative: true,
}

/**
 * O familiar do Diabolist (Atlas Techno Fantasy, p. 122): demônio de nível 5 que não sobe, sem
 * Initiative, no máximo 2 ataques básicos, +3 nos Accuracy e Magic Checks e um poder extra nos
 * níveis 20 e 40 de quem o tem.
 */
export const perfilDoFamiliar = (nivelDoDono: number): PerfilDeNpc => ({
  maxAttacks: 2,
  extraPowers: Math.min(2, faixasDeNivel(nivelDoDono)),
  extraDamage: 0,
  noInitiative: true,
  extraAccuracy: 3,
  ownerLevel: nivelDoDono,
})

/** PV máximos do familiar: 5 × o dado base de MIG + metade do nível do dono (arredondado para baixo). */
export const hpDoFamiliar = (mig: number, nivelDoDono: number) =>
  5 * mig + Math.floor(nivelDoDono / 2)

export const NIVEL_DO_NPC = { min: 5, max: 60 } as const

export function npcVazio(nome = ''): DadosDoNpc {
  return {
    name: nome,
    level: 5,
    species: 'construct',
    rank: 'soldier',
    replaces: 1,
    attributes: { dex: 8, ins: 8, mig: 8, wlp: 8 },
    raises: [],
    affinities: {},
    immunities: [],
    attacks: [],
    spells: [],
    specials: [],
    notes: '',
    adjust: { ...SEM_AJUSTES },
  }
}

const inteiro = (x: unknown, min: number, max: number, padrao: number) => {
  const n = typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : padrao
  return Math.min(max, Math.max(min, n))
}
const texto = (x: unknown, max = 400) => (typeof x === 'string' ? x.slice(0, max) : '')
const dado = (x: unknown): Dado =>
  (DADOS as readonly number[]).includes(x as number) ? (x as Dado) : 8
const lista = <T>(x: unknown, max: number, f: (o: Record<string, unknown>) => T): T[] =>
  Array.isArray(x)
    ? x
        .filter((o): o is Record<string, unknown> => !!o && typeof o === 'object')
        .slice(0, max)
        .map(f)
    : []

/** Lê o `data` guardado (qualquer coisa) como um NPC válido; o que faltar vira o padrão. */
export function normalizarNpc(bruto: unknown): DadosDoNpc {
  const o = (bruto && typeof bruto === 'object' ? bruto : {}) as Record<string, unknown>
  const a = (o.attributes && typeof o.attributes === 'object' ? o.attributes : {}) as Record<
    string,
    unknown
  >
  const aff = (o.affinities && typeof o.affinities === 'object' ? o.affinities : {}) as Record<
    string,
    unknown
  >
  const ajuste = (o.adjust && typeof o.adjust === 'object' ? o.adjust : {}) as Record<
    string,
    unknown
  >
  const atributo = (x: unknown, p: Atributo): Atributo =>
    (ATRIBUTOS as readonly string[]).includes(x as string) ? (x as Atributo) : p
  return {
    name: texto(o.name, 80),
    level: inteiro(o.level, NIVEL_DO_NPC.min, NIVEL_DO_NPC.max, 5),
    species: (ESPECIES_DE_NPC as readonly string[]).includes(o.species as string)
      ? (o.species as EspecieDeNpc)
      : 'construct',
    rank: (POSTOS_DE_NPC as readonly string[]).includes(o.rank as string)
      ? (o.rank as PostoDeNpc)
      : 'soldier',
    replaces: inteiro(o.replaces, 1, 10, 1),
    attributes: { dex: dado(a.dex), ins: dado(a.ins), mig: dado(a.mig), wlp: dado(a.wlp) },
    raises: Array.isArray(o.raises) ? o.raises.map((x) => atributo(x, 'dex')).slice(0, 3) : [],
    affinities: Object.fromEntries(
      TIPOS_DE_DANO.flatMap((t) =>
        (AFINIDADES_DE_NPC as readonly string[]).includes(aff[t] as string) ? [[t, aff[t]]] : [],
      ),
    ) as DadosDoNpc['affinities'],
    immunities: Array.isArray(o.immunities)
      ? o.immunities.filter((x) => typeof x === 'string').slice(0, 12)
      : [],
    attacks: lista(o.attacks, 12, (x) => ({
      id: texto(x.id, 40),
      name: texto(x.name, 80),
      attributes: [
        atributo((x.attributes as unknown[])?.[0], 'dex'),
        atributo((x.attributes as unknown[])?.[1], 'mig'),
      ],
      accuracy: inteiro(x.accuracy, -9, 20, 0),
      damage: inteiro(x.damage, 0, 99, 5),
      type: texto(x.type, 20) || 'physical',
      ranged: x.ranged === true,
      notes: texto(x.notes),
    })),
    spells: lista(o.spells, 12, (x) => ({
      id: texto(x.id, 40),
      name: texto(x.name, 80),
      cost: inteiro(x.cost, 0, 999, 10),
      target: texto(x.target, 80),
      damage: x.damage === null || x.damage === undefined ? null : inteiro(x.damage, 0, 99, 0),
      type: texto(x.type, 20) || 'physical',
      attributes: [
        atributo((x.attributes as unknown[])?.[0], 'ins'),
        atributo((x.attributes as unknown[])?.[1], 'wlp'),
      ],
      effect: texto(x.effect, 600),
      accuracy: inteiro(x.accuracy, -9, 20, 0),
    })),
    specials: lista(o.specials, 20, (x) => ({
      id: texto(x.id, 40),
      name: texto(x.name, 80),
      text: texto(x.text, 800),
    })),
    notes: texto(o.notes, 1000),
    adjust: {
      hp: inteiro(ajuste.hp, -999, 9999, 0),
      mp: inteiro(ajuste.mp, -999, 9999, 0),
      defense: inteiro(ajuste.defense, -99, 99, 0),
      magicDefense: inteiro(ajuste.magicDefense, -99, 99, 0),
      initiative: inteiro(ajuste.initiative, -99, 99, 0),
      powerHp: inteiro(ajuste.powerHp, -999, 9999, 0),
      powerMp: inteiro(ajuste.powerMp, -999, 9999, 0),
    },
  }
}

// ---------------------------------------------------------------- contas (p. 302–303)

const passo = (d: Dado, n: number): Dado =>
  DADOS[Math.min(DADOS.length - 1, DADOS.indexOf(d) + n)] ?? d

/** Quantas vezes o nível passou de 20, 40 e 60: cada uma sobe um passo em cada atributo e dá dano. */
export const faixasDeNivel = (nivel: number) =>
  nivel >= 60 ? 3 : nivel >= 40 ? 2 : nivel >= 20 ? 1 : 0

/**
 * Os dados base de agora: os escolhidos, mais um passo em cada atributo que subiu (um por faixa de
 * nível já alcançada; máximo d12).
 */
export function atributosDoNpc(
  base: Record<Atributo, Dado>,
  raises: Atributo[],
  nivel: number,
): Record<Atributo, Dado> {
  const valem = raises.slice(0, faixasDeNivel(nivel))
  return Object.fromEntries(
    ATRIBUTOS.map((a) => [a, passo(base[a], valem.filter((x) => x === a).length)]),
  ) as Record<Atributo, Dado>
}

export interface NpcCalculado {
  atributos: Record<Atributo, Dado>
  hpMax: number
  crise: number
  mpMax: number
  iniciativa: number | null
  defesa: number
  defesaMagica: number
  bonusDePrecisao: number
  bonusDeDano: number
  poderes: number
  ataques: {
    id: string
    nome: string
    precisao: string
    dano: number
    tipo: string
    distancia: boolean
    notas: string
  }[]
}

export function calcularNpc(d: DadosDoNpc, perfil: PerfilDeNpc = PERFIL_COMUM): NpcCalculado {
  const faixas = faixasDeNivel(d.level)
  const atributos = atributosDoNpc(d.attributes, d.raises, d.level)
  const elite = d.rank === 'elite'
  const campeao = d.rank === 'champion'
  const soldados = campeao ? d.replaces : 1
  const hpBase =
    (perfil.ownerLevel != null
      ? hpDoFamiliar(atributos.mig, perfil.ownerLevel)
      : 2 * d.level + 5 * atributos.mig) + d.adjust.powerHp
  const hpMax = (elite ? hpBase * 2 : campeao ? hpBase * soldados : hpBase) + d.adjust.hp
  const mpBase = d.level + 5 * atributos.wlp + d.adjust.powerMp
  const mpMax = (campeao ? mpBase * 2 : mpBase) + d.adjust.mp
  const bonusDePrecisao = Math.floor(d.level / 10) + (perfil.extraAccuracy ?? 0)
  const bonusDeDano = faixas * 5 + perfil.extraDamage
  const iniciativa = perfil.noInitiative
    ? null
    : Math.floor((atributos.dex + atributos.ins) / 2) +
      (elite ? 2 : campeao ? soldados : 0) +
      d.adjust.initiative
  const ataques = d.attacks.slice(0, perfil.maxAttacks ?? d.attacks.length).map((a) => ({
    id: a.id,
    nome: a.name,
    precisao: `${a.attributes.map((x) => `d${atributos[x]}`).join(' + ')} + ${bonusDePrecisao + a.accuracy}`,
    dano: a.damage + bonusDeDano,
    tipo: a.type,
    distancia: a.ranged,
    notas: a.notes,
  }))
  return {
    atributos,
    hpMax,
    crise: Math.floor(hpMax / 2),
    mpMax,
    iniciativa,
    defesa: atributos.dex + d.adjust.defense,
    defesaMagica: atributos.ins + d.adjust.magicDefense,
    bonusDePrecisao,
    bonusDeDano,
    poderes:
      PODERES_INICIAIS[d.species] +
      Math.floor(d.level / 10) +
      (elite ? 1 : campeao ? soldados : 0) +
      perfil.extraPowers,
    ataques,
  }
}
