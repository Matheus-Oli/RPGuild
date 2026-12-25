import { z } from 'zod'
import { usarClassesProprias } from './classes/proprias'

/**
 * Estrutura do `data` da ficha de Fabula Ultima, versão 1. O front define, a API não valida. A ficha
 * guarda escolhas e valores atuais (dado base dos atributos, status, HP/MP/IP atuais, Bonds); os
 * números que saem de conta (dado atual, máximos, Crisis, Defense, Magic Defense, Initiative, força
 * dos Bonds) saem de `regras.ts`. Chaves em inglês e camelCase, como o resto do contrato.
 * Especificação em docs/fabula-ultima/ (tabela "Formato do `data`").
 */

export const VERSAO = 1

/** As escolhas das tabelas de Projects (livro p. 135). */
export const POTENCIAS_DO_PROJECT = ['minor', 'medium', 'major', 'extreme'] as const
export type PotenciaDoProject = (typeof POTENCIAS_DO_PROJECT)[number]
export const AREAS_DO_PROJECT = ['individual', 'small', 'large', 'huge'] as const
export type AreaDoProject = (typeof AREAS_DO_PROJECT)[number]
export const USOS_DO_PROJECT = ['consumable', 'permanent'] as const
export type UsoDoProject = (typeof USOS_DO_PROJECT)[number]

// Cada campo tem o seu padrão: chave que falta ou valor inválido vira o padrão na leitura (o que veio
// continua gravado na API até o campo ser editado).
const inteiro = (min: number, max: number, padrao: number) =>
  z.number().int().min(min).max(max).catch(padrao)
/** Inteiro ou null ("cheio": vale o máximo calculado). */
const inteiroOuNulo = (min: number, max: number) =>
  z.number().int().min(min).max(max).nullable().catch(null)
const texto = (padrao = '') => z.string().catch(padrao)
const textoOuNulo = () => z.string().nullable().catch(null)
const simNao = (padrao = false) => z.boolean().catch(padrao)

function objeto<S extends z.ZodRawShape>(forma: S) {
  const o = z.object(forma)
  return o.catch(() => o.parse({}))
}

/** Lista que descarta só os itens que não dá para ler (e corta no `maximo`, se houver). */
function lista<T extends z.ZodType>(item: T, maximo = Infinity) {
  return z
    .unknown()
    .transform((v): z.output<T>[] =>
      Array.isArray(v)
        ? v
            .flatMap((x) => {
              const r = item.safeParse(x)
              return r.success ? [r.data] : []
            })
            .slice(0, maximo)
        : [],
    )
    .catch([])
}

const item = <S extends z.ZodRawShape>(forma: S) => z.object({ id: texto(), ...forma })

/** Os quatro atributos, na ordem do livro. */
export const ATRIBUTOS = ['dex', 'ins', 'mig', 'wlp'] as const
export type Atributo = (typeof ATRIBUTOS)[number]

/** Os tamanhos de dado de um atributo. */
export const DADOS = [6, 8, 10, 12] as const
export type Dado = (typeof DADOS)[number]
const dado = z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]).catch(8)

/** Os seis status, na ordem do livro. */
export const STATUS = ['slow', 'dazed', 'weak', 'shaken', 'enraged', 'poisoned'] as const
export type Status = (typeof STATUS)[number]

/** As emoções dos Bonds, em pares (no máximo uma de cada par). */
export const PARES_DE_EMOCAO = [
  ['admiration', 'inferiority'],
  ['loyalty', 'mistrust'],
  ['affection', 'hatred'],
] as const
export type Emocao = (typeof PARES_DE_EMOCAO)[number][number]

/** Até quantos Bonds o personagem tem ao mesmo tempo. */
export const MAXIMO_DE_BONDS = 6

const esquemaDoBond = item({
  name: texto(),
  admiration: simNao(),
  inferiority: simNao(),
  loyalty: simNao(),
  mistrust: simNao(),
  affection: simNao(),
  hatred: simNao(),
}).transform((b) => {
  // No máximo uma emoção de cada par: se vierem as duas, fica a primeira.
  const corrigido = { ...b }
  for (const [a, c] of PARES_DE_EMOCAO) if (corrigido[a] && corrigido[c]) corrigido[c] = false
  return corrigido
})
export type Bond = z.output<typeof esquemaDoBond>

const medida = () => objeto({ current: inteiroOuNulo(0, 99999) })

export const TIPOS_DE_ITEM = ['weapon', 'armor', 'shield', 'accessory', 'other'] as const
export type TipoDeItem = (typeof TIPOS_DE_ITEM)[number]

