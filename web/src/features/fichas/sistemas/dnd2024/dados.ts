import { z } from 'zod'

/**
 * Estrutura do `data` da ficha de D&D 2024, versão 2 (seção 12.16 da especificação do Conteúdo
 * D&D; o front define, a API não valida). A ficha guarda as ESCOLHAS do jogador, com referência
 * opcional ao catálogo (`ref`); os números (modificadores, proficiência, salvaguardas, perícias,
 * CA, PV máximo, CD) saem de `calculos.ts`. Chaves em inglês e camelCase, como o resto do
 * contrato. A estrutura está no `web/README.md`.
 */

export const VERSAO = 2

// Cada campo tem o seu padrão: chave que falta ou valor inválido vira o padrão na leitura
// (o que veio continua gravado na API até o campo ser editado).
const inteiro = (min: number, max: number, padrao: number) =>
  z.number().int().min(min).max(max).catch(padrao)
const texto = (padrao = '') => z.string().catch(padrao)
const simNao = (padrao = false) => z.boolean().catch(padrao)
/** Opcional: valor inválido vira "sem valor". */
const opcional = <T extends z.ZodType>(tipo: T) => tipo.optional().catch(undefined)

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

/** Mapa (chave → valor) que descarta só as entradas que não dá para ler. */
function mapa<T extends z.ZodType>(valor: T) {
  return z
    .unknown()
    .transform((v): Record<string, z.output<T>> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
        ? Object.fromEntries(
            Object.entries(v).flatMap(([k, x]) => {
              const r = valor.safeParse(x)
              return r.success ? [[k, r.data]] : []
            }),
          )
        : {},
    )
    .catch({})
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
/** Os tipos da lista do card "Proficiências e idiomas". */
export const TIPOS_DE_PROFICIENCIA = ['armor', 'weapon', 'tool', 'language', 'other'] as const
/** Todos os tipos de `extraProficiencies`: os do card, mais salvaguarda, perícia e especialização. */
export const TIPOS_DE_PROFICIENCIA_EXTRA = [
  ...TIPOS_DE_PROFICIENCIA,
  'skill',
  'save',
  'expertise',
] as const
/** Corpo a corpo, à distância, magia ou desarmado: o `attackKind` dos efeitos. */
export const TIPOS_DE_ATAQUE = ['melee', 'ranged', 'spell', 'unarmed'] as const
export type TipoDeAtaque = (typeof TIPOS_DE_ATAQUE)[number]
export const TIPOS_DE_COMPANHEIRO = ['companion', 'mount', 'familiar', 'other'] as const
export const DADOS_DE_VIDA = ['d6', 'd8', 'd10', 'd12'] as const
export type DadoDeVida = (typeof DADOS_DE_VIDA)[number]
export const NIVEIS_DE_MAGIA = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const
export const TAMANHOS = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'] as const
export type Tamanho = (typeof TAMANHOS)[number]
export const METODOS_DE_ATRIBUTO = ['standard', 'pointBuy', 'rolled', 'manual'] as const
export const ORIGENS_DOS_AUMENTOS = ['background', 'species', 'feat', 'item', 'adjustment'] as const

const porChave = <K extends string, T extends z.ZodType>(chaves: readonly K[], valor: T) =>
  objeto(Object.fromEntries(chaves.map((k) => [k, valor])) as Record<K, T>)

/** O que o mestre cria e a ficha lê como registro do catálogo. */
export const TIPOS_DE_REGISTRO_PROPRIO = [
  'spell',
  'feat',
  'species',
  'background',
  'class',
  'subclass',
] as const

/** Referência a um registro do catálogo (`GET /api/systems/dnd2024/content/{type}/{origin}/{slug}`). */
const esquemaDaRef = z.object({
  type: z.string().min(1),
  slug: z.string().min(1),
  origin: z.enum(['2024', 'legacy', 'homebrew']),
})
export type Ref = z.output<typeof esquemaDaRef>
const ref = opcional(esquemaDaRef)

const itemDoInventario = item({
  ref,
  /** A armadura ou o escudo comum de um item mágico que serve em várias bases (Armadura +1). */
  baseRef: ref,
  name: texto(),
  qty: inteiro(0, 99999, 1),
  weight: z.number().min(0).max(99999).catch(0),
  notes: texto(),
  equipped: simNao(),
  attuned: simNao(),
  /** Veio do Homebrew da campanha (aba "Do mestre"): a linha mostra "mestre". */
  fromGm: opcional(z.boolean()),
})

const classe = z.object({
  ref,
  name: texto(),
  subclassRef: ref,
  level: inteiro(1, 20, 1),
  hitDie: z.enum(DADOS_DE_VIDA).catch('d8'),
  /** PV de cada nível dessa classe (fixo ou rolado), sem a CON; o [0] é o 1º nível dela. */
  hpByLevel: lista(z.number().int().min(0).max(99)),
})

const velocidade = opcional(z.number().min(0).max(999))

export const esquema = z.object({
  version: z.literal(VERSAO).catch(VERSAO),
  system: z.literal('dnd2024').catch('dnd2024'),
  identity: objeto({
    speciesRef: ref,
    subspeciesRef: ref,
    backgroundRef: ref,
    /** Espécie e antecedente da ficha sem `ref` (customizada). */
    speciesText: texto(),
    backgroundText: texto(),
    /** O [0] é a classe inicial. */
    classes: lista(classe),
    xp: opcional(z.number().int().min(0)),
    alignment: opcional(z.string()),
  }),
  abilities: objeto({
    method: z.enum(METODOS_DE_ATRIBUTO).catch('manual'),
    base: porChave(ATRIBUTOS, inteiro(1, 30, 10)),
  }),
  abilityIncreases: lista(
    item({
      ability: z.enum(ATRIBUTOS),
      amount: z.number().int().min(-30).max(30),
      source: objeto({
        kind: z.enum(ORIGENS_DOS_AUMENTOS).catch('adjustment'),
        ref,
        note: opcional(z.string()),
      }),
    }),
  ),
  /** Escolhas do jogador por id ("class:guerreiro:pericias" → ["athletics", "perception"]). */
  choices: mapa(lista(z.string())),
  feats: lista(
    item({
      ref: esquemaDaRef,
      source: texto(),
      atLevel: opcional(z.number().int().min(1).max(20)),
    }),
  ),
  extraProficiencies: lista(
    z.object({
      type: z.enum(TIPOS_DE_PROFICIENCIA_EXTRA),
      /** Chave da perícia ou do atributo em `skill`, `save` e `expertise`. */
      key: opcional(z.string()),
      name: texto(),
      note: opcional(z.string()),
    }),
  ),
  hp: objeto({ current: inteiro(0, 9999, 8), temp: inteiro(0, 9999, 0) }),
  hitDice: objeto({ used: porChave(DADOS_DE_VIDA, inteiro(0, 20, 0)) }),
  deathSaves: objeto({ successes: inteiro(0, 3, 0), failures: inteiro(0, 3, 0) }),
  conditions: lista(z.enum(CONDICOES)),
  exhaustion: inteiro(0, 6, 0),
  inspiration: simNao(),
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
  spellcasting: objeto({
    spells: lista(
      item({
        ref,
        name: texto(),
        level: inteiro(0, 9, 0),
        prepared: simNao(),
        alwaysPrepared: simNao(),
        /** De onde vem: slug da classe, "species", "feat:<slug>" ou "item:<id>". */
        source: texto(),
        concentration: simNao(),
        /** Dano ou cura que a magia rola ("8d6", "1d8+3"); vazio, nada para rolar. */
        damage: texto(),
        notes: texto(),
      }),
    ),
    /** Grimório do Mago. */
    spellbook: lista(esquemaDaRef),
    slotsUsed: porChave(NIVEIS_DE_MAGIA, inteiro(0, 9, 0)),
    pactSlotsUsed: inteiro(0, 9, 0),
  }),
  /** Usos gastos de cada recurso do conteúdo, pelo id (ex.: "usos-de-furia"). */
  resources: mapa(z.object({ used: inteiro(0, 999, 0) })),
  activations: lista(
    z.object({ id: z.string().min(1), active: simNao(), concentration: opcional(z.boolean()) }),
  ),
  /** A concentração ativa (só uma). */
  concentration: opcional(
    z.object({ kind: z.enum(['spell', 'activation']), id: z.string().min(1) }),
  ),
  /** Só os customizados; os de arma equipada saem do motor. */
  attacks: lista(
    item({
      name: texto(),
      range: texto(),
      toHit: inteiro(-99, 99, 0),
      damage: texto(),
      damageType: texto(),
      notes: texto(),
      /** O tipo e o atributo do ataque (opcionais): os bônus das ativações casam por eles. */
      kind: opcional(z.enum(TIPOS_DE_ATAQUE)),
      ability: opcional(z.enum(ATRIBUTOS)),
      /** Arma criada pelo mestre: o acerto e o dano seguem a ficha até alguém digitar outro valor. */
      auto: opcional(
        z.object({
          dice: z.string(),
          bonus: z.number().int().min(-99).max(99).catch(0),
          ability: z.enum([...ATRIBUTOS, 'finesse']).catch('str'),
        }),
      ),
    }),
  ),
  /**
   * As magias, talentos, espécies e antecedentes criados pelo mestre que esta ficha usa (as refs de
   * origem `homebrew`): a cópia daqui é a que vale, mesmo que ele edite ou apague a dele. Quem lê o
   * `data` é `homebrew.ts`.
   */
  homebrew: lista(
    z.object({
      slug: z.string().min(1),
      type: z.enum(TIPOS_DE_REGISTRO_PROPRIO),
      name: texto(),
      data: z.record(z.string(), z.unknown()).catch({}),
    }),
  ),
  /** Só as customizadas; as do conteúdo saem das refs. */
  features: lista(item({ ref, name: texto(), source: texto(), text: texto() })),
  companions: lista(
    item({
      ref,
      name: texto(),
      type: z.enum(TIPOS_DE_COMPANHEIRO).catch('companion'),
      hp: inteiro(0, 9999, 1),
      ac: inteiro(0, 99, 10),
      speed: texto(),
      notes: texto(),
    }),
  ),
  /** Ajustes manuais (12.13): somam por último no alvo (`target` como o `Effect.target`). */
  adjustments: lista(
    item({
      target: z.string().min(1),
      key: opcional(z.string()),
      value: z.number().int().min(-999).max(999),
      source: texto(),
      note: opcional(z.string()),
    }),
  ),
  /**
   * O que cada "Subir de nível" acrescentou (prompt 8), em ordem: o "Desfazer último nível"
   * desempilha o último e reverte exatamente aquilo. Os níveis da criação não têm registro.
   */
  /** Subidas de nível que o mestre liberou e o jogador ainda não fez (cada "Subir de nível" gasta uma). */
  levelUpsGranted: inteiro(0, 19, 0),
  levelUps: lista(
    z.object({
      /** O nível total depois de subir. */
      level: inteiro(2, 20, 2),
      classRef: esquemaDaRef,
      /** Entrou na classe neste nível (multiclasse): desfazer tira a classe. */
      newClass: simNao(),
      /** A subclasse foi escolhida neste nível. */
      subclassSet: simNao(),
      /** O valor de cada chave de `choices` antes do nível (null: a chave não existia). */
      choicesBefore: mapa(z.array(z.string()).nullable()),
      featIds: lista(z.string()),
      abilityIncreaseIds: lista(z.string()),
      spellIds: lista(z.string()),
      /** As magias que entraram no grimório. */
      spellbook: lista(esquemaDaRef),
    }),
  ),
  /** O que só o catálogo daria (deslocamento, tamanho, sentidos, defesas, conjuração), para a ficha sem `ref`. */
  manual: objeto({
    speedMeters: objeto({
      walk: z.number().min(0).max(999).catch(9),
      swim: velocidade,
      climb: velocidade,
      fly: velocidade,
      burrow: velocidade,
    }),
    size: z.enum(TAMANHOS).catch('medium'),
    senses: objeto({ darkvision: texto(), other: texto() }),
    defenses: lista(z.object({ type: z.enum(TIPOS_DE_DEFESA), text: texto() })),
    spellcastingAbility: z.enum(ATRIBUTOS).catch('int'),
    slotsMax: porChave(NIVEIS_DE_MAGIA, inteiro(0, 9, 0)),
  }),
  personality: objeto({
    appearance: texto(),
    personality: texto(),
    allies: texto(),
    enemies: texto(),
    history: texto(),
  }),
})

export type DadosDnd2024 = z.output<typeof esquema>
export type Classe = DadosDnd2024['identity']['classes'][number]
export type ItemDoInventario = DadosDnd2024['inventory']['equipment'][number]
export type RegistroProprio = DadosDnd2024['homebrew'][number]
export type Ataque = DadosDnd2024['attacks'][number]
export type Magia = DadosDnd2024['spellcasting']['spells'][number]
export type Caracteristica = DadosDnd2024['features'][number]
export type Companheiro = DadosDnd2024['companions'][number]
export type Defesa = DadosDnd2024['manual']['defenses'][number]
export type Proficiencia = DadosDnd2024['extraProficiencies'][number]
export type Ajuste = DadosDnd2024['adjustments'][number]
export type RegistroDeNivel = DadosDnd2024['levelUps'][number]

/** O máximo do dado: o PV do 1º nível da classe inicial. */
export const LADOS: Record<DadoDeVida, number> = { d6: 6, d8: 8, d10: 10, d12: 12 }

/** O PV fixo de cada nível depois do 1º. */
export const PV_FIXO: Record<DadoDeVida, number> = { d6: 4, d8: 5, d10: 6, d12: 7 }

/** Os PV de cada nível da classe com o valor fixo: o 1º é o máximo do dado; os outros, o fixo. */
export const pvFixoPorNivel = (dado: DadoDeVida, nivel: number) =>
  Array.from({ length: nivel }, (_, i) => (i === 0 ? LADOS[dado] : PV_FIXO[dado]))

/** A classe inicial da ficha nova: nível 1, d8, PV fixo. */
export const classePadrao = (): Classe => ({
  name: '',
  level: 1,
  hitDie: 'd8',
  hpByLevel: pvFixoPorNivel('d8', 1),
})

/** Sem migração: o `data` v1 (fichas de teste, apagadas) é lido como os padrões da v2. */
function migrar(bruto: Record<string, unknown>): Record<string, unknown> {
  return bruto.version === VERSAO ? bruto : {}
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
  const { classes } = d.identity
  return {
    ...d,
    // Toda ficha tem a classe inicial: o "Editar personagem" mexe na classes[0].
    identity: { ...d.identity, classes: classes.length ? classes : [classePadrao()] },
    abilityIncreases: comIds(d.abilityIncreases, 'aumento'),
    feats: comIds(d.feats, 'talento'),
    attacks: comIds(d.attacks, 'ataque'),
    spellcasting: { ...d.spellcasting, spells: comIds(d.spellcasting.spells, 'magia') },
    inventory: {
      equipment: comIds(d.inventory.equipment, 'equipamento'),
      backpack: comIds(d.inventory.backpack, 'mochila'),
    },
    features: comIds(d.features, 'caracteristica'),
    companions: comIds(d.companions, 'companheiro'),
    adjustments: comIds(d.adjustments, 'ajuste'),
  }
}

/** O `data` de uma ficha nova. */
export const dadosIniciais = (): DadosDnd2024 => lerDados({})
