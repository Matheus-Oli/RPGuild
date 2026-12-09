import { z } from 'zod'

/**
 * Estrutura do `data` da ficha de Call of Cthulhu (7ª edição), versão 1. O front define, a API não
 * valida. A ficha guarda o que está escrito no papel (características, valores das perícias, os
 * atuais de PV, Sanidade, PM e Sorte); os números que saem de conta (metade, um quinto, máximos, Dano
 * Extra, Corpo, MOV, bases de Esquivar e Língua Nativa) saem de `regras.ts`. Chaves em inglês e
 * camelCase, como o resto do contrato. Especificação em docs/call-of-cthulhu/.
 */

export const VERSAO = 1

// Cada campo tem o seu padrão: chave que falta ou valor inválido vira o padrão na leitura (o que veio
// continua gravado na API até o campo ser editado).
const inteiro = (min: number, max: number, padrao: number) =>
  z.number().int().min(min).max(max).catch(padrao)
/** Inteiro ou null ("ainda não mexeu": vale o calculado). */
const inteiroOuNulo = (min: number, max: number) =>
  z.number().int().min(min).max(max).nullable().catch(null)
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

const item = <S extends z.ZodRawShape>(forma: S) => z.object({ id: texto(), ...forma })

/** As oito características, na ordem da ficha do livro. */
export const CARACTERISTICAS = ['str', 'con', 'siz', 'dex', 'app', 'int', 'pow', 'edu'] as const
export type Caracteristica = (typeof CARACTERISTICAS)[number]

/** Base de uma perícia: um número fixo ou uma conta sobre uma característica. */
export type BaseDaPericia = number | 'halfDex' | 'edu'

/** Onde a perícia existe: nas duas épocas, ou só na moderna. */
export type EpocaDaPericia = 'any' | 'modern'

export interface DefinicaoDePericia {
  key: string
  base: BaseDaPericia
  epoca: EpocaDaPericia
}

/**
 * As perícias da ficha padrão do investigador (as "incomuns" e as outras especializações entram em
 * `otherSkills`). Os nomes ficam em `textos.ts`.
 */
export const PERICIAS = [
  { key: 'accounting', base: 5, epoca: 'any' },
  { key: 'anthropology', base: 1, epoca: 'any' },
  { key: 'appraise', base: 5, epoca: 'any' },
  { key: 'archaeology', base: 1, epoca: 'any' },
  { key: 'charm', base: 15, epoca: 'any' },
  { key: 'climb', base: 20, epoca: 'any' },
  { key: 'computerUse', base: 5, epoca: 'modern' },
  { key: 'creditRating', base: 0, epoca: 'any' },
  { key: 'cthulhuMythos', base: 0, epoca: 'any' },
  { key: 'disguise', base: 5, epoca: 'any' },
  { key: 'dodge', base: 'halfDex', epoca: 'any' },
  { key: 'driveAuto', base: 20, epoca: 'any' },
  { key: 'electricalRepair', base: 10, epoca: 'any' },
  { key: 'electronics', base: 1, epoca: 'modern' },
  { key: 'fastTalk', base: 5, epoca: 'any' },
  { key: 'fightingBrawl', base: 25, epoca: 'any' },
  { key: 'firearmsHandgun', base: 20, epoca: 'any' },
  { key: 'firearmsRifle', base: 25, epoca: 'any' },
  { key: 'firstAid', base: 30, epoca: 'any' },
  { key: 'history', base: 5, epoca: 'any' },
  { key: 'intimidate', base: 15, epoca: 'any' },
  { key: 'jump', base: 20, epoca: 'any' },
  { key: 'languageOwn', base: 'edu', epoca: 'any' },
  { key: 'law', base: 5, epoca: 'any' },
  { key: 'libraryUse', base: 20, epoca: 'any' },
  { key: 'listen', base: 20, epoca: 'any' },
  { key: 'locksmith', base: 1, epoca: 'any' },
  { key: 'mechanicalRepair', base: 10, epoca: 'any' },
  { key: 'medicine', base: 1, epoca: 'any' },
  { key: 'naturalWorld', base: 10, epoca: 'any' },
  { key: 'navigate', base: 10, epoca: 'any' },
  { key: 'occult', base: 5, epoca: 'any' },
  { key: 'operateHeavyMachinery', base: 1, epoca: 'any' },
  { key: 'persuade', base: 10, epoca: 'any' },
  { key: 'psychoanalysis', base: 1, epoca: 'any' },
  { key: 'psychology', base: 10, epoca: 'any' },
  { key: 'ride', base: 5, epoca: 'any' },
  { key: 'sleightOfHand', base: 10, epoca: 'any' },
  { key: 'spotHidden', base: 25, epoca: 'any' },
  { key: 'stealth', base: 20, epoca: 'any' },
  { key: 'swim', base: 20, epoca: 'any' },
  { key: 'throw', base: 20, epoca: 'any' },
  { key: 'track', base: 10, epoca: 'any' },
] as const satisfies readonly DefinicaoDePericia[]

export type Pericia = (typeof PERICIAS)[number]['key']

/** Grupos das perícias com especialização (e as incomuns, que ficam fora da ficha padrão). */
export const GRUPOS_DE_PERICIA = [
  'artCraft',
  'science',
  'fighting',
  'firearms',
  'pilot',
  'language',
  'survival',
  'lore',
  'uncommon',
  'custom',
] as const
export type GrupoDePericia = (typeof GRUPOS_DE_PERICIA)[number]