const atributo = z.enum(ATRIBUTOS)

const tipoDeDano = z.enum([
  'physical',
  'air',
  'bolt',
  'dark',
  'earth',
  'fire',
  'ice',
  'light',
  'poison',
])

/**
 * Os números de um item livre (`catalog` null), escritos à mão. Item do catálogo lê os números do
 * catálogo (`equipamento.ts`) e ignora estes. Arma: categoria, Accuracy (dois atributos + bônus),
 * dano (HR + n) e tipo, mãos, alcance. Armadura e escudo: Defense fixa (armadura marcial) ou bônus,
 * Magic Defense, Initiative. Acessório: bônus de Defense, Magic Defense e Initiative.
 */
export const esquemaDosNumeros = objeto({
  category: z
    .enum([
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
    ])
    .nullable()
    .catch(null),
  accuracy: z.tuple([atributo, atributo]).catch(['dex', 'mig']),
  accuracyBonus: inteiro(-99, 99, 0),
  damage: inteiro(-99, 999, 0),
  damageType: tipoDeDano.catch('physical'),
  twoHanded: simNao(),
  ranged: simNao(),
  martial: simNao(),
  defenseFixed: inteiroOuNulo(0, 99),
  defense: inteiro(-99, 99, 0),
  magicDefense: inteiro(-99, 99, 0),
  initiative: inteiro(-99, 99, 0),
})
export type NumerosDoItem = z.output<typeof esquemaDosNumeros>

/**
 * A Quality de um Rare Item (passo 7): do catálogo (`qualidades.ts`, `catalog` = id) ou própria
 * (`catalog` null: nome, custo e efeito escritos). `option` guarda a escolha da Quality (o status, o
 * tipo de dano, as espécies: `fire,ice`); `notes`, o efeito da Quality própria.
 */
const esquemaDaQuality = z.object({
  catalog: textoOuNulo(),
  name: texto(),
  cost: inteiro(0, 99999999, 0),
  option: texto(),
  notes: texto(),
})
export type QualityDoItem = z.output<typeof esquemaDaQuality>

/**
 * O que faz do item um Rare Item (passo 7): a base do catálogo (`equipamento.ts`) de onde ele saiu,
 * o exemplo do livro (`raros.ts`) e a Quality. Os números ficam em `stats`, como no item livre.
 */
const esquemaDoRaro = z
  .object({
    base: textoOuNulo(),
    example: textoOuNulo(),
    quality: esquemaDaQuality.nullable().catch(null),
  })
  .nullable()
  .catch(null)

/** As estruturas do Veículo Pessoal do Pilot (Atlas Techno Fantasy, p. 160 e 165). */
export const ESTRUTURAS_DO_VEICULO = ['exoskeleton', 'mecha', 'mount'] as const
export type EstruturaDoVeiculo = (typeof ESTRUTURAS_DO_VEICULO)[number]

/**
 * Um módulo do Veículo Pessoal (passo 17): `catalog` = id em `techno/veiculo.ts`; `name` = nome próprio
 * (vazio = o do catálogo); `active` = ligado ao sistema de controle; `hand` = a mão do módulo de arma
 * ativo (principal ou secundária); `option` guarda a escolha do módulo (Antielemento: o tipo de dano;
 * Ofensiva Secundária: o id do módulo de arma inativo). `rare` = a versão rara de um módulo base
 * (tipo de dano, mudança, atributos do Accuracy e Quality).
 */
const esquemaDoModulo = item({
  catalog: texto(),
  name: texto(),
  active: simNao(),
  hand: z.enum(['main', 'off']).nullable().catch(null),
  option: texto(),
  rare: z
    .object({
      type: tipoDeDano.catch('physical'),
      change: z.enum(['none', 'precision', 'damage', 'attributes']).catch('none'),
      attributes: z.tuple([atributo, atributo]).catch(['dex', 'ins']),
      quality: esquemaDaQuality.nullable().catch(null),
    })
    .nullable()
    .catch(null),
  notes: texto(),
})
export type ModuloDoVeiculo = z.output<typeof esquemaDoModulo>

/** As afinidades de dano (p. 92). */
export const AFINIDADES = ['vulnerable', 'resistant', 'immune', 'absorb'] as const
export type Afinidade = (typeof AFINIDADES)[number]
const afinidade = z.enum(AFINIDADES).nullable().catch(null)

/**
 * A Peculiaridade (Quirk) do Atlas High Fantasy (passo 13): `catalog` = id em `atlas/peculiaridades.ts`
 * (null = própria, com nome e texto escritos); `option` guarda as escolhas dela, separadas por vírgula
 * (os tipos de dano do Cerne Elemental, a condição do Arbóreo).
 */
