import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from './client'

/**
 * Catálogo de conteúdo de um sistema (`/api/systems/{systemSlug}/content`): a listagem leve, o
 * registro completo e o lote. O formato dos registros é o da especificação do Conteúdo D&D
 * (`docs/conteudo-dnd/especificacao.md`, seções 3 a 5). Cache só em memória, por sessão (o
 * TanStack Query); o ETag/304 dos GET o navegador já trata.
 */

/** `homebrew`: criado pelo mestre da campanha; mora na ficha e nunca é pedido à API. */
export type OrigemDoConteudo = '2024' | 'legacy' | 'homebrew'

/** Referência a um registro do catálogo (seção 12.16). */
export interface Ref {
  type: string
  slug: string
  origin: OrigemDoConteudo
}

// ---- Vocabulário comum (seção 4) ----

type AtributoDoConteudo = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'
type Movimento = 'walk' | 'swim' | 'climb' | 'fly' | 'burrow'
type TipoDeSentido = 'darkvision' | 'blindsight' | 'tremorsense' | 'truesight'
export type Recarga = 'shortRest' | 'longRest' | 'dawn' | 'turn' | 'none'

/**
 * Valor que depende da ficha: o bônus de proficiência, um contador da tabela da classe ou o
 * modificador de um atributo com mínimo (Taumaturgo: mod. de SAB, mínimo +1).
 */
export type ValorVariavel =
  number | string | { counter: string } | { ability: AtributoDoConteudo; min: number }

export interface Efeito {
  target:
    | 'ac'
    | 'attackRoll'
    | 'damageRoll'
    | 'abilityCheck'
    | 'savingThrow'
    | 'd20Test'
    | 'initiative'
    | 'speed'
    | 'hpMax'
    | 'abilityScore'
    | 'spellAttack'
    | 'spellSaveDc'
    | 'passive'
    | 'sense'
    | 'damageTaken'
    | 'conditionImmunity'
    | 'concentration'
    | 'actions'
    | 'speech'
    | 'critical'
    | 'carryingCapacity'
    | 'hitPointDice'
  side?: 'self' | 'against'
  mode:
    | 'bonus'
    | 'penalty'
    | 'set'
    | 'setMin'
    | 'reduce'
    | 'multiply'
    | 'advantage'
    | 'disadvantage'
    | 'autoFail'
    | 'autoCrit'
    | 'resistance'
    | 'immunity'
    | 'vulnerability'
    | 'ends'
    | 'blocked'
  value?: ValorVariavel
  perLevel?: number
  abilities?: AtributoDoConteudo[]
  skills?: string[]
  damageTypes?: string[]
  attackKind?: 'melee' | 'ranged' | 'weapon' | 'spell' | 'unarmed'
  movement?: Movimento
  senseKind?: TipoDeSentido
  rangeMeters?: number
  requires?: {
    attuned?: boolean
    equipped?: boolean
    wielded?: boolean
    active?: string
    noArmor?: boolean
    noShield?: boolean
    noHeavyArmor?: boolean
    wearingArmor?: boolean
    notIncapacitated?: boolean
  }
  max?: number
  /** Condição em PT-BR: o efeito com `when` é só lembrete, o motor não aplica. */
  when?: string
}

export type Usos =
  | number
  | 'profBonus'
  | { ability: AtributoDoConteudo; min: number }
  | { byLevel: Record<string, number> }
  | { counter: string }
  | { perClassLevel: number }

export interface Concessoes {
  savingThrows?: AtributoDoConteudo[]
  skills?: string[]
  expertise?: string[]
  armor?: ('light' | 'medium' | 'heavy' | 'shield')[]
  weapons?: string[]
  tools?: string[]
  languages?: string[]
  senses?: { kind: TipoDeSentido; meters: number }[]
  speeds?: { kind: Movimento; meters: number | 'equalWalk' }[]
  spells?: {
    slug: string
    origin?: OrigemDoConteudo
    atLevel?: number
    alwaysPrepared?: boolean
    /** `resource`: o id do recurso da classe que conta os usos (Marca do Caçador grátis). */
    freeCasts?: { uses: Usos; recharge: Recarga; resource?: string }
    ability?: AtributoDoConteudo | 'choice'
  }[]
  feats?: string[]
  features?: string[]
  resistances?: string[]
  weaponsIfProficient?: string[]
}

