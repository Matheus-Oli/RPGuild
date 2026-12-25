import {
  textoDaRef,
  type Ativacao,
  type Concessoes,
  type Efeito,
  type Escolha,
  type FormulaDeCa,
  type Recurso,
  type Ref,
  type RegistroDoConteudo,
  type TipoDoConteudo,
} from '@/lib/api/conteudo'
import { PERICIAS, type DadosDnd2024, type ItemDoInventario } from '../dados'

/**
 * O catálogo que o motor recebe (já carregado) e as "fontes" da ficha: cada registro que concede
 * algo (classe, característica, espécie e traços, subespécie, antecedente, talento, item). Sem
 * React: o motor e a carga em lote (`useCatalogoDaFicha`) usam as mesmas funções.
 */

/** `textoDaRef` → registro (null: a API respondeu que não existe). */
export type Catalogo = ReadonlyMap<string, RegistroDoConteudo | null>

export const CATALOGO_VAZIO: Catalogo = new Map()

/**
 * O registro de uma ref; o que não existe no Legacy cai no 2024 (como no seed), e o que uma criação
 * do mestre cita (talento, ferramenta) também é do 2024.
 */
export function buscar<T extends TipoDoConteudo>(
  cat: Catalogo,
  tipo: T,
  slug: string,
  origem: Ref['origin'] = '2024',
): RegistroDoConteudo<T> | null {
  const achado =
    cat.get(textoDaRef({ type: tipo, slug, origin: origem })) ??
    (origem !== '2024' ? cat.get(textoDaRef({ type: tipo, slug, origin: '2024' })) : null)
  return (achado ?? null) as RegistroDoConteudo<T> | null
}

/** O registro de uma ref da ficha, se ela for daquele tipo. */
export const daRef = <T extends TipoDoConteudo>(cat: Catalogo, ref: Ref | undefined, tipo: T) =>
  ref && ref.type === tipo ? buscar(cat, tipo, ref.slug, ref.origin) : null

/** A ficha aponta para o catálogo em algum lugar (sem nenhuma `ref`, é customizada). */
export function temRef(d: DadosDnd2024) {
  const { identity: id, inventory } = d
  return (
    !!(id.speciesRef || id.subspeciesRef || id.backgroundRef) ||
    id.classes.some((c) => c.ref || c.subclassRef) ||
    d.feats.length > 0 ||
    [...inventory.equipment, ...inventory.backpack].some((i) => i.ref) ||
    d.spellcasting.spells.some((m) => m.ref) ||
    d.features.some((f) => f.ref) ||
    d.companions.some((c) => c.ref)
  )
}

/** As refs da identidade (classes, subclasses, espécie, subespécie, antecedente). */
const refsDaIdentidade = (d: DadosDnd2024): Ref[] => {
  const { identity: id } = d
  return [
    ...id.classes.flatMap((c) => [c.ref, c.subclassRef]),
    id.speciesRef,
    id.subspeciesRef,
    id.backgroundRef,
  ].filter((r): r is Ref => !!r)
}

/**
 * A identidade já veio do catálogo (todas as refs dela respondidas, mesmo as que não existem).
 * Antes disso a ficha mostra os números provisórios.
 */
export const identidadeCarregada = (d: DadosDnd2024, cat: Catalogo) =>
  refsDaIdentidade(d).every((r) => cat.has(textoDaRef(r)))

export type TipoDaFonte =
  | 'class'
  | 'multiclass'
  | 'subclass'
  | 'feature'
  | 'species'
  | 'subspecies'
  | 'background'
  | 'feat'
  | 'item'
  | 'spell'
  | 'activation'
  | 'condition'

/** A chave da condição na ficha (`conditions`) e o slug do registro dela no catálogo. */
export const SLUG_DA_CONDICAO: Record<string, string> = {
  blinded: 'cego',
  charmed: 'enfeiticado',
  deafened: 'surdo',
  frightened: 'amedrontado',
  grappled: 'agarrado',
  incapacitated: 'incapacitado',
  invisible: 'invisivel',
  paralyzed: 'paralisado',
  petrified: 'petrificado',
  poisoned: 'envenenado',
  prone: 'caido',
  restrained: 'impedido',
  stunned: 'atordoado',
  unconscious: 'inconsciente',
}

/** Uma ação com ativação de um registro da ficha e de onde ela vem. */
export interface AtivacaoDaFonte {
  ativacao: Ativacao
  via: 'caracteristica' | 'magia' | 'item' | 'talento' | 'especie'
  /** Magia da ficha (`Magia.id`) ou concedida (`concedida:<slug>`) que dá a ativação. */
  magiaId?: string
}