const esquemaDaPericia = objeto({
  /** O valor escrito na ficha; null = ainda é a base. */
  value: inteiroOuNulo(0, 999),
  /** A marca de "teve sucesso, pode melhorar" (fase de desenvolvimento). */
  improve: simNao(),
})
export type ValorDaPericia = z.infer<typeof esquemaDaPericia>

const esquemaDeOutraPericia = item({
  group: z.enum(GRUPOS_DE_PERICIA).catch('custom'),
  /** Só a especialização ("Fotografia", "Espadas") ou, em incomum e livre, o nome inteiro. */
  name: texto(),
  base: inteiro(0, 99, 1),
  value: inteiroOuNulo(0, 999),
  improve: simNao(),
})
export type OutraPericia = z.infer<typeof esquemaDeOutraPericia>

export const ESTADOS = [
  'majorWound',
  'unconscious',
  'dying',
  'dead',
  'temporaryInsanity',
  'indefiniteInsanity',
  'permanentInsanity',
] as const
export type Estado = (typeof ESTADOS)[number]

export const CAMPOS_DOS_ANTECEDENTES = [
  'description',
  'ideology',
  'people',
  'locations',
  'possessions',
  'traits',
  'injuries',
  'phobias',
  'tomes',
  'encounters',
] as const
export type CampoDosAntecedentes = (typeof CAMPOS_DOS_ANTECEDENTES)[number]

const esquemaDoPertence = item({ name: texto(), notes: texto() })
export type Pertence = z.infer<typeof esquemaDoPertence>

const esquema = z.object({
  version: z.literal(VERSAO).catch(VERSAO),
  system: z.literal('coc').catch('coc'),
  identity: objeto({
    occupation: texto(),
    age: inteiroOuNulo(1, 999),
    gender: texto(),
    residence: texto(),
    birthplace: texto(),
  }),
  characteristics: objeto({
    str: inteiro(0, 999, 50),
    con: inteiro(0, 999, 50),
    siz: inteiro(0, 999, 50),
    dex: inteiro(0, 999, 50),
    app: inteiro(0, 999, 50),
    int: inteiro(0, 999, 50),
    pow: inteiro(0, 999, 50),
    edu: inteiro(0, 999, 50),
  }),
  /** Os atuais; null = cheio (o máximo calculado). */
  hp: objeto({ current: inteiroOuNulo(-99, 999) }),
  magic: objeto({ current: inteiroOuNulo(0, 999) }),
  sanity: objeto({
    current: inteiroOuNulo(0, 99),
    /** A Sanidade inicial (anotada na criação); null = o POD. */
    starting: inteiroOuNulo(0, 99),
    /**
     * A Sanidade no começo do "dia de jogo" (para a insanidade indefinida); null = o dia ainda não
     * começou (a primeira perda marca a de antes dela). "Novo dia" volta para null.
     */
    dayStart: inteiroOuNulo(0, 99),
    /** Quanto perdeu no dia de jogo. "Novo dia" zera. */
    lossToday: inteiro(0, 999, 0),
    /** Surtos de loucura e delírios, em texto livre (as fobias e manias ficam nos antecedentes). */
    episodes: texto(),
  }),
  luck: objeto({ current: inteiro(0, 99, 50) }),
  skills: mapa(esquemaDaPericia),
  otherSkills: lista(esquemaDeOutraPericia),
  status: objeto({
    majorWound: simNao(),
    unconscious: simNao(),
    dying: simNao(),
    /** Morrendo, estabilizado com Primeiros Socorros (1 PV temporário): teste de CON a cada hora. */
    stabilized: simNao(),
    dead: simNao(),
    temporaryInsanity: simNao(),
    indefiniteInsanity: simNao(),
    permanentInsanity: simNao(),
  }),
  finances: objeto({ cash: texto(), assets: texto(), spendingLevel: texto() }),
  possessions: lista(esquemaDoPertence),
  backstory: objeto({
    description: texto(),
    ideology: texto(),
    people: texto(),
    locations: texto(),
    possessions: texto(),
    traits: texto(),
    injuries: texto(),
    phobias: texto(),
    tomes: texto(),
    encounters: texto(),
    /** O campo da conexão-chave do investigador (marcado com estrela), ou vazio. */
    keyConnection: z.enum(CAMPOS_DOS_ANTECEDENTES).nullable().catch(null),
  }),
})

export type DadosCoc = z.infer<typeof esquema>

function comIds<T extends { id: string }>(itens: T[], prefixo: string): T[] {
  return itens.map((x, i) => (x.id ? x : { ...x, id: `${prefixo}-${i}` }))
}

/** Lê o `data` da API: `{}`, chave faltando ou valor inválido viram os padrões. */
export function lerDados(bruto: unknown): DadosCoc {
  const objetoBruto =
    typeof bruto === 'object' && bruto !== null && !Array.isArray(bruto) ? bruto : {}
  const d = esquema.parse(objetoBruto)
  return {
    ...d,
    otherSkills: comIds(d.otherSkills, 'pericia'),
    possessions: comIds(d.possessions, 'pertence'),
  }
}

/** O `data` de uma ficha nova. */
export const dadosIniciais = (): DadosCoc => lerDados({})