export interface Escolha {
  id: string
  label: string
  kind:
    | 'skill'
    | 'tool'
    | 'language'
    | 'ability'
    | 'abilityIncrease'
    | 'feat'
    | 'spell'
    | 'equipment'
    | 'weaponMastery'
    | 'expertise'
    | 'subspecies'
    | 'option'
  /**
   * Número, contador da tabela da classe, a quantidade por nível da classe (Metamagia) ou, no
   * grimório do Mago, o começo e quantas por nível.
   */
  choose:
    | number
    | { counter: string }
    | { start: number; perLevel: number }
    | { byClassLevel: Record<string, number> }
  /** Lista fechada, filtro do catálogo ou as opções de outra escolha do mesmo registro. */
  from: string[] | { filter: Record<string, unknown> } | { choice: string }
  atLevel?: number
  /** Nível da classe em que a escolha aparece (Arcana Mística: 11, 13, 15, 17). */
  atClassLevel?: number
  recommended?: string | string[]
  /** Como a magia escolhida é concedida (Iniciado em Magia: sempre preparada, 1 uso grátis). */
  grantsAs?: { alwaysPrepared?: boolean }
}

export interface Recurso {
  id: string
  name: string
  max: Usos
  recharge: Recarga
  partialRecharge?: { on: Recarga; amount: number }
  /** A recarga muda a partir de um nível da classe (Inspiração de Bardo: descanso curto no 5). */
  rechargeFromLevel?: Record<string, Recarga>
  pool?: boolean
}

export interface Distancia {
  kind: 'self' | 'touch' | 'distance' | 'sight' | 'unlimited' | 'special'
  meters?: number
  longMeters?: number
}

export interface Area {
  shape: 'cone' | 'cube' | 'cylinder' | 'emanation' | 'line' | 'sphere' | 'square' | 'circle'
  sizeMeters: number
  heightMeters?: number
  widthMeters?: number
}

export interface Duracao {
  kind: 'instant' | 'timed' | 'untilDispelled' | 'special'
  amount?: number
  unit?: 'round' | 'minute' | 'hour' | 'day'
  upTo?: boolean
}

export interface Custo {
  amount: number
  coin: 'cp' | 'sp' | 'ep' | 'gp' | 'pp'
}

export interface Dano {
  dice: string
  type: string
  bonus?: 'abilityMod' | number
}

export interface Ativacao {
  id: string
  name: string
  action: 'action' | 'bonusAction' | 'reaction' | 'free' | 'special'
  reactionTrigger?: string
  cost?: ({ resource: string; amount: number } | { spellSlot: number | 'any' })[]
  concentration?: boolean
  duration?: { amount: number; unit: 'round' | 'minute' | 'hour' } | 'untilEnded'
  effects?: Efeito[]
  endsWhen?: string[]
  grants?: Concessoes
  area?: Area[]
  save?: {
    ability: AtributoDoConteudo
    dc: number | string
    onSuccess: 'half' | 'none' | 'special'
  }
  damage?: { type: string; dice?: string; byCharacterLevel?: Record<string, string> }
  tempHp?: number | 'profBonus' | { perClassLevel: number }
  size?: string
  /** A ativação impede conjurar ou concentrar enquanto ligada (Fúria). */
  blocksSpellcasting?: boolean
  blocksConcentration?: boolean
  healing?: unknown
  [campo: string]: unknown
}

/** Fórmula de CA de uma característica (Defesa sem Armadura etc.). */
export interface FormulaDeCa {
  base: number
  add: AtributoDoConteudo[]
  requires?: { noArmor?: boolean; noShield?: boolean }
  allowsShield?: boolean
}

// ---- Tipos de registro (seção 5) ----

/** Campos comuns a todo `data` (seção 3). */
export interface DadosComuns {
  originalName?: string
  description?: string
  summary?: string
  source?: { document: string; section: string; sourceIndex: string }
}

