import { z } from 'zod'
import { guardarProprios, type Efeito, type Ref, type RegistroDoConteudo } from '@/lib/api/conteudo'
import type { Criacao, ParteDaCriacao } from '@/lib/api/homebrew'
import { NOME_DA_ESCOLA } from './catalogo/filtros'
import {
  ATRIBUTOS,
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
 * espécie e antecedente viram registros iguais aos do catálogo, montados a partir do que o mestre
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

const DADOS = {
  spell: dadosDaMagia,
  feat: dadosDoTalento,
  species: dadosDaEspecie,
  background: dadosDoAntecedente,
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
  guardarProprios(novos.map(comoRegistro))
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

/** Todas as refs de criações do mestre que a ficha usa. */
const refsProprias = (d: DadosDnd2024) =>
  [
    d.identity.speciesRef,
    d.identity.backgroundRef,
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
