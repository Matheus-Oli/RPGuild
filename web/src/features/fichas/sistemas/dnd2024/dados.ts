import { z } from 'zod'

/**
 * Estrutura do `data` da ficha de D&D 2024 (o front define; a API não valida). Só as ENTRADAS:
 * tudo o que dá para calcular (modificadores, bônus, passivas, carga, CD) sai de `calculos.ts`.
 * Chaves em inglês e camelCase, como o resto do contrato. A estrutura está no `web/README.md`.
 */

export const VERSAO = 1

// Cada campo tem o seu padrão: chave que falta ou valor inválido vira o padrão na leitura
// (o que veio continua gravado na API até o campo ser editado).
const inteiro = (min: number, max: number, padrao: number) =>
  z.number().int().min(min).max(max).catch(padrao)
const texto = (padrao = '') => z.string().catch(padrao)
const simNao = (padrao = false) => z.boolean().catch(padrao)

function objeto<S extends z.ZodRawShape>(forma: S) {
  const o = z.object(forma)
  return o.catch(() => o.parse({}))
}

/** Lista que descarta só os itens que não dá para ler. */
function lista<T extends z.ZodType>(item: T) {
  return z
    .unknown()
    .transform((v): z.output<T>[] =>
      Array.isArray(v)
        ? v.flatMap((x) => {
            const r = item.safeParse(x)
            return r.success ? [r.data] : []
          })
        : [],
    )
    .catch([])
}

/** Item de lista: o objeto precisa existir; o `id` que falta é preenchido em `lerDados`. */
const item = <S extends z.ZodRawShape>(forma: S) => z.object({ id: texto(), ...forma })

export const ATRIBUTOS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
export type Atributo = (typeof ATRIBUTOS)[number]

export const PERICIAS = [
  'acrobatics',
  'animalHandling',
  'arcana',
  'athletics',
  'deception',
  'history',
  'insight',
  'intimidation',
  'investigation',
  'medicine',
  'nature',
  'perception',
  'performance',
  'persuasion',
  'religion',
  'sleightOfHand',
  'stealth',
  'survival',
] as const
export type Pericia = (typeof PERICIAS)[number]

export const CONDICOES = [
  'blinded',
  'charmed',
  'deafened',
  'frightened',
  'grappled',
  'incapacitated',
  'invisible',
  'paralyzed',
  'petrified',
  'poisoned',
  'prone',
  'restrained',
  'stunned',
  'unconscious',
] as const
export type Condicao = (typeof CONDICOES)[number]

export const NIVEIS_DE_SALVAGUARDA = ['none', 'proficient'] as const
export const NIVEIS_DE_PERICIA = ['none', 'proficient', 'expert'] as const
export const TIPOS_DE_DEFESA = ['resistance', 'immunity', 'vulnerability', 'advantage'] as const
export const TIPOS_DE_PROFICIENCIA = ['armor', 'weapon', 'tool', 'language', 'other'] as const
export const TIPOS_DE_COMPANHEIRO = ['companion', 'mount', 'familiar', 'other'] as const
export const DADOS_DE_VIDA = ['d6', 'd8', 'd10', 'd12'] as const
export const NIVEIS_DE_MAGIA = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

const porChave = <K extends string, T extends z.ZodType>(chaves: readonly K[], valor: T) =>
  objeto(Object.fromEntries(chaves.map((k) => [k, valor])) as Record<K, T>)

const itemDoInventario = item({
  name: texto(),
  qty: inteiro(0, 99999, 1),
  weight: z.number().min(0).max(99999).catch(0),
  notes: texto(),
  source: z.literal('custom').catch('custom'),
})