export interface DadosDeClasse extends DadosComuns {
  key: string
  hitDie: 'd6' | 'd8' | 'd10' | 'd12'
  primaryAbilities: AtributoDoConteudo[]
  savingThrows: AtributoDoConteudo[]
  grants?: Concessoes
  choices?: Escolha[]
  startingEquipment?: unknown[]
  multiclass?: {
    prerequisites: { abilities: Partial<Record<AtributoDoConteudo, number>>; any?: boolean }
    grants?: Concessoes
    choices?: Escolha[]
  }
  spellcasting?: {
    ability: AtributoDoConteudo
    progression: 'full' | 'half' | 'third' | 'pact'
    preparation: 'prepared' | 'spellbook'
    focus?: string
    ritualCasting?: boolean
    slotRecharge?: 'shortRest'
  }
  subclassLevel?: number
  subclasses?: string[]
  resources?: Recurso[]
  progression: {
    level: number
    profBonus: number
    /** Slugs de `feature`; `{ subclassFeature: true }` marca o nível em que a subclasse dá algo. */
    features: (string | { subclassFeature: true })[]
    cantrips?: number
    preparedSpells?: number
    spellbookAdds?: number
    slots?: number[]
    pactSlots?: { count: number; level: number }
    counters?: Record<string, number | string>
  }[]
  spellList?: Record<string, string[]>
}

export interface DadosDeSubclasse extends DadosComuns {
  key: string
  class: string
  progression: { level: number; features: string[] }[]
  alwaysPreparedSpells?: { level: number; spells: string[] }[]
  resources?: Recurso[]
}

export interface DadosDeCaracteristica extends DadosComuns {
  key: string
  owner: { class: string; subclass?: string; level: number }
  optionOf?: string
  prerequisites?: Record<string, unknown>
  repeatable?: boolean
  featureKey?: string
  effects?: Efeito[]
  grants?: Concessoes
  choices?: Escolha[]
  resources?: Recurso[]
  /** Uma ativação, ou uma lista (Canalizar Divindade tem duas). */
  activation?: Ativacao | Ativacao[]
  acFormula?: FormulaDeCa
  /** Resiliência Dracônica: PV a mais no nível 3 da classe e +N por nível da classe depois dele. */
  hpBonus?: { atLevel3?: number; perClassLevelAfter?: number }
  /** Os outros campos estruturados (lote 7) o motor ainda não usa. */
  [campo: string]: unknown
}

export interface Traco {
  name: string
  description?: string
  atLevel?: number
  effects?: Efeito[]
  grants?: Concessoes
  choices?: Escolha[]
  resources?: Recurso[]
  activation?: Ativacao
  [campo: string]: unknown
}

export interface DadosDeEspecie extends DadosComuns {
  key: string
  creatureType: string
  sizeOptions: string[]
  sizeText?: string
  speedMeters: number
  traits: Traco[]
  subspecies?: string[]
  subspeciesLabel?: string
  choices?: Escolha[]
  /** Legacy: ignorado nas regras de 2024 (12.14). */
  abilityBonuses?: Partial<Record<AtributoDoConteudo, number>>
  languages?: string[]
}

export interface DadosDeSubespecie extends DadosComuns {
  key: string
  species: string
  traits: Traco[]
  damageType?: string
  spellcastingChoice?: unknown
  /** Legacy: ignorado nas regras de 2024 (12.14). */
  abilityBonuses?: Partial<Record<AtributoDoConteudo, number>>
}

export interface DadosDeAntecedente extends DadosComuns {
  key: string
  abilityOptions?: AtributoDoConteudo[]
  feat?: { slug: string; option?: unknown }
  grants?: Concessoes
  choices?: Escolha[]
  startingEquipment?: unknown[]
  feature?: { name: string; description: string }
}

export interface DadosDeTalento extends DadosComuns {
  key: string
  category: 'origin' | 'general' | 'fightingStyle' | 'epicBoon'
  prerequisites?: Record<string, unknown>
  repeatable?: boolean
  abilityIncrease?:
    | { choose: number; from: AtributoDoConteudo[]; amount: number; max: number }
    | { mode: 'plus2OrPlus1x2'; from: AtributoDoConteudo[]; max: number }
  effects?: Efeito[]
  grants?: Concessoes
  choices?: Escolha[]
  resources?: Recurso[]
  activation?: Ativacao
  [campo: string]: unknown
}

export interface DadosDeMagia extends DadosComuns {
  key: string
  level: number
  school: string
  classes: string[]
  subclasses?: string[]
  castingTime: {
    action: 'action' | 'bonusAction' | 'reaction' | 'time'
    amount?: number
    unit?: 'minute' | 'hour'
    reactionTrigger?: string
  }
  ritual: boolean
  range: Distancia
  area?: Area
  components: {
    verbal: boolean
    somatic: boolean
    material: boolean
    materialText?: string
    materialCost?: Custo
    consumed?: boolean
  }
  duration: Duracao
  concentration: boolean
  attack?: 'melee' | 'ranged'
  save?: { ability: AtributoDoConteudo; onSuccess: 'half' | 'none' | 'special' }
  damage?: Record<string, unknown>[]
  healing?: Record<string, unknown>
  higherLevels?: string
  effects?: Efeito[]
  activation?: Ativacao & Record<string, unknown>
}