const esquemaDaPeculiaridade = item({
  catalog: textoOuNulo(),
  name: texto(),
  option: texto(),
  notes: texto(),
  /** Contador da Peculiaridade (Exaustão, Últimos Adeuses, perguntas do Desperto e do Grimório; Natural Fantasy). */
  counter: inteiro(0, 99, 0),
  /** Marca de "já usou" (Desperto: o custo ignorado até o próximo descanso). */
  used: simNao(),
})
  .nullable()
  .catch(null)

/** Os estados do Poder Zero (Atlas High Fantasy, p. 124–131). */
export const SECOES_DO_RELOGIO_ZERO = 6
/** Com os Poderes Combinados o Relógio Zero tem 4 seções (Atlas High Fantasy, p. 131). */
export const SECOES_DO_RELOGIO_COMBINADO = 4

/**
 * O Poder Zero (passo 13): `trigger` (o estopim) e `effect` (o efeito) são ids de `atlas/zero.ts`;
 * `option` guarda a escolha do efeito (Elementos Zero: dois tipos; Flagelo Zero: um tipo e duas
 * condições). `variant` = Poder Desperto (só vale depois de `awakened`). `clock` = seções do Relógio
 * Zero preenchidas (o jogador conta; reinicia no fim da cena).
 */
const esquemaDoPoderZero = z
  .object({
    trigger: texto(),
    effect: texto(),
    name: texto(),
    option: texto(),
    notes: texto(),
    awakening: simNao(),
    awakened: simNao(),
    clock: inteiro(0, SECOES_DO_RELOGIO_ZERO, 0),
    /**
     * Poderes Combinados (Atlas High Fantasy, p. 131): um efeito zero por dupla, com o outro PJ (`partnerId`,
     * `partnerName`). `effect`, `name` e `option` como os do poder.
     */
    pairs: lista(
      item({
        partnerId: texto(),
        partnerName: texto(),
        effect: texto(),
        name: texto(),
        option: texto(),
      }),
      8,
    ),
  })
  .nullable()
  .catch(null)

/**
 * O que o personagem aprendeu das listas do Atlas: Danças, Símbolos, escalas e tons (High Fantasy),
 * dons psíquicos do Esper e terioformas do Mutant (Techno Fantasy).
 */
export const TIPOS_APRENDIDOS = ['dance', 'symbol', 'scale', 'tone', 'gift', 'therioform'] as const
export type TipoAprendido = (typeof TIPOS_APRENDIDOS)[number]

/** As seções do Relógio Mental do Esper (Atlas Techno Fantasy, p. 152). */
export const SECOES_DO_RELOGIO_MENTAL = 4

/** O perfil de benefícios das Tecnosferas na ficha (Atlas Techno Fantasy, p. 134 e 138). */
export const PERFIS_DE_TECNOSFERAS = ['none', 'full', 'mnemo', 'hoplo'] as const
export type PerfilDeTecnosferas = (typeof PERFIS_DE_TECNOSFERAS)[number]

/** Os espaços de tecnosfera de uma arma ou armadura: α, β, γ e δ (só armas). */
export const ESPACOS_DE_TECNOSFERA = ['alpha', 'beta', 'gamma', 'delta'] as const
export type EspacoDeTecnosfera = (typeof ESPACOS_DE_TECNOSFERA)[number]

/** Os cinco sabores dos ingredientes do Gourmet (Atlas Natural Fantasy, p. 150). */
export const SABORES = ['bitter', 'salty', 'sour', 'sweet', 'umami'] as const
export type Sabor = (typeof SABORES)[number]

/** Os cinco mananciais do Invoker (Atlas Natural Fantasy, p. 156). */
export const MANANCIAIS = ['air', 'earth', 'fire', 'bolt', 'water'] as const
export type Manancial = (typeof MANANCIAIS)[number]

/** As seções do Relógio de Germinação do Floralist (Atlas Natural Fantasy, p. 140). */
export const SECOES_DA_GERMINACAO = 4

/** Uma arma personalizada (Atlas High Fantasy, p. 106): as personalizações e a forma (Shifting). */
const esquemaDaArmaPersonalizada = z
  .object({
    customizations: z.array(z.string()).catch([]),
    /** O id do item da outra forma (arma mutável). */
    pair: textoOuNulo(),
    form: z.enum(['I', 'II']).catch('I'),
  })
  .nullable()
  .catch(null)