/** A lista de ativações de um registro (uma só ou várias). */
export const listaDeAtivacoes = (a: Ativacao | Ativacao[] | undefined): Ativacao[] =>
  a === undefined ? [] : Array.isArray(a) ? a : [a]

/** Um registro (ou traço) que concede algo à ficha. */
export interface Fonte {
  /** O nome que aparece nas dicas ("Guerreiro", "Alerta", "Robustez Anã", "Anel de Proteção"). */
  nome: string
  tipo: TipoDaFonte
  /** O começo da chave das escolhas em `choices` ("class:guerreiro"). */
  prefixo: string
  grants?: Concessoes
  effects?: Efeito[]
  choices?: Escolha[]
  acFormula?: FormulaDeCa
  hpBonus?: { atLevel3?: number; perClassLevelAfter?: number }
  /** Contadores (usos de Fúria, Inspiração de Bardo); `byLevel` pelo nível da classe dona. */
  resources?: Recurso[]
  /** Ataques por ação (Ataque Extra): vale o maior, não soma entre classes. */
  attacksPerAction?: number
  /** As ações com ativação do registro (Fúria, Marca do Caçador, o item). */
  activations?: AtivacaoDaFonte[]
  /** Item com cargas (varinha, cajado): conta no card Recursos. */
  charges?: { max: number | string; recharge?: 'dawn'; regain?: string }
  /** Nível na classe dona (classe, característica de classe e de subclasse). */
  nivelDaClasse?: number
  /** O item do inventário (efeitos com `requires` olham equipado e sintonizado). */
  item?: ItemDoInventario
  /** O item exige sintonização: nada dele vale sem `attuned` (12.9). */
  exigeSintonia?: boolean
  /** Origem do registro (as refs que ele cita usam a mesma). */
  origem: Ref['origin']
}

export const itensDaFicha = (d: DadosDnd2024) => [...d.inventory.equipment, ...d.inventory.backpack]

export const nivelTotal = (d: DadosDnd2024) => d.identity.classes.reduce((t, c) => t + c.level, 0)

/** Os slugs de características de uma linha da progressão (sem a marca `{ subclassFeature }`). */
export const slugsDaLinha = (p: { features: unknown[] }) =>
  p.features.filter((f): f is string => typeof f === 'string')

/** A tabela de espaços da multiclasse (12.2). */
export const REF_DOS_ESPACOS_DA_MULTICLASSE: Ref = {
  type: 'table',
  slug: 'multiclasse-espacos-de-magia-por-nivel-de-magia',
  origin: '2024',
}