export interface DadosDeEquipamento extends DadosComuns {
  key: string
  kind:
    | 'weapon'
    | 'armor'
    | 'shield'
    | 'gear'
    | 'ammunition'
    | 'focus'
    | 'tool'
    | 'pack'
    | 'mount'
    | 'tack'
    | 'vehicle'
    | 'poison'
    | 'service'
    | 'lifestyle'
  categories: string[]
  cost?: Custo
  weightKg?: number
  quantity?: number
  // Arma
  weaponCategory?: 'simple' | 'martial'
  weaponRange?: 'melee' | 'ranged'
  damage?: Dano
  versatileDamage?: string
  properties?: string[]
  range?: Distancia
  mastery?: string
  // Armadura e escudo
  armorCategory?: 'light' | 'medium' | 'heavy'
  baseAc?: number
  /** `null` = Destreza inteira; `0` = sem Destreza. */
  dexCap?: number | null
  strMinimum?: number | null
  stealthDisadvantage?: boolean
  acBonus?: number
  // Ferramenta
  toolCategory?: 'artisan' | 'gaming' | 'musical' | 'other'
  ability?: AtributoDoConteudo
  [campo: string]: unknown
}

export interface DadosDeItemMagico extends DadosComuns {
  key: string
  itemKind:
    | 'armor'
    | 'weapon'
    | 'ammunition'
    | 'potion'
    | 'ring'
    | 'rod'
    | 'scroll'
    | 'staff'
    | 'wand'
    | 'wondrous'
    | 'shield'
  baseItem?: {
    kind: string
    text: string
    slugs?: string[]
    filter?: Record<string, unknown>
  } | null
  rarity: string | { byVariant: Record<string, string> }
  attunement: { required: boolean; by?: string; classes?: string[]; spellcaster?: boolean }
  charges?: { max: number | string; recharge?: 'dawn'; regain?: string; lastChargeRoll?: boolean }
  variantOf?: string | null
  cursed?: boolean
  consumable?: boolean
  effects?: Efeito[]
  grants?: Concessoes
  resources?: Recurso[]
  activation?: Ativacao[]
  spells?: Record<string, unknown>[]
  creatures?: string[]
}

export interface DadosDeMonstro extends DadosComuns {
  key: string
  size: string | string[]
  creatureType: string
  alignment: string
  header: string
  ac: { value: number }[]
  hp: { average: number; formula: string }
  speedMeters: Partial<Record<Movimento, number>>
  speedText: string
  abilities: Record<AtributoDoConteudo, number>
  initiative: { bonus: number; score: number }
  passivePerception: number
  cr: string
  xp: number
  profBonus: number
  [campo: string]: unknown
}

export interface DadosDeCondicao extends DadosComuns {
  key: string
  includes?: string[]
  effects?: Efeito[]
  stacking?: { maxLevel: number; fatalAt: number; removedPerLongRest: number }
}

export interface DadosDePericia extends DadosComuns {
  key: string
  ability: AtributoDoConteudo
}

export interface DadosDeTamanho extends DadosComuns {
  key: string
  spaceMeters: number
  carryMultiplier: number
}

export interface DadosDeTabela extends DadosComuns {
  key: string
  columns: { key: string; label: string }[]
  rows: Record<string, unknown>[]
}

/** O `data` de cada `type`. Os tipos de referência sem campo próprio ficam com `key`. */
export interface DadosPorTipo {
  class: DadosDeClasse
  subclass: DadosDeSubclasse
  feature: DadosDeCaracteristica
  species: DadosDeEspecie
  subspecies: DadosDeSubespecie
  background: DadosDeAntecedente
  feat: DadosDeTalento
  spell: DadosDeMagia
  equipment: DadosDeEquipamento
  magicItem: DadosDeItemMagico
  monster: DadosDeMonstro
  condition: DadosDeCondicao
  skill: DadosDePericia
  size: DadosDeTamanho
  table: DadosDeTabela
  ability: DadosComuns & { key: string; abbreviation: string; skills: string[] }
  language: DadosComuns & { key: string; rare?: boolean }
  damageType: DadosComuns & { key: string }
  weaponProperty: DadosComuns & { key: string }
  weaponMastery: DadosComuns & { key: string; effects?: Efeito[] }
  magicSchool: DadosComuns & { key: string }
  alignment: DadosComuns & { key: string; abbreviation: string }
  creatureType: DadosComuns & { key: string }
  rarity: DadosComuns & { key: string }
  action: DadosComuns & { key: string; effects?: Efeito[] }
  rule: DadosComuns & { key: string; tags: string[]; seeAlso: string[] }
}

