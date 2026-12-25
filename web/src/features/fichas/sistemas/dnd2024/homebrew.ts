import { z } from 'zod'
import { guardarProprios, type Efeito, type Ref, type RegistroDoConteudo } from '@/lib/api/conteudo'
import type { Criacao, ParteDaCriacao } from '@/lib/api/homebrew'
import { NOME_DA_ESCOLA } from './catalogo/filtros'
import {
  ATRIBUTOS,
  DADOS_DE_VIDA,
  PERICIAS,
  TAMANHOS,
  TIPOS_DE_REGISTRO_PROPRIO,
  type Ataque,
  type DadosDnd2024,
  type RegistroProprio,
} from './dados'
import type { Numeros } from './motor'
import { NOME_DO_ATRIBUTO, NOME_DO_TIPO_DE_DANO } from './textos'

/**
 * As criações do mestre (homebrew) no D&D 2024. Arma e item viram linhas da ficha; magia, talento,
 * espécie, antecedente, classe e subclasse viram registros iguais aos do catálogo, montados a partir do que o mestre
 * preencheu. A ficha guarda a cópia do que ele preencheu (`data.homebrew`), nunca o registro pronto.
 */

const texto = z.string().catch('')
const simNao = z.boolean().catch(false)
const inteiro = (min: number, max: number, padrao: number) =>
  z.number().int().min(min).max(max).catch(padrao)
const varios = <T extends string>(opcoes: readonly T[]) =>
  z
    .array(z.string())
    .catch([])
    .transform((l) => opcoes.filter((o) => l.includes(o)))

export const TIPOS_DE_DANO_DO_MOTOR = Object.keys(NOME_DO_TIPO_DE_DANO)
const tipoDeDano = z.string().catch('')

/** O atributo do ataque; com `finesse` (Acuidade) vale o maior entre Força e Destreza. */
export const ATRIBUTOS_DA_ARMA = ['str', 'dex', 'finesse', 'con', 'int', 'wis', 'cha'] as const

export const esquemaDaArma = z.object({
  kind: z.enum(['melee', 'ranged']).catch('melee'),
  ability: z.enum(ATRIBUTOS_DA_ARMA).catch('str'),
  dice: texto,
  damageType: tipoDeDano,
  bonus: inteiro(-20, 20, 0),
  range: texto,
  weight: z.number().min(0).max(99999).catch(0),
  notes: texto,
})

const esquemaDaRef = z.object({
  type: z.string(),
  slug: z.string(),
  origin: z.enum(['2024', 'legacy']),
})

/** O formato do inventário; `ref` e `baseRef` são os itens do catálogo que o mestre deixou. */
export const esquemaDoItem = z.object({
  ref: esquemaDaRef.optional().catch(undefined),
  baseRef: esquemaDaRef.optional().catch(undefined),
  qty: inteiro(0, 99999, 1),
  weight: z.number().min(0).max(99999).catch(0),
  notes: texto,
})

export const ESCOLAS = [
  'abjuration',
  'conjuration',
  'divination',
  'enchantment',
  'evocation',
  'illusion',
  'necromancy',
  'transmutation',
] as const

export const COMPONENTES = ['V', 'S', 'M'] as const

export const esquemaDaMagia = z.object({
  slug: texto,
  level: inteiro(0, 9, 1),
  school: z.enum(ESCOLAS).catch('evocation'),
  castingTime: texto,
  range: texto,
  components: varios(COMPONENTES),
  duration: texto,
  concentration: simNao,
  ritual: simNao,
  /** Jogada de ataque, a salvaguarda pedida, ou nada. */
  attack: simNao,
  save: z.enum([...ATRIBUTOS, '']).catch(''),
  damage: texto,
  damageType: tipoDeDano,
  description: texto,
})

export const CATEGORIAS_DE_TALENTO = ['origin', 'general', 'fightingStyle', 'epicBoon'] as const

export const esquemaDoTalento = z.object({
  slug: texto,
  category: z.enum(CATEGORIAS_DE_TALENTO).catch('general'),
  level: inteiro(0, 20, 0),
  prerequisite: texto,
  repeatable: simNao,
  /** +1 num destes atributos, à escolha do jogador; vazio, não aumenta. */
  increase: varios(ATRIBUTOS),
  description: texto,
})