/** As fontes da ficha com o que já está no catálogo (o que falta fica de fora). */
export function fontesDaFicha(d: DadosDnd2024, cat: Catalogo): Fonte[] {
  const fontes: Fonte[] = []
  const nivel = nivelTotal(d)

  d.identity.classes.forEach((c, i) => {
    const classe = daRef(cat, c.ref, 'class')
    if (classe) {
      const inicial = i === 0
      fontes.push({
        nome: classe.name,
        tipo: inicial ? 'class' : 'multiclass',
        prefixo: `class:${classe.slug}`,
        grants: inicial ? classe.data.grants : classe.data.multiclass?.grants,
        choices: inicial ? classe.data.choices : classe.data.multiclass?.choices,
        resources: classe.data.resources,
        nivelDaClasse: c.level,
        origem: classe.origin,
      })
      for (const p of classe.data.progression)
        if (p.level <= c.level)
          for (const slug of slugsDaLinha(p)) {
            const f = buscar(cat, 'feature', slug, classe.origin)
            if (f) fontes.push(...daCaracteristica(d, f, c.level))
          }
    }
    const sub = daRef(cat, c.subclassRef, 'subclass')
    if (sub) {
      if (sub.data.resources?.length)
        fontes.push({
          nome: sub.name,
          tipo: 'subclass',
          prefixo: `subclass:${sub.slug}`,
          resources: sub.data.resources,
          nivelDaClasse: c.level,
          origem: sub.origin,
        })
      for (const p of sub.data.progression)
        if (p.level <= c.level)
          for (const slug of p.features) {
            const f = buscar(cat, 'feature', slug, sub.origin)
            if (f) fontes.push(...daCaracteristica(d, f, c.level))
          }
    }
  })

  const especie = daRef(cat, d.identity.speciesRef, 'species')
  if (especie)
    for (const t of especie.data.traits)
      if (!t.atLevel || t.atLevel <= nivel)
        fontes.push({
          nome: t.name,
          tipo: 'species',
          prefixo: `species:${especie.slug}`,
          grants: t.grants,
          effects: t.effects,
          choices: t.choices,
          resources: t.resources,
          activations: listaDeAtivacoes(t.activation).map((ativacao) => ({
            ativacao,
            via: 'especie' as const,
          })),
          origem: especie.origin,
        })
  // Escolhas da raça Legacy fora dos traços (Meio-Elfo: idioma).
  if (especie?.data.choices?.length)
    fontes.push({
      nome: especie.name,
      tipo: 'species',
      prefixo: `species:${especie.slug}`,
      choices: especie.data.choices,
      origem: especie.origin,
    })

  const subespecie = daRef(cat, d.identity.subspeciesRef, 'subspecies')
  if (subespecie)
    for (const t of subespecie.data.traits)
      if (!t.atLevel || t.atLevel <= nivel)
        fontes.push({
          nome: subespecie.name,
          tipo: 'subspecies',
          prefixo: `subspecies:${subespecie.slug}`,
          grants: t.grants,
          effects: t.effects,
          choices: t.choices,
          origem: subespecie.origin,
        })

  const antecedente = daRef(cat, d.identity.backgroundRef, 'background')
  if (antecedente)
    fontes.push({
      nome: antecedente.name,
      tipo: 'background',
      prefixo: `background:${antecedente.slug}`,
      grants: antecedente.data.grants,
      choices: antecedente.data.choices,
      origem: antecedente.origin,
    })

  // Características adicionadas do catálogo (a que a classe já dá não conta duas vezes).
  const daClasse = new Set(fontes.filter((f) => f.tipo === 'feature').map((f) => f.prefixo))
  for (const c of d.features) {
    const f = daRef(cat, c.ref, 'feature')
    if (!f || daClasse.has(`feature:${f.slug}`)) continue
    const dona = d.identity.classes.find(
      (x) => daRef(cat, x.ref, 'class')?.slug === f.data.owner.class,
    )
    fontes.push(...daCaracteristica(d, f, dona?.level ?? nivel))
  }

  for (const f of d.feats) {
    const talento = daRef(cat, f.ref, 'feat')
    if (talento)
      fontes.push({
        nome: talento.name,
        tipo: 'feat',
        prefixo: `feat:${talento.slug}`,
        grants: talento.data.grants,
        effects: talento.data.effects,
        choices: talento.data.choices,
        resources: talento.data.resources,
        activations: listaDeAtivacoes(talento.data.activation).map((ativacao) => ({
          ativacao,
          via: 'talento' as const,
        })),
        origem: talento.origin,
      })
  }

  for (const item of itensDaFicha(d)) {
    const magico = daRef(cat, item.ref, 'magicItem')
    if (magico)
      fontes.push({
        nome: magico.name,
        tipo: 'item',
        prefixo: `item:${item.id}`,
        grants: magico.data.grants,
        effects: magico.data.effects,
        resources: magico.data.resources,
        activations: listaDeAtivacoes(magico.data.activation).map((ativacao) => ({
          ativacao,
          via: 'item' as const,
        })),
        charges: magico.data.charges,
        item,
        exigeSintonia: magico.data.attunement?.required,
        origem: magico.origin,
      })
  }

  // Condições marcadas e as que elas incluem (Paralisado inclui Incapacitado): os `effects` delas.
  const vistas = new Set<string>()
  const fila = d.conditions.flatMap((c) => SLUG_DA_CONDICAO[c] ?? [])
  for (let slug = fila.shift(); slug !== undefined; slug = fila.shift()) {
    if (vistas.has(slug)) continue
    vistas.add(slug)
    const condicao = buscar(cat, 'condition', slug)
    if (!condicao) continue
    fontes.push({
      nome: condicao.name,
      tipo: 'condition',
      prefixo: `condition:${slug}`,
      effects: condicao.data.effects,
      origem: condicao.origin,
    })
    fila.push(...(condicao.data.includes ?? []))
  }

  // Magias com ativação: as da ficha e as concedidas (Marca do Caçador pelo Inimigo Favorito).
  const jaTem = new Set(d.spellcasting.spells.flatMap((m) => (m.ref ? [m.ref.slug] : [])))
  for (const m of d.spellcasting.spells) {
    const magia = daRef(cat, m.ref, 'spell')
    if (magia?.data.activation)
      fontes.push({
        nome: magia.name,
        tipo: 'spell',
        prefixo: `spell:${m.id}`,
        activations: [{ ativacao: magia.data.activation, via: 'magia', magiaId: m.id }],
        origem: magia.origin,
      })
  }
  for (const g of fontes.flatMap((f) => f.grants?.spells ?? [])) {
    if (jaTem.has(g.slug)) continue
    jaTem.add(g.slug)
    const magia = buscar(cat, 'spell', g.slug, g.origin ?? '2024')
    if (magia?.data.activation)
      fontes.push({
        nome: magia.name,
        tipo: 'spell',
        prefixo: `spell:concedida:${g.slug}`,
        activations: [
          { ativacao: magia.data.activation, via: 'magia', magiaId: `concedida:${g.slug}` },
        ],
        origem: magia.origin,
      })
  }

  // Ativação ligada: os `effects` e `grants` dela passam a valer (o item só se ele vale).
  const ligadas = new Set(d.activations.filter((a) => a.active).map((a) => a.id))
  for (const f of [...fontes])
    for (const { ativacao } of f.activations ?? [])
      if (ligadas.has(ativacao.id) && (ativacao.effects?.length || ativacao.grants))
        fontes.push({
          nome: ativacao.name,
          tipo: 'activation',
          prefixo: `activation:${ativacao.id}`,
          effects: ativacao.effects,
          grants: ativacao.grants,
          item: f.item,
          exigeSintonia: f.exigeSintonia,
          nivelDaClasse: f.nivelDaClasse,
          origem: f.origem,
        })
  return fontes
}