export type TipoDoConteudo = keyof DadosPorTipo

/** Um registro completo (`GET .../content/{type}/{origin}/{slug}` e os itens do lote). */
export interface RegistroDoConteudo<T extends TipoDoConteudo = TipoDoConteudo> {
  type: T
  slug: string
  origin: OrigemDoConteudo
  name: string
  version: number
  data: DadosPorTipo[T]
}

/** Um item da listagem leve (mais os campos de filtro do tipo, como `level` ou `kind`). */
export interface ItemDaListagem {
  type: TipoDoConteudo
  slug: string
  origin: OrigemDoConteudo
  name: string
  originalName: string | null
  version: number
  summary: string | null
  [filtro: string]: unknown
}

export interface FiltrosDaListagem {
  origin?: OrigemDoConteudo
  /** Busca no nome (mín. 2 caracteres). */
  q?: string
  /** Filtros do tipo (`level`, `school`, `class`, `kind`, `rarity`, `cr`, `creatureType`, `category`). */
  [filtro: string]: string | number | undefined
}

/** O máximo de refs por chamada do lote (o resto vai em outras chamadas). */
export const MAXIMO_DO_LOTE = 500

const base = (sistema: string) => `/api/systems/${encodeURIComponent(sistema)}/content`

/** `GET /api/systems/{sistema}/content?type=...`: a listagem leve, sem paginação. */
export function listarConteudo(
  sistema: string,
  tipo: TipoDoConteudo,
  filtros: FiltrosDaListagem = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ type: tipo })
  for (const [chave, valor] of Object.entries(filtros))
    if (valor !== undefined && valor !== '') query.set(chave, String(valor))
  return api<ItemDaListagem[]>(`${base(sistema)}?${query}`, { signal })
}

/** `GET /api/systems/{sistema}/content/{type}/{origin}/{slug}`: o registro completo. */
export async function buscarRegistro(sistema: string, ref: Ref, signal?: AbortSignal) {
  const { type, origin, slug } = ref
  if (origin === 'homebrew') {
    const proprio = registroProprio(ref)
    if (!proprio) throw new Error('Criação não encontrada.')
    return proprio
  }
  return api<RegistroDoConteudo>(
    `${base(sistema)}/${encodeURIComponent(type)}/${origin}/${encodeURIComponent(slug)}`,
    { signal },
  )
}

export interface RespostaDoLote {
  items: RegistroDoConteudo[]
  notFound: Ref[]
}

/** `POST /api/systems/{sistema}/content/batch`, em lotes de até 500 refs. */
export async function buscarEmLote(
  sistema: string,
  refs: Ref[],
  signal?: AbortSignal,
): Promise<RespostaDoLote> {
  const partes: Ref[][] = []
  for (let i = 0; i < refs.length; i += MAXIMO_DO_LOTE)
    partes.push(refs.slice(i, i + MAXIMO_DO_LOTE))
  const respostas = await Promise.all(
    partes.map((p) =>
      api<RespostaDoLote>(`${base(sistema)}/batch`, {
        method: 'POST',
        body: { refs: p.map(({ type, slug, origin }) => ({ type, slug, origin })) },
        signal,
      }),
    ),
  )
  return {
    items: respostas.flatMap((r) => r.items),
    notFound: respostas.flatMap((r) => r.notFound),
  }
}

// ---- Registros próprios (homebrew) ----

const PREFIXO_DO_HOMEBREW = 'hb-'

/** Um slug novo a cada vez que o mestre salva: o mesmo slug é sempre o mesmo conteúdo. */
export const novoSlugDoHomebrew = () => `${PREFIXO_DO_HOMEBREW}${crypto.randomUUID()}`

/** A origem de um slug solto (as escolhas da ficha guardam só o slug). */
export const origemDoSlug = (slug: string): OrigemDoConteudo =>
  slug.startsWith(PREFIXO_DO_HOMEBREW) ? 'homebrew' : '2024'