export const esquemaDaEspecie = z.object({
  slug: texto,
  sizes: varios(TAMANHOS).transform((t) => (t.length ? t : (['medium'] as typeof t))),
  speed: z.number().min(0).max(99).catch(9),
  darkvision: z.number().min(0).max(99).catch(0),
  resistances: z.array(z.string()).catch([]),
  /** +1 de PV por nível (como a Robustez Anã). */
  extraHp: simNao,
  traits: z.array(z.object({ name: texto, text: texto })).catch([]),
  description: texto,
})

const esquemaDaQuantidade = z.object({ slug: z.string(), name: texto, qty: inteiro(1, 999, 1) })

export const esquemaDoAntecedente = z.object({
  slug: texto,
  abilities: varios(ATRIBUTOS),
  /** O talento de origem: slug do catálogo, ou o de um criado pelo mestre (com a cópia em `ownFeat`). */
  feat: texto,
  ownFeat: z
    .object({ name: texto, data: z.record(z.string(), z.unknown()) })
    .nullable()
    .catch(null),
  skills: varios(PERICIAS),
  tool: texto,
  items: z.array(esquemaDaQuantidade).catch([]),
  gold: inteiro(0, 99999, 50),
  description: texto,
})

export const ARMADURAS_DA_CLASSE = ['light', 'medium', 'heavy', 'shield'] as const
export const NOME_DA_ARMADURA: Record<(typeof ARMADURAS_DA_CLASSE)[number], string> = {
  light: 'Armaduras leves',
  medium: 'Armaduras médias',
  heavy: 'Armaduras pesadas',
  shield: 'Escudos',
}
export const ARMAS_DA_CLASSE = ['simple', 'martial'] as const
export const NOME_DA_ARMA: Record<(typeof ARMAS_DA_CLASSE)[number], string> = {
  simple: 'Armas simples',
  martial: 'Armas marciais',
}
export const TIPOS_DE_CONJURACAO = ['none', 'full', 'half'] as const
export const NOME_DA_CONJURACAO: Record<(typeof TIPOS_DE_CONJURACAO)[number], string> = {
  none: 'Sem magias',
  full: 'Conjurador completo',
  half: 'Meio conjurador',
}

/** Os poderes são só texto: a ficha mostra no nível certo e não faz conta com eles. */
const esquemaDosPoderes = z
  .array(z.object({ name: texto, level: inteiro(1, 20, 1), text: texto }))
  .catch([])

export const esquemaDaClasse = z.object({
  slug: texto,
  /** A mesma em todas as versões da classe: é por ela que as subclasses próprias a acham. */
  key: texto,
  hitDie: z.enum(DADOS_DE_VIDA).catch('d8'),
  primary: varios(ATRIBUTOS),
  saves: varios(ATRIBUTOS),
  skillCount: inteiro(0, 6, 2),
  /** Vazio: o jogador escolhe entre todas. */
  skills: varios(PERICIAS),
  armor: varios(ARMADURAS_DA_CLASSE),
  weapons: varios(ARMAS_DA_CLASSE),
  gold: inteiro(0, 99999, 100),
  casting: z.enum(TIPOS_DE_CONJURACAO).catch('none'),
  castingAbility: z.enum(ATRIBUTOS).catch('int'),
  /** O slug da classe do catálogo de quem ela usa a lista de magias. */
  spellList: texto,
  features: esquemaDosPoderes,
  description: texto,
})

export const esquemaDaSubclasse = z.object({
  slug: texto,
  /** O slug da classe do catálogo ou a `key` da classe própria. */
  class: texto,
  className: texto,
  features: esquemaDosPoderes,
  description: texto,
})

/** Por onde as subclasses próprias apontam para a classe (null: a criação não é uma classe). */
export const chaveDaClasse = (c: Criacao) =>
  c.type === 'class' ? esquemaDaClasse.parse(c.data).key || null : null

// ---- Registros ----

const juntar = (...partes: (string | false | undefined)[]) => partes.filter(Boolean).join(' · ')

const paragrafo = (rotulo: string, valor: string) => valor && `**${rotulo}:** ${valor}`

const nomeDoDano = (t: string) => (NOME_DO_TIPO_DE_DANO[t] ?? '').toLowerCase()