/** As espécies e patentes de NPC (livro, p. 295 e 302). */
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
export const POSTOS_DO_NPC = ['soldier', 'elite', 'champion'] as const

/** O que um efeito que dura muda (passo E dos efeitos automáticos). */
export const TIPOS_DE_TEMPORARIO = [
  'sizeUp',
  'damageTaken',
  'mustTarget',
  'resistAll',
  'note',
] as const
export const DURACOES = ['turn', 'scene', 'manual'] as const
const formaDoTemporario = {
  kind: z.enum(TIPOS_DE_TEMPORARIO).catch('note'),
  attribute: z.enum(['dex', 'ins', 'mig', 'wlp']).nullable().catch(null),
  value: inteiro(0, 99, 0),
  until: z.enum(DURACOES).catch('manual'),
}
const efeitoTemporario = z.object(formaDoTemporario)

export const esquemaDoFeitico = item({
  catalog: textoOuNulo(),
  className: texto(),
  name: texto(),
  mp: inteiro(0, 999, 0),
  target: texto(),
  duration: texto(),
  offensive: simNao(),
  notes: texto(),
  damage: inteiroOuNulo(-99, 999),
  damageType: tipoDeDano.nullable().catch(null),
})

const esquema = z.object({
  version: z.literal(VERSAO).catch(VERSAO),
  system: z.literal('fu').catch('fu'),
  /** `npc` = ficha simplificada (passo de NPCs). */
  kind: z.enum(['player', 'npc']).catch('player'),
  traits: objeto({
    identity: texto(),
    theme: texto(),
    origin: texto(),
    pronouns: texto().transform((s) => s.slice(0, 40)),
  }),
  /** 5 a 50 para personagem de jogador; o NPC simplificado vai até 60 (livro, p. 302). */
  level: inteiro(5, 60, 5),
  exp: inteiro(0, 99999, 0),
  /** O dado base de cada atributo (o atual sai dos status). Padrão: Jack of All Trades (d8 em tudo). */
  attributes: objeto({ dex: dado, ins: dado, mig: dado, wlp: dado }),
  statuses: objeto({
    slow: simNao(),
    dazed: simNao(),
    weak: simNao(),
    shaken: simNao(),
    enraged: simNao(),
    poisoned: simNao(),
  }),
  hp: medida(),
  mp: medida(),
  ip: medida(),
  /**
   * O que muda para sempre os PV e PM máximos do personagem e o motor não sabe sozinho (artefato, fim de
   * uma Peculiaridade, decisão do mestre). O NPC usa `npc.adjust`.
   */
  maxAdjust: objeto({ hp: inteiro(-999, 999, 0), mp: inteiro(-999, 999, 0) }),
  fabulaPoints: inteiro(0, 999, 3),
  bonds: lista(esquemaDoBond, MAXIMO_DE_BONDS),
  /** `catalog` null = classe livre; nível 10 = dominada (passos 4 e 5). */
  classes: lista(
    item({
      catalog: textoOuNulo(),
      name: texto(),
      level: inteiro(1, 10, 1),
      /** A escolha do Free Benefit "HP ou MP" (Dancer): `hp` (padrão) ou `mp`. */
      choice: textoOuNulo(),
      skills: lista(z.object({ catalog: texto(), level: inteiro(1, 10, 1) })),
    }),
  ),
  /**
   * As classes criadas pelo mestre que a ficha usa (`classes[].catalog` = `slug`): a cópia daqui é a
   * que vale, mesmo que ele edite ou apague a dele. Quem lê o `data` é `classes/proprias.ts`.
   */
  homebrewClasses: lista(
    z.object({
      slug: z.string().min(1),
      name: texto(),
      data: z.record(z.string(), z.unknown()).catch({}),
    }),
  ),
  heroicSkills: lista(item({ catalog: textoOuNulo(), name: texto(), notes: texto() })),
  /** Ids de itens do inventário (passo 6). */
  equipment: objeto({
    mainHand: textoOuNulo(),
    offHand: textoOuNulo(),
    armor: textoOuNulo(),
    accessory: textoOuNulo(),
  }),
  inventory: objeto({
    zenit: inteiro(0, 99999999, 0),
    items: lista(
      item({
        catalog: textoOuNulo(),
        kind: z.enum(TIPOS_DE_ITEM).catch('other'),
        name: texto(),
        cost: inteiro(0, 99999999, 0),
        qualities: texto(),
        notes: texto(),
        /** Só no item livre (passo 6) e no Rare Item (passo 7). */
        stats: esquemaDosNumeros,
        /** Null = item comum. */
        rare: esquemaDoRaro,
        /** Arma personalizada do Atlas (passo 13); null = item comum. */
        custom: esquemaDaArmaPersonalizada,
      }),
    ),
  }),
  /**
   * Feitiços aprendidos (passo 8). Do livro (`catalog` = id em `feiticos.ts`; `className` = a classe):
   * os números vêm do catálogo. Livre (`catalog` null): tudo escrito, com o "n" do dano (HR + n) e o
   * tipo, se causar dano.
   */
  spells: lista(esquemaDoFeitico),
  /**
   * Arcanos do Arcanist (passo 8): os vinculados (`catalog` = id em `arcanos.ts`, ou null num Arcano
   * criado pelo grupo, com os textos escritos) e o id do que está invocado agora (null = nenhum).
   */
  arcana: objeto({
    bound: lista(
      item({
        catalog: textoOuNulo(),
        name: texto(),
        domains: texto(),
        merge: texto(),
        dismiss: texto(),
      }),
    ),
    summoned: textoOuNulo(),
  }),
  /**
   * Afinidades escritas à mão, por tipo de dano (passo 9): as que o motor não lê sozinho (item com
   * efeito próprio, feitiço, decisão do mestre). Null = nenhuma. As dos Rare Items, dos Arcanos, do
   * Dark Blood e do Guard o motor soma (`conflito.ts`).
   */
  affinities: objeto({
    physical: afinidade,
    air: afinidade,
    bolt: afinidade,
    dark: afinidade,
    earth: afinidade,
    fire: afinidade,
    ice: afinidade,
    light: afinidade,
    poison: afinidade,
  }),
  /** Imunidades a status escritas à mão (passo 9); as dos itens e Arcanos o motor soma. */
  statusImmunities: objeto({
    slow: simNao(),
    dazed: simNao(),
    weak: simNao(),
    shaken: simNao(),
    enraged: simNao(),
    poisoned: simNao(),
  }),
  /**
   * O conflito (passo 9): `guard` = fez Guard (até o começo do próximo turno); `surrendered` = se
   * rendeu e está inconsciente até a próxima cena; `sacrificed` = se sacrificou.
   */
  conflict: objeto({
    guard: simNao(),
    surrendered: simNao(),
    sacrificed: simNao(),
    /** Evocando Falhas (regra opcional, p. 47): já evocou uma falha nesta cena. */
    failEvoked: simNao(),
  }),
  /**
   * Projects (passo 12, livro p. 134–139). O custo sai da potência, da área e do uso (o motor), a não
   * ser com `manual` ligado: aí vale o `cost` digitado. `flaw` = defeito (−25%), `helpers` = ajudantes
   * contratados, `paid` = custo pago, `gotIngredient` = ingrediente conseguido, `progress` = progresso.
   */
  projects: lista(
    item({
      name: texto(),
      manual: simNao(),
      cost: inteiro(0, 99999999, 0),
      potency: z.enum(POTENCIAS_DO_PROJECT).catch('minor'),
      area: z.enum(AREAS_DO_PROJECT).catch('individual'),
      use: z.enum(USOS_DO_PROJECT).catch('consumable'),
      ingredient: texto(),
      gotIngredient: simNao(),
      flaw: simNao(),
      flawText: texto(),
      helpers: inteiro(0, 99, 0),
      paid: simNao(),
      progress: inteiro(0, 99999999, 0),
      notes: texto(),
    }),
  ),
  /**
   * Gadgets do Tinkerer (passo 12): quantos degraus de cada tipo de invenção a ficha tem
   * (0 = nenhum, 1 = básico, 2 = avançado, 3 = superior).
   */
  gadgets: objeto({
    alchemy: inteiro(0, 3, 0),
    infusions: inteiro(0, 3, 0),
    magitech: inteiro(0, 3, 0),
    /** As magisferas criadas (Magitech superior): ids de feitiços do livro básico. */
    magispheres: z.array(z.string()).max(5).catch([]),
  }),
  /** Peculiaridade e Poder Zero do Atlas High Fantasy (null quando a mesa não usa; passo 13). */
  quirk: esquemaDaPeculiaridade,
  zeroPower: esquemaDoPoderZero,
  /** Danças, Símbolos, escalas e tons aprendidos (passo 13); `catalog` = id em `atlas/aprendidos.ts`. */
  learned: lista(item({ kind: z.enum(TIPOS_APRENDIDOS).catch('dance'), catalog: texto() })),
  /**
   * O jardim do Floralist (passo 14): as magissementes que conhece (`known`, ids de `natural/
   * magissementes.ts`), a plantada agora (`planted`), as seções do Relógio de Germinação (`clock`,
   * 0 a 4) e se já usou o Dedo Verde (`thumbUsed`) e a Cloromancia Maior (`greaterUsed`) neste turno.
   */
  garden: objeto({
    known: z.array(z.string()).catch([]),
    planted: textoOuNulo(),
    clock: inteiro(0, SECOES_DA_GERMINACAO, 0),
    thumbUsed: simNao(),
    greaterUsed: simNao(),
  }),
  /**
   * As receitas do Gourmet (passo 14): os ingredientes (`flavor` = um dos cinco sabores), as combinações
   * já descobertas (`key` = os dois sabores em ordem, "bitter+salty"; `effect` = o d12; `option` = a
   * escolha do efeito), o Rodízio usado nesta cena e a Especialidade da Casa (três sabores, três
   * efeitos e as escolhas de tipo).
   */
  recipes: objeto({
    ingredients: lista(item({ name: texto(), flavor: z.enum(SABORES).nullable().catch(null) }), 80),
    combos: lista(item({ key: texto(), effect: inteiro(1, 12, 1), option: texto() }), 15),
    rodizioUsed: simNao(),
    /**
     * Iguarias que um aliado Gourmet mandou pela API (`POST /characters/{id}/delicacies`): quem preparou,
     * o nível dele, se tem Dosagem Precisa (`overMax`) e os efeitos. O dono aplica (ou descarta) na ficha.
     */
    received: lista(
      item({
        from: texto(),
        level: inteiro(5, 60, 5),
        overMax: simNao(),
        effects: z.array(z.object({ effect: inteiro(1, 12, 1), option: texto() })).catch([]),
      }),
      10,
    ),
    house: objeto({
      flavors: z.array(z.string()).catch([]),
      effects: z.array(z.string()).catch([]),
      options: texto(),
    }),
  }),
  /**
   * Efeitos automáticos (passo D): o que outra criatura mandou para esta ficha pela API
   * (`POST /characters/{id}/effects`). O dono aplica ou recusa no card HP, MP e IP.
   */
  incomingEffects: lista(
    item({
      from: texto(),
      label: texto(),
      hp: inteiro(-999, 999, 0),
      mp: inteiro(-999, 999, 0),
      damageType: textoOuNulo(),
      ignoreResistance: simNao(),
      statuses: z.array(z.enum(STATUS)).catch([]),
      clear: z.array(z.enum(STATUS)).catch([]),
      note: texto(),
      temporary: efeitoTemporario.nullable().catch(null),
    }),
    20,
  ),
  /**
   * Efeitos que duram (passo E): aplicados da caixa de entrada ou pela própria ficha. O motor lê
   * `sizeUp` (dado maior), `damageTaken` (dano recebido a mais) e `resistAll`; `mustTarget` e `note`
   * aparecem como aviso. Acabam no fim da cena (`scene`), quando quem lançou começa o turno (`turn`)
   * ou no botão Encerrar (`manual`).
   */
  temporaryEffects: lista(item({ from: texto(), label: texto(), ...formaDoTemporario }), 20),
  /** O Relógio Mental do Esper (0 a 4 seções; esvazia no fim da cena; Atlas Techno Fantasy, passo 16). */
  mentalClock: inteiro(0, SECOES_DO_RELOGIO_MENTAL, 0),
  /**
   * As terioformas manifestadas do Mutant (`active`, ids de `techno/terioformas.ts`; até duas, três com
   * a Heroic Skill) e se foram estendidas para a próxima cena com 10 MP (`extended`).
   */
  mutant: objeto({ active: z.array(z.string()).catch([]), extended: simNao() }),
  /**
   * Tecnosferas (Atlas Techno Fantasy, passo 16). `profile` = os benefícios da criação que a ficha
   * recebe (full: +5 HP e MP e marciais corpo a corpo e à distância; mnemo: +5 HP e MP; hoplo: marciais;
   * e nas duas com hoplosferas o equipamento fica restrito). `mnemospheres` e `hoplospheres` = o que a
   * ficha tem (vindo do baú do grupo ou criado aqui). `slots` = por id de item (arma ou armadura): o
   * espaço (α, β, γ ou δ) e os ids das tecnosferas encaixadas. `integrated` = ids das mnemosferas
   * integradas ao personagem (modos Integradas e Só mnemosferas).
   */
  technospheres: objeto({
    profile: z.enum(PERFIS_DE_TECNOSFERAS).catch('none'),
    mnemospheres: lista(
      item({
        name: texto(),
        /** O id da classe (`classes/`) de onde a mnemosfera tira os poderes. */
        classCatalog: textoOuNulo(),
        skills: lista(z.object({ catalog: texto(), level: inteiro(1, 10, 1) })),
        /** O id da Heroic Skill ganha no nível 5 (null = ainda não escolheu ou não chegou). */
        heroic: textoOuNulo(),
        notes: texto(),
      }),
      30,
    ),
    hoplospheres: lista(item({ catalog: texto(), notes: texto() }), 80),
    slots: z
      .record(
        z.string(),
        z.object({
          space: z.enum(ESPACOS_DE_TECNOSFERA).catch('alpha'),
          spheres: z.array(z.string()).catch([]),
        }),
      )
      .catch({}),
    integrated: z.array(z.string()).catch([]),
  }),
  /**
   * O Veículo Pessoal do Pilot (Atlas Techno Fantasy, passo 17). `frame` = a estrutura, escolhida uma vez
   * e travada; `piloting` = a chave "Pilotando" (liga o efeito dos módulos nos números da ficha);
   * `present` = o veículo está no mundo de jogo (Compressão Tecnológica); `damaged` = danificado (só
   * narrativo); `heart` = o efeito do Coração no Motor ativo neste turno (lembrete).
   */
  vehicle: objeto({
    frame: z.enum(ESTRUTURAS_DO_VEICULO).nullable().catch(null),
    piloting: simNao(),
    present: simNao(true),
    damaged: simNao(),
    heart: z.enum(['damage', 'shield']).nullable().catch(null),
    modules: lista(esquemaDoModulo, 40),
  }),
  /** Os mananciais da cena (até 2, marcados pelo jogador) e o Manancial Interior (Invoker, passo 14). */
  invoker: objeto({
    springs: z.array(z.string()).catch([]),
    inner: textoOuNulo(),
    /** Power of the Five Wellsprings: o atributo que conta um tamanho maior até o fim da cena. */
    boost: z.enum(ATRIBUTOS).nullable().catch(null),
  }),
  /**
   * O povoado atual (a 1 dia de viagem) e a prosperidade dele (Por um Futuro Melhor, Atlas Natural
   * Fantasy p. 168): com 10 ou mais os custos em zenit caem à metade; com 15 ou mais, descansar é de graça.
   */
  settlement: objeto({ name: texto(), prosperity: inteiro(0, 9999, 0) }),
  /** Os Pontos de Comércio do Merchant e os assentamentos que ele ajudou (passo 14). */
  commerce: objeto({
    points: inteiro(0, 99, 0),
    trueTreasureUsed: simNao(),
    settlements: lista(item({ name: texto(), prosperity: inteiro(0, 9999, 0) }), 30),
  }),
  /**
   * Atividades de Acampamento (passo 14): as atividades que a ficha conhece (`chosen`, ids de
   * `natural/acampamento.ts`) e os benefícios ativos até o próximo descanso (`active`: `activity`,
   * `from` = quem fez, quando veio de um aliado, `note`, `used`). `done` = quantas atividades já fez
   * neste descanso.
   */
  camp: objeto({
    chosen: z.array(z.string()).catch([]),
    active: lista(item({ activity: texto(), from: texto(), note: texto(), used: simNao() }), 40),
    done: inteiro(0, 9, 0),
  }),
  /**
   * Materiais do Atlas Natural Fantasy (passo 15): itens de uso único. `value` = zenit de cada unidade
   * (o livro pede de 500 a 3.000; fora disso só avisa), `qty` = unidades. A API (estoque e fabricação)
   * também mexe nesta lista: o mestre entrega ou recolhe e a aprovação de uma fabricação tira os usados.
   */
  materials: lista(
    item({ name: texto(), value: inteiro(0, 99999999, 0), qty: inteiro(0, 999, 1), note: texto() }),
    60,
  ),
  /**
   * O NPC simplificado (`kind` = `npc`, livro p. 302–303, passo 18). O nível, os dados base dos
   * atributos, as afinidades escritas e as imunidades a status ficam nas chaves de sempre; aqui vai o
   * resto: espécie, patente, os aumentos de atributo dos níveis 20, 40 e 60 (um atributo por faixa),
   * os quatro Traços, as escolhas de dano da espécie, os ataques, feitiços e regras, e o Villain
   * (`tier`, Pontos de Ultima atuais, null = cheios, e os gastos na sessão). `inScene` = o jogador pode
   * Estudar este NPC. `vehicle` = veículo inimigo (Atlas Techno Fantasy, p. 66).
   */
  npc: objeto({
    species: z.enum(ESPECIES_DE_NPC).catch('construct'),
    rank: z.enum(POSTOS_DO_NPC).catch('soldier'),
    replaces: inteiro(1, 10, 1),
    raises: z.array(atributo).catch([]),
    traits: z.array(z.string()).catch([]),
    choices: z.array(z.string()).catch([]),
    vehicle: simNao(),
    inScene: simNao(),
    /** Sobe quando o NPC escalona ou muda de ficha: quem já estudou pode Estudar de novo (p. 319). */
    studyEpoch: inteiro(0, 999, 0),
    villain: objeto({
      tier: z.enum(['none', 'minor', 'major', 'supreme']).catch('none'),
      ultima: inteiroOuNulo(0, 15),
      spent: inteiro(0, 999, 0),
      /**
       * Pontos de Ultima compartilhados (Atlas Natural Fantasy p. 174, e o veículo inimigo do Atlas Techno
       * Fantasy p. 66): o id da ficha do Vilão de quem este NPC gasta os pontos (null = os próprios).
       * `sharedUltima` = o que o Vilão tinha na última leitura; `owed` = os gastos daqui que ainda não
       * foram descontados na ficha dele (a ficha aberta desconta sozinha).
       */
      sharedWith: textoOuNulo(),
      sharedUltima: inteiro(0, 15, 0),
      owed: inteiro(0, 15, 0),
    }),
    /** Antagonista ambiental (Atlas Natural Fantasy, p. 174): miasma, maldição, doença, desequilíbrio elemental. */
    environmental: simNao(),
    attacks: lista(
      item({
        name: texto(),
        attributes: z.tuple([atributo, atributo]).catch(['dex', 'mig']),
        accuracy: inteiro(-9, 20, 0),
        damage: inteiro(0, 99, 5),
        type: texto('physical'),
        ranged: simNao(),
        notes: texto(),
      }),
      12,
    ),
    spells: lista(
      item({
        name: texto(),
        cost: inteiro(0, 999, 10),
        target: texto(),
        damage: inteiroOuNulo(0, 99),
        type: texto('physical'),
        /** Os dois atributos do Magic Check: (VIG + VON) ou (AST + VON), p. 307. */
        attributes: z.tuple([atributo, atributo]).catch(['ins', 'wlp']),
        effect: texto(),
        /** Bônus fixo no Magic Check, além do nível (o "+n" do bestiário). */
        accuracy: inteiro(-9, 20, 0),
      }),
      12,
    ),
    specials: lista(item({ name: texto(), text: texto() }), 24),
    /**
     * Ajustes fixos que poderes e equipamento do modelo davam (bestiário, passo 19): somam aos PV,
     * PM, Defense, Magic Defense e Initiative que saem da conta do livro. Zero na ficha comum.
     */
    adjust: objeto({
      hp: inteiro(-999, 9999, 0),
      mp: inteiro(-999, 9999, 0),
      defense: inteiro(-99, 99, 0),
      magicDefense: inteiro(-99, 99, 0),
      initiative: inteiro(-99, 99, 0),
      /** PV e PM de poderes, somados antes de a patente multiplicar (p. 295). */
      powerHp: inteiro(-999, 9999, 0),
      powerMp: inteiro(-999, 9999, 0),
    }),
  }),
  /**
   * O familiar do Diabolista (Atlas Techno Fantasy, p. 122): um NPC demônio de nível 5, escrito como o
   * modelo do NPC (`npc/modelo.ts`); null = sem familiar. `familiarHp` e `familiarMp` = PV e PM atuais
   * (null = cheios).
   */
  familiar: z.record(z.string(), z.unknown()).nullable().catch(null),
  familiarHp: inteiroOuNulo(0, 9999),
  familiarMp: inteiroOuNulo(0, 9999),
  /** Fabricação (passo 15): o maior nível do grupo, para o teto do esboço (null = o nível desta ficha). */
  crafting: objeto({ groupLevel: inteiroOuNulo(5, 50) }),
})

/** O `data` da ficha de Fabula Ultima. */
export type DadosFu = z.output<typeof esquema>

/** Lê o `data` da API. Nunca quebra: o que não bate vira o padrão. */
export function lerDados(bruto: unknown): DadosFu {
  const d = esquema.parse(typeof bruto === 'object' && bruto !== null ? bruto : {})
  usarClassesProprias(d.homebrewClasses)
  return d
}

export const dadosIniciais = (): DadosFu => lerDados({})

export type ItemDoInventario = DadosFu['inventory']['items'][number]

/** Os números padrão de um item livre novo. */
export const numerosVazios = (): NumerosDoItem => esquemaDosNumeros.parse({})