export const esquema = z.object({
  version: z.literal(VERSAO).catch(VERSAO),
  system: z.literal('dnd2024').catch('dnd2024'),
  identity: objeto({
    species: texto(),
    className: texto(),
    background: texto(),
    level: inteiro(1, 20, 1),
    xp: z.number().int().min(0).optional().catch(undefined),
  }),
  abilities: porChave(ATRIBUTOS, inteiro(1, 30, 10)),
  saves: porChave(ATRIBUTOS, z.enum(NIVEIS_DE_SALVAGUARDA).catch('none')),
  skills: porChave(PERICIAS, z.enum(NIVEIS_DE_PERICIA).catch('none')),
  hp: objeto({
    current: inteiro(0, 9999, 10),
    max: inteiro(1, 9999, 10),
    temp: inteiro(0, 9999, 0),
  }),
  hitDice: objeto({
    total: inteiro(0, 20, 1),
    used: inteiro(0, 20, 0),
    die: z.enum(DADOS_DE_VIDA).catch('d8'),
  }),
  deathSaves: objeto({ successes: inteiro(0, 3, 0), failures: inteiro(0, 3, 0) }),
  combat: objeto({
    ac: inteiro(0, 99, 10),
    initiativeBonus: inteiro(-99, 99, 0),
    speed: texto('9 m'),
    inspiration: simNao(),
  }),
  conditions: lista(z.enum(CONDICOES)),
  exhaustion: inteiro(0, 6, 0),
  defenses: lista(z.object({ type: z.enum(TIPOS_DE_DEFESA), text: texto() })),
  senses: objeto({ darkvision: texto(), other: texto() }),
  movement: objeto({ swim: texto(), climb: texto(), fly: texto(), size: texto('Médio') }),
  proficiencies: lista(z.object({ type: z.enum(TIPOS_DE_PROFICIENCIA), name: texto() })),
  attacks: lista(
    item({
      name: texto(),
      range: texto(),
      toHit: inteiro(-99, 99, 0),
      damage: texto(),
      damageType: texto(),
      notes: texto(),
    }),
  ),
  spellcasting: objeto({
    ability: z.enum(ATRIBUTOS).catch('int'),
    slots: porChave(NIVEIS_DE_MAGIA, objeto({ max: inteiro(0, 9, 0), used: inteiro(0, 9, 0) })),
    spells: lista(
      item({
        name: texto(),
        level: inteiro(0, 9, 0),
        prepared: simNao(),
        concentration: simNao(),
        /** Dano ou cura que a magia rola ("8d6", "1d8+3"); vazio, nada para rolar. */
        damage: texto(),
        notes: texto(),
      }),
    ),
  }),
  inventory: objeto({ equipment: lista(itemDoInventario), backpack: lista(itemDoInventario) }),
  coins: objeto({
    cp: inteiro(0, 9999999, 0),
    sp: inteiro(0, 9999999, 0),
    gp: inteiro(0, 9999999, 0),
    ep: inteiro(0, 9999999, 0),
    pp: inteiro(0, 9999999, 0),
    showEp: simNao(),
    showPp: simNao(),
  }),
  features: lista(item({ name: texto(), source: texto(), text: texto() })),
  companions: lista(
    item({
      name: texto(),
      type: z.enum(TIPOS_DE_COMPANHEIRO).catch('companion'),
      hp: inteiro(0, 9999, 1),
      ac: inteiro(0, 99, 10),
      speed: texto(),
      notes: texto(),
    }),
  ),
  personality: objeto({
    appearance: texto(),
    personality: texto(),
    allies: texto(),
    enemies: texto(),
    history: texto(),
  }),
})

export type DadosDnd2024 = z.output<typeof esquema>
export type ItemDoInventario = DadosDnd2024['inventory']['equipment'][number]
export type Ataque = DadosDnd2024['attacks'][number]
export type Magia = DadosDnd2024['spellcasting']['spells'][number]
export type Caracteristica = DadosDnd2024['features'][number]
export type Companheiro = DadosDnd2024['companions'][number]
export type Defesa = DadosDnd2024['defenses'][number]
export type Proficiencia = DadosDnd2024['proficiencies'][number]

/** Migra versões antigas do `data` para a atual. Na v1 não há o que migrar. */
function migrar(bruto: Record<string, unknown>): Record<string, unknown> {
  return bruto
}

/** Itens sem `id` ganham um id fixo pela posição (a chave na tela não pode mudar a cada leitura). */
function comIds<T extends { id: string }>(itens: T[], prefixo: string): T[] {
  return itens.map((x, i) => (x.id ? x : { ...x, id: `${prefixo}-${i}` }))
}

/** Lê o `data` da API: `{}`, chave faltando ou valor inválido viram os padrões. */
export function lerDados(bruto: unknown): DadosDnd2024 {
  const objetoBruto =
    typeof bruto === 'object' && bruto !== null && !Array.isArray(bruto)
      ? (bruto as Record<string, unknown>)
      : {}
  const d = esquema.parse(migrar(objetoBruto))
  return {
    ...d,
    attacks: comIds(d.attacks, 'ataque'),
    spellcasting: { ...d.spellcasting, spells: comIds(d.spellcasting.spells, 'magia') },
    inventory: {
      equipment: comIds(d.inventory.equipment, 'equipamento'),
      backpack: comIds(d.inventory.backpack, 'mochila'),
    },
    features: comIds(d.features, 'caracteristica'),
    companions: comIds(d.companions, 'companheiro'),
  }
}

/** O `data` de uma ficha nova. */
export const dadosIniciais = (): DadosDnd2024 => lerDados({})