/** A característica e as opções escolhidas dela (Ordem Divina: Protetor dá armadura pesada). */
function daCaracteristica(
  d: DadosDnd2024,
  f: RegistroDoConteudo<'feature'>,
  nivelDaClasse: number,
): Fonte[] {
  const fonte: Fonte = {
    nome: f.name,
    tipo: 'feature',
    prefixo: `feature:${f.slug}`,
    grants: f.data.grants,
    effects: f.data.effects,
    choices: f.data.choices,
    acFormula: f.data.acFormula,
    hpBonus: f.data.hpBonus,
    resources: f.data.resources,
    activations: listaDeAtivacoes(f.data.activation).map((ativacao) => ({
      ativacao,
      via: 'caracteristica' as const,
    })),
    attacksPerAction:
      typeof f.data.attacksPerAction === 'number' ? f.data.attacksPerAction : undefined,
    nivelDaClasse,
    origem: f.origin,
  }
  const opcoes = Array.isArray(f.data.options) ? (f.data.options as OpcaoDeCaracteristica[]) : []
  const escolhidas = (f.data.choices ?? [])
    .filter((e) => e.kind === 'option')
    .flatMap((e) => escolhido(d, fonte, e))
  return [
    fonte,
    ...opcoes
      .filter((o) => escolhidas.includes(o.key) && (o.grants || o.effects))
      .map((o) => ({
        ...fonte,
        nome: `${f.name}: ${o.label}`,
        grants: o.grants,
        effects: o.effects,
        choices: undefined,
        acFormula: undefined,
        hpBonus: undefined,
        resources: undefined,
        activations: undefined,
        attacksPerAction: undefined,
      })),
  ]
}

/** Uma opção interna de característica (`options` do lote 7). */
export interface OpcaoDeCaracteristica {
  key: string
  label: string
  grants?: Concessoes
  effects?: Efeito[]
  extraCantrips?: number
}

/**
 * Escolha "option" que é de perícias e ferramentas (Habilidoso: "Três perícias ou ferramentas"):
 * cada valor é a chave de uma perícia ou o slug de uma ferramenta.
 */
export function deProficiencias(e: Escolha) {
  if (e.kind !== 'option' || Array.isArray(e.from) || !('filter' in e.from)) return false
  const tipos = ([] as unknown[]).concat(e.from.filter.type)
  return tipos.includes('skill') || tipos.includes('tool')
}

/** O que o jogador escolheu numa escolha da fonte (`choices["class:guerreiro:pericias"]`). */
export const escolhido = (d: DadosDnd2024, fonte: Fonte, escolha: Escolha) =>
  d.choices[`${fonte.prefixo}:${escolha.id}`] ?? []

/** Armas que são categoria (o resto é slug de uma arma). */
export const CATEGORIAS_DE_ARMA = ['simple', 'martial', 'martialLight', 'martialFinesseOrLight']