const proprios = new Map<string, RegistroDoConteudo>()

/** Os registros do homebrew que a tela conhece (os da ficha aberta e os da campanha). */
export function guardarProprios(registros: RegistroDoConteudo[]) {
  for (const r of registros) proprios.set(textoDaRef(r), r)
}

export const registroProprio = (ref: Ref) => proprios.get(textoDaRef(ref)) ?? null

// ---- Cache (TanStack Query, só em memória) ----

/** O conteúdo só muda em deploy: não fica velho nem sai da memória durante a sessão. */
const PARA_SEMPRE = { staleTime: Infinity, gcTime: Infinity } as const

export const chaveDoConteudo = (sistema: string) => ['conteudo', sistema] as const

export const chaveDaListagem = (
  sistema: string,
  tipo: TipoDoConteudo,
  filtros: FiltrosDaListagem,
) => [...chaveDoConteudo(sistema), 'lista', tipo, filtros] as const

export const chaveDoRegistro = (sistema: string, ref: Ref) =>
  [...chaveDoConteudo(sistema), 'registro', ref.type, ref.origin, ref.slug] as const

/** "type/origin/slug": a chave de uma ref nos mapas do catálogo. */
export const textoDaRef = (ref: Ref) => `${ref.type}/${ref.origin}/${ref.slug}`

/** A listagem leve de um tipo (com filtros e busca). */
export function useListagemDoConteudo(
  sistema: string,
  tipo: TipoDoConteudo,
  filtros: FiltrosDaListagem = {},
  habilitada = true,
) {
  return useQuery({
    queryKey: chaveDaListagem(sistema, tipo, filtros),
    queryFn: ({ signal }) => listarConteudo(sistema, tipo, filtros, signal),
    enabled: habilitada,
    ...PARA_SEMPRE,
  })
}

/** Um registro completo pela ref (null: não busca). */
export function useRegistroDoConteudo(sistema: string, ref: Ref | null) {
  return useQuery({
    queryKey: ref ? chaveDoRegistro(sistema, ref) : [...chaveDoConteudo(sistema), 'registro'],
    queryFn: ({ signal }) => buscarRegistro(sistema, ref!, signal),
    enabled: !!ref,
    ...PARA_SEMPRE,
  })
}

/**
 * Os registros de uma lista de refs, pelo cache de cada registro: só as que ainda não estão na
 * memória vão para o lote. Devolve um mapa `textoDaRef` → registro (null = não existe).
 */
export async function carregarRegistros(
  queryClient: QueryClient,
  sistema: string,
  refs: Ref[],
  signal?: AbortSignal,
): Promise<Map<string, RegistroDoConteudo | null>> {
  queryClient.setQueryDefaults(chaveDoConteudo(sistema), PARA_SEMPRE)
  const achados = new Map<string, RegistroDoConteudo | null>()
  const faltam: Ref[] = []
  for (const ref of refs) {
    const chave = textoDaRef(ref)
    if (achados.has(chave)) continue
    if (ref.origin === 'homebrew') {
      achados.set(chave, registroProprio(ref))
      continue
    }
    const guardado = queryClient.getQueryData<RegistroDoConteudo | null>(
      chaveDoRegistro(sistema, ref),
    )
    if (guardado === undefined) {
      achados.set(chave, null)
      faltam.push(ref)
    } else achados.set(chave, guardado)
  }
  if (faltam.length) {
    const lote = await buscarEmLote(sistema, faltam, signal)
    for (const r of lote.items) {
      achados.set(textoDaRef(r), r)
      queryClient.setQueryData(chaveDoRegistro(sistema, r), r)
    }
    for (const r of lote.notFound) queryClient.setQueryData(chaveDoRegistro(sistema, r), null)
  }
  return achados
}

/** Os registros de uma lista de refs, num lote só (as já guardadas não vão para a API). */
export function useRegistrosEmLote(sistema: string, refs: Ref[]) {
  const queryClient = useQueryClient()
  const chaves = [...new Set(refs.map(textoDaRef))].sort()
  return useQuery({
    queryKey: [...chaveDoConteudo(sistema), 'lote', chaves],
    queryFn: ({ signal }) => carregarRegistros(queryClient, sistema, refs, signal),
    enabled: refs.length > 0,
    ...PARA_SEMPRE,
  })
}