export function resumoDaMagia(m: z.output<typeof esquemaDaMagia>) {
  return juntar(
    m.level === 0
      ? `Truque de ${NOME_DA_ESCOLA[m.school]}`
      : `${NOME_DA_ESCOLA[m.school]} de nível ${m.level}`,
    m.castingTime,
    m.range,
    m.attack && 'jogada de ataque',
    m.save && `salv. ${NOME_DO_ATRIBUTO[m.save].sigla}`,
    m.damage && `${m.damage} ${nomeDoDano(m.damageType)}`.trim(),
  )
}

function dadosDaMagia(r: RegistroProprio): RegistroDoConteudo<'spell'>['data'] {
  const m = esquemaDaMagia.parse(r.data)
  return {
    key: r.slug,
    level: m.level,
    school: m.school,
    classes: [],
    castingTime: { action: 'action' },
    ritual: m.ritual,
    range: { kind: 'special' },
    components: {
      verbal: m.components.includes('V'),
      somatic: m.components.includes('S'),
      material: m.components.includes('M'),
    },
    duration: { kind: 'special' },
    concentration: m.concentration,
    attack: m.attack ? 'ranged' : undefined,
    save: m.save ? { ability: m.save, onSuccess: 'special' } : undefined,
    damage: m.damage
      ? [{ type: m.damageType, bySlotLevel: { [String(Math.max(1, m.level))]: m.damage } }]
      : undefined,
    summary: resumoDaMagia(m),
    description: [
      paragrafo('Componentes', m.components.join(', ')),
      paragrafo(
        'Duração',
        [m.concentration && 'Concentração', m.duration].filter(Boolean).join(', '),
      ),
      m.ritual && 'Pode ser conjurada como ritual.',
      m.description,
    ]
      .filter(Boolean)
      .join('\n\n'),
  }
}

export function resumoDoTalento(t: z.output<typeof esquemaDoTalento>) {
  const siglas = t.increase.map((a) => NOME_DO_ATRIBUTO[a].sigla)
  return juntar(
    t.level > 0 && `A partir do nível ${t.level}`,
    t.prerequisite,
    siglas.length > 0 &&
      (siglas.length === ATRIBUTOS.length ? '+1 num atributo' : `+1 em ${siglas.join(' ou ')}`),
    t.repeatable && 'pode repetir',
  )
}

function dadosDoTalento(r: RegistroProprio): RegistroDoConteudo<'feat'>['data'] {
  const t = esquemaDoTalento.parse(r.data)
  return {
    key: r.slug,
    category: t.category,
    prerequisites: {
      ...(t.level ? { level: t.level } : {}),
      ...(t.prerequisite ? { text: t.prerequisite } : {}),
    },
    repeatable: t.repeatable,
    abilityIncrease: t.increase.length
      ? { choose: 1, from: t.increase, amount: 1, max: t.category === 'epicBoon' ? 30 : 20 }
      : undefined,
    summary: resumoDoTalento(t),
    description: t.description,
  }
}

function dadosDaEspecie(r: RegistroProprio): RegistroDoConteudo<'species'>['data'] {
  const e = esquemaDaEspecie.parse(r.data)
  const nomes = e.resistances.map(nomeDoDano)
  const maisPv: Efeito = { target: 'hpMax', mode: 'bonus', perLevel: 1 }
  return {
    key: r.slug,
    creatureType: 'humanoid',
    sizeOptions: e.sizes,
    speedMeters: e.speed,
    traits: [
      ...(e.darkvision > 0
        ? [
            {
              name: 'Visão no Escuro',
              description: `Você enxerga no escuro até ${String(e.darkvision).replace('.', ',')} m.`,
              grants: { senses: [{ kind: 'darkvision' as const, meters: e.darkvision }] },
            },
          ]
        : []),
      ...(nomes.length
        ? [
            {
              name: 'Resistência a dano',
              description: `Você tem Resistência a dano ${nomes.join(', ')}.`,
              grants: { resistances: e.resistances },
            },
          ]
        : []),
      ...(e.extraHp
        ? [
            {
              name: 'Vigor a mais',
              description: 'Seu máximo de PV aumenta em 1 por nível.',
              effects: [maisPv],
            },
          ]
        : []),
      ...e.traits.map((t) => ({ name: t.name, description: t.text })),
    ],
    description: e.description,
  }
}