/** A armadura ou o escudo de um item do inventário: o próprio equipamento ou a base do item mágico. */
export function equipamentoDoItem(
  cat: Catalogo,
  item: ItemDoInventario,
): RegistroDoConteudo<'equipment'> | null {
  const comum = daRef(cat, item.ref, 'equipment')
  if (comum) return comum
  const magico = daRef(cat, item.ref, 'magicItem')
  if (!magico) return null
  const base = daRef(cat, item.baseRef, 'equipment')
  if (base) return base
  const slugs = magico.data.baseItem?.slugs
  return slugs?.length === 1 ? buscar(cat, 'equipment', slugs[0], magico.origin) : null
}

/**
 * Todas as refs que a ficha precisa com o catálogo que já tem: as da própria ficha e as que os
 * registros carregados citam (características até o nível, base dos itens mágicos, nomes de
 * ferramentas, idiomas e armas). A carga repete até não faltar nada.
 */
export function refsDaFicha(d: DadosDnd2024, cat: Catalogo): Ref[] {
  const refs: Ref[] = []
  const pedir = (ref: Ref) => {
    refs.push(ref)
    // Não existe nessa origem: pede o do 2024.
    if (ref.origin !== '2024' && cat.get(textoDaRef(ref)) === null)
      refs.push({ ...ref, origin: '2024' })
  }

  refsDaIdentidade(d).forEach(pedir)
  d.feats.forEach((f) => pedir(f.ref))
  // As condições marcadas e as que elas incluem.
  for (const c of d.conditions) {
    const slug = SLUG_DA_CONDICAO[c]
    if (!slug) continue
    pedir({ type: 'condition', slug, origin: '2024' })
  }
  for (const r of cat.values())
    if (r?.type === 'condition')
      for (const inc of (r as RegistroDoConteudo<'condition'>).data.includes ?? [])
        pedir({ type: 'condition', slug: inc, origin: '2024' })
  // Magias, características e companheiros do catálogo (o nome e o texto vêm dele).
  for (const x of [...d.spellcasting.spells, ...d.features, ...d.companions])
    if (x.ref) pedir(x.ref)
  for (const item of itensDaFicha(d)) {
    if (item.ref) pedir(item.ref)
    if (item.baseRef) pedir(item.baseRef)
    const magico = daRef(cat, item.ref, 'magicItem')
    const slugs = magico?.data.baseItem?.slugs
    if (magico && !item.baseRef && slugs?.length === 1)
      pedir({ type: 'equipment', slug: slugs[0], origin: magico.origin })
  }

  d.identity.classes.forEach((c) => {
    const classe = daRef(cat, c.ref, 'class')
    classe?.data.progression
      .filter((p) => p.level <= c.level)
      .forEach((p) =>
        slugsDaLinha(p).forEach((slug) => pedir({ type: 'feature', slug, origin: classe.origin })),
      )
    const sub = daRef(cat, c.subclassRef, 'subclass')
    sub?.data.progression
      .filter((p) => p.level <= c.level)
      .forEach((p) =>
        p.features.forEach((slug) => pedir({ type: 'feature', slug, origin: sub.origin })),
      )
  })
  // Multiclasse com duas ou mais classes que conjuram (sem o Pacto): a tabela de espaços.
  const conjuradoras = d.identity.classes.filter((c) => {
    const s = daRef(cat, c.ref, 'class')?.data.spellcasting
    return s && s.progression !== 'pact'
  })
  if (conjuradoras.length > 1) pedir(REF_DOS_ESPACOS_DA_MULTICLASSE)

  // Os nomes do que as fontes concedem (ferramentas, idiomas e armas específicas).
  for (const f of fontesDaFicha(d, cat)) {
    const g = f.grants
    g?.spells?.forEach((m) => pedir({ type: 'spell', slug: m.slug, origin: m.origin ?? f.origem }))
    g?.tools?.forEach((slug) => pedir({ type: 'equipment', slug, origin: f.origem }))
    g?.languages?.forEach((slug) => pedir({ type: 'language', slug, origin: f.origem }))
    g?.weapons
      ?.filter((w) => !CATEGORIAS_DE_ARMA.includes(w))
      .forEach((slug) => pedir({ type: 'equipment', slug, origin: f.origem }))
    for (const e of f.choices ?? []) {
      const tipo = e.kind === 'tool' ? 'equipment' : e.kind === 'language' ? 'language' : null
      if (tipo) escolhido(d, f, e).forEach((slug) => pedir({ type: tipo, slug, origin: f.origem }))
      if (deProficiencias(e))
        escolhido(d, f, e)
          .filter((v) => !(PERICIAS as readonly string[]).includes(v))
          .forEach((slug) => pedir({ type: 'equipment', slug, origin: f.origem }))
    }
  }
  return refs
}