function dadosDoAntecedente(r: RegistroProprio): RegistroDoConteudo<'background'>['data'] {
  const a = esquemaDoAntecedente.parse(r.data)
  const ouro = (amount: number) => ({ amount, coin: 'gp' as const })
  return {
    key: r.slug,
    abilityOptions: a.abilities,
    feat: a.feat ? { slug: a.feat } : undefined,
    grants: { skills: a.skills, tools: a.tool ? [a.tool] : [] },
    startingEquipment: a.items.length
      ? [
          {
            option: 'A',
            items: a.items.map(({ slug, qty }) => ({ slug, qty })),
            coins: ouro(a.gold),
          },
          // Como nos antecedentes do livro: ou os itens, ou 50 PO.
          { option: 'B', items: [], coins: ouro(50) },
        ]
      : [{ option: 'A', items: [], coins: ouro(a.gold) }],
    description: a.description,
  }
}

/** Os espaços de magia por nível da classe, do 1 ao 20 (as tabelas do Clérigo e do Paladino). */
const ESPACOS = {
  full: [
    [2, 0, 0, 0, 0, 0, 0, 0, 0],
    [3, 0, 0, 0, 0, 0, 0, 0, 0],
    [4, 2, 0, 0, 0, 0, 0, 0, 0],
    [4, 3, 0, 0, 0, 0, 0, 0, 0],
    [4, 3, 2, 0, 0, 0, 0, 0, 0],
    [4, 3, 3, 0, 0, 0, 0, 0, 0],
    [4, 3, 3, 1, 0, 0, 0, 0, 0],
    [4, 3, 3, 2, 0, 0, 0, 0, 0],
    [4, 3, 3, 3, 1, 0, 0, 0, 0],
    [4, 3, 3, 3, 2, 0, 0, 0, 0],
    [4, 3, 3, 3, 2, 1, 0, 0, 0],
    [4, 3, 3, 3, 2, 1, 0, 0, 0],
    [4, 3, 3, 3, 2, 1, 1, 0, 0],
    [4, 3, 3, 3, 2, 1, 1, 0, 0],
    [4, 3, 3, 3, 2, 1, 1, 1, 0],
    [4, 3, 3, 3, 2, 1, 1, 1, 0],
    [4, 3, 3, 3, 2, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ],
  half: [
    [2, 0, 0, 0, 0],
    [2, 0, 0, 0, 0],
    [3, 0, 0, 0, 0],
    [3, 0, 0, 0, 0],
    [4, 2, 0, 0, 0],
    [4, 2, 0, 0, 0],
    [4, 3, 0, 0, 0],
    [4, 3, 0, 0, 0],
    [4, 3, 2, 0, 0],
    [4, 3, 2, 0, 0],
    [4, 3, 3, 0, 0],
    [4, 3, 3, 0, 0],
    [4, 3, 3, 1, 0],
    [4, 3, 3, 1, 0],
    [4, 3, 3, 2, 0],
    [4, 3, 3, 2, 0],
    [4, 3, 3, 3, 1],
    [4, 3, 3, 3, 1],
    [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2],
  ],
}

const TRUQUES = (nivel: number) => (nivel < 4 ? 3 : nivel < 10 ? 4 : 5)

const PREPARADAS = {
  full: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  half: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
}

/** Os níveis em que toda classe ganha um talento. */
const NIVEIS_DE_TALENTO = [4, 8, 12, 16]
const NIVEL_DA_DADIVA = 19
/** O nível em que se escolhe a subclasse, em todas as classes de 2024. */
const NIVEL_DA_SUBCLASSE = 3

type Poderes = z.output<typeof esquemaDosPoderes>

/** Os slugs das características que a classe (ou subclasse) gera em `caracteristicasProprias`. */
const slugDoPoder = (r: RegistroProprio, i: number) => `${r.slug}-p${i}`
const poderesDoNivel = (r: RegistroProprio, features: Poderes, nivel: number) =>
  features.flatMap((f, i) => (f.level === nivel ? [slugDoPoder(r, i)] : []))

function dadosDaClasse(r: RegistroProprio): RegistroDoConteudo<'class'>['data'] {
  const c = esquemaDaClasse.parse(r.data)
  const { casting } = c
  const grants = { armor: c.armor, weapons: c.weapons }
  return {
    key: c.key,
    hitDie: c.hitDie,
    primaryAbilities: c.primary,
    savingThrows: c.saves,
    grants,
    choices: c.skillCount
      ? [
          {
            id: 'pericias',
            label: c.skillCount === 1 ? 'Escolha 1 perícia' : `Escolha ${c.skillCount} perícias`,
            kind: 'skill',
            choose: c.skillCount,
            from: c.skills.length ? c.skills : [...PERICIAS],
          },
        ]
      : [],
    startingEquipment: [{ option: 'A', items: [], coins: { amount: c.gold, coin: 'gp' } }],
    multiclass: {
      prerequisites: {
        abilities: Object.fromEntries(c.primary.map((a) => [a, 13])),
        any: true,
      },
      // Como no livro: quem entra pela multiclasse não ganha a armadura pesada.
      grants: { ...grants, armor: c.armor.filter((a) => a !== 'heavy') },
    },
    spellcasting:
      casting === 'none'
        ? undefined
        : { ability: c.castingAbility, progression: casting, preparation: 'prepared' },
    subclassLevel: NIVEL_DA_SUBCLASSE,
    subclasses: [],
    progression: Array.from({ length: 20 }, (_, i) => {
      const level = i + 1
      return {
        level,
        profBonus: 2 + Math.floor(i / 4),
        features: [
          ...(casting !== 'none' && level === 1 ? [`${r.slug}-magia`] : []),
          ...poderesDoNivel(r, c.features, level),
          ...(NIVEIS_DE_TALENTO.includes(level) ? [`${r.slug}-aumento`] : []),
          ...(level === NIVEL_DA_DADIVA ? [`${r.slug}-dadiva`] : []),
        ],
        ...(casting === 'none'
          ? {}
          : {
              slots: ESPACOS[casting][i],
              preparedSpells: PREPARADAS[casting][i],
              ...(casting === 'full' ? { cantrips: TRUQUES(level) } : {}),
            }),
      }
    }),
    summary: '',
    description: c.description,
  }
}

function dadosDaSubclasse(r: RegistroProprio): RegistroDoConteudo<'subclass'>['data'] {
  const s = esquemaDaSubclasse.parse(r.data)
  const niveis = [...new Set(s.features.map((f) => f.level))].sort((a, b) => a - b)
  return {
    key: r.slug,
    class: s.class,
    progression: niveis.map((level) => ({
      level,
      features: poderesDoNivel(r, s.features, level),
    })),
    summary: 'Criada pelo mestre',
    description: s.description,
  }
}

/** Os registros das características: os poderes em texto e, na classe, os talentos e as magias. */
function caracteristicasProprias(r: RegistroProprio): RegistroDoConteudo<'feature'>[] {
  if (r.type !== 'class' && r.type !== 'subclass') return []
  const caracteristica = (
    slug: string,
    name: string,
    level: number,
    data: Partial<RegistroDoConteudo<'feature'>['data']>,
  ): RegistroDoConteudo<'feature'> => ({
    type: 'feature',
    slug,
    origin: 'homebrew',
    name,
    version: 1,
    data: { key: slug, owner: { class: r.slug, level }, ...data },
  })
  const poderes = (features: Poderes) =>
    features.map((f, i) =>
      caracteristica(slugDoPoder(r, i), f.name, f.level, { description: f.text }),
    )
  if (r.type === 'subclass') return poderes(esquemaDaSubclasse.parse(r.data).features)

  const c = esquemaDaClasse.parse(r.data)
  const talento = (category: string | string[], label: string, recommended?: string) => [
    {
      id: 'talento',
      label,
      kind: 'feat' as const,
      choose: 1,
      from: { filter: { type: 'feat', category } },
      recommended,
    },
  ]
  const magias = (id: string, label: string, counter: string, filtro: Record<string, unknown>) => ({
    id,
    label,
    kind: 'spell' as const,
    choose: { counter },
    from: { filter: { type: 'spell', classes: c.spellList, ...filtro } },
  })
  return [
    ...poderes(c.features),
    caracteristica(`${r.slug}-aumento`, 'Aumento no Valor de Atributo', NIVEIS_DE_TALENTO[0], {
      choices: talento(['general', 'origin'], 'Talento', 'aumento-no-valor-de-atributo'),
      description:
        'Você ganha o talento Aumento no Valor de Atributo ou outro para o qual se qualifique.',
    }),
    caracteristica(`${r.slug}-dadiva`, 'Dádiva Épica', NIVEL_DA_DADIVA, {
      choices: talento('epicBoon', 'Dádiva Épica'),
      description: 'Você ganha um talento de Dádiva Épica.',
    }),
    ...(c.casting === 'none'
      ? []
      : [
          caracteristica(`${r.slug}-magia`, 'Conjuração de Magia', 1, {
            choices: [
              ...(c.casting === 'full'
                ? [magias('truques', 'Truques', 'cantrips', { level: 0 })]
                : []),
              magias('magias', 'Magias preparadas', 'preparedSpells', { minLevel: 1 }),
            ],
            description: `Você conjura magias com ${NOME_DO_ATRIBUTO[c.castingAbility].nome}.`,
          }),
        ]),
  ]
}

const DADOS = {
  spell: dadosDaMagia,
  feat: dadosDoTalento,
  species: dadosDaEspecie,
  background: dadosDoAntecedente,
  class: dadosDaClasse,
  subclass: dadosDaSubclasse,
}

const comoRegistro = (r: RegistroProprio): RegistroDoConteudo => ({
  type: r.type,
  slug: r.slug,
  origin: 'homebrew',
  name: r.name,
  version: 1,
  data: DADOS[r.type](r),
})

/** O talento de origem criado pelo mestre, que o antecedente leva junto. */
function talentoDoAntecedente(r: RegistroProprio): RegistroProprio[] {
  if (r.type !== 'background') return []
  const { feat, ownFeat } = esquemaDoAntecedente.parse(r.data)
  return ownFeat ? [{ slug: feat, type: 'feat', name: ownFeat.name, data: ownFeat.data }] : []
}

/** O que cada slug guarda, para a ficha nova levar a cópia (`comOsProprios`). */
const copias = new Map<string, RegistroProprio>()

export const copiaDoProprio = (slug: string) => copias.get(slug)

/** Deixa os registros próprios à mão do catálogo (que nunca os pede à API). */
export function usarProprios(registros: RegistroProprio[]) {
  const novos = registros
    .flatMap((r) => [r, ...talentoDoAntecedente(r)])
    .filter((r) => !copias.has(r.slug))
  novos.forEach((r) => copias.set(r.slug, r))
  guardarProprios(novos.flatMap((r) => [comoRegistro(r), ...caracteristicasProprias(r)]))
}

const ehTipoDeRegistro = (t: string): t is RegistroProprio['type'] =>
  (TIPOS_DE_REGISTRO_PROPRIO as readonly string[]).includes(t)

/** A cópia que a ficha guarda (null: arma e item não são registros). */
export function proprioDaCriacao(c: Criacao): RegistroProprio | null {
  const { slug, ...data } = c.data
  return ehTipoDeRegistro(c.type) && typeof slug === 'string' && slug
    ? { slug, type: c.type, name: c.name, data }
    : null
}

/** As criações da campanha como registros do catálogo, prontas para os seletores. */
export function registrosDasCriacoes<T extends RegistroProprio['type']>(criacoes: Criacao[]) {
  const proprios = criacoes.flatMap((c) => proprioDaCriacao(c) ?? [])
  usarProprios(proprios)
  return proprios.map((r) => comoRegistro(r) as RegistroDoConteudo<T>)
}

/** A subclasse própria é desta classe (do livro ou também própria). */
export const subclasseServeNa = (
  s: RegistroDoConteudo<'subclass'>,
  classe: RegistroDoConteudo<'class'>,
) => s.data.class === (classe.origin === 'homebrew' ? classe.data.key : classe.slug)

/** Os poderes que a classe e a subclasse próprias já deram: só texto, a ficha mostra para ler. */
export const poderesDaFicha = (d: DadosDnd2024) =>
  d.identity.classes.flatMap((c) =>
    [c.ref, c.subclassRef].flatMap((ref) => {
      const r = ref && d.homebrew.find((x) => x.slug === ref.slug)
      if (!r) return []
      const esquema = r.type === 'class' ? esquemaDaClasse : esquemaDaSubclasse
      return esquema
        .parse(r.data)
        .features.filter((f) => f.level <= c.level)
        .map((f, i) => ({ ...f, id: `${r.slug}-${i}`, de: r.name }))
    }),
  )

/** Todas as refs de criações do mestre que a ficha usa. */
const refsProprias = (d: DadosDnd2024) =>
  [
    d.identity.speciesRef,
    d.identity.backgroundRef,
    ...d.identity.classes.flatMap((c) => [c.ref, c.subclassRef]),
    ...d.feats.map((f) => f.ref),
    ...d.spellcasting.spells.map((m) => m.ref),
  ].filter((r): r is Ref => r?.origin === 'homebrew')

/** A ficha com a cópia de cada criação do mestre que ela usa (na criação e ao subir de nível). */
export function comOsProprios(d: DadosDnd2024): DadosDnd2024 {
  const jaTem = new Set(d.homebrew.map((r) => r.slug))
  const faltam = [...new Set(refsProprias(d).map((r) => r.slug))]
    .filter((slug) => !jaTem.has(slug))
    .flatMap((slug) => copias.get(slug) ?? [])
  return faltam.length ? { ...d, homebrew: [...d.homebrew, ...faltam] } : d
}

export const resumoDoItem = (i: z.output<typeof esquemaDoItem>) => [
  ...(i.qty !== 1 ? [`${i.qty}×`] : []),
  i.weight ? `${String(i.weight).replace('.', ',')} kg` : 'Sem peso',
  ...(i.ref ? ['Do catálogo'] : []),
]

// ---- Para a ficha ----

/** O que a criação põe na ficha, ao adicionar e ao "Dar para…". */
export function partesDaCriacao(c: Criacao, onde = 'backpack'): ParteDaCriacao[] {
  if (c.type === 'weapon') {
    const a = esquemaDaArma.parse(c.data)
    return [
      {
        list: 'attacks',
        data: {
          name: c.name,
          range: a.range,
          toHit: a.bonus,
          damage: a.dice,
          damageType: nomeDoDano(a.damageType),
          notes: a.notes,
          kind: a.kind,
          auto: { dice: a.dice, bonus: a.bonus, ability: a.ability },
        },
      },
      {
        list: 'inventory.equipment',
        data: {
          name: c.name,
          qty: 1,
          weight: a.weight,
          notes: a.notes,
          equipped: true,
          attuned: false,
          fromGm: true,
        },
      },
    ]
  }
  if (c.type === 'item') {
    const { ref, baseRef, ...i } = esquemaDoItem.parse(c.data)
    return [
      {
        list: `inventory.${onde}`,
        data: {
          ...(ref ? { ref } : {}),
          ...(baseRef ? { baseRef } : {}),
          name: c.name,
          ...i,
          equipped: false,
          attuned: false,
          fromGm: true,
        },
      },
    ]
  }
  const proprio = proprioDaCriacao(c)
  if (!proprio) return []
  const ref: Ref = { type: proprio.type, slug: proprio.slug, origin: 'homebrew' }
  const copia: ParteDaCriacao = { list: 'homebrew', data: { ...proprio } }
  if (c.type === 'feat') return [copia, { list: 'feats', data: { ref, source: 'manual' } }]
  if (c.type === 'spell') {
    const m = esquemaDaMagia.parse(proprio.data)
    return [
      copia,
      {
        list: 'spellcasting.spells',
        data: {
          ref,
          name: c.name,
          level: m.level,
          prepared: false,
          alwaysPrepared: false,
          source: '',
          concentration: m.concentration,
          damage: m.damage,
          notes: '',
        },
      },
    ]
  }
  return []
}

/** O ataque como a ficha mostra e rola: o da arma do mestre segue os números da ficha. */
export function ataqueNaFicha(a: Ataque, n: Numeros): Ataque {
  if (!a.auto) return a
  const mod = (x: (typeof ATRIBUTOS)[number]) => n.atributos[x].mod
  const ability =
    a.auto.ability !== 'finesse' ? a.auto.ability : mod('dex') > mod('str') ? 'dex' : 'str'
  const dano = mod(ability) + a.auto.bonus
  return {
    ...a,
    ability,
    toHit: n.proficiencia.valor + mod(ability) + a.auto.bonus,
    damage:
      a.auto.dice && dano ? `${a.auto.dice}${dano < 0 ? '-' : '+'}${Math.abs(dano)}` : a.auto.dice,
  }
}
