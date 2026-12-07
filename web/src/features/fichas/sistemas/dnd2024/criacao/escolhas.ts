import type { Escolha, RegistroDoConteudo } from '@/lib/api/conteudo'
import type { OpcaoDeCaracteristica } from '../motor/catalogo'
import type { EstadoDaCriacao } from './estado'

/**
 * As escolhas que o assistente pede, com a chave da 12.16 (`<type>:<slug>:<id>`): as da classe,
 * das características de nível 1, do antecedente, da espécie e dos talentos escolhidos. Cada uma
 * aparece num passo; o "Próximo" só libera com todas completas.
 */

export type PassoDaEscolha = 'classe' | 'antecedente' | 'especie' | 'magias'

export interface OpcaoInterna {
  key: string
  label: string
  /** Iniciado em Magia: o slug da classe da lista ("cleric" → "clerigo"). */
  class?: string
}

export interface EscolhaAtiva {
  chave: string
  /** O começo da chave ("feat:iniciado-em-magia"): `$lista` e `{ choice }` leem as irmãs. */
  prefixo: string
  escolha: Escolha
  /** Quem dá a escolha ("Guerreiro", "Estilo de Luta", "Elfo"). */
  dono: string
  passo: PassoDaEscolha
  quantidade: number
  /** Opções internas do registro (Ordem Divina; listas do Iniciado em Magia). */
  opcoes?: OpcaoInterna[]
  /** Valor que vem pronto (a lista do Iniciado em Magia que o antecedente define). */
  fixo?: string[]
  /** Magia concedida pelo talento (fonte `feat:<slug>`), não pela classe. */
  doTalento?: boolean
}

export interface RegistrosDasEscolhas {
  classe: RegistroDoConteudo<'class'> | null
  /** As características de nível 1 da classe. */
  caracteristicas: RegistroDoConteudo<'feature'>[]
  antecedente: RegistroDoConteudo<'background'> | null
  especie: RegistroDoConteudo<'species'> | null
  subespecie: RegistroDoConteudo<'subspecies'> | null
  /** Os talentos já carregados, pelo slug (do antecedente e os escolhidos). */
  talentos: ReadonlyMap<string, RegistroDoConteudo<'feat'>>
}

/** O valor de um contador da tabela da classe no nível 1 (`cantrips`, `weaponMastery`…). */
export function contadorDoNivel1(classe: RegistroDoConteudo<'class'> | null, nome: string) {
  const p = classe?.data.progression.find((x) => x.level === 1)
  if (!p) return 0
  const direto = (p as unknown as Record<string, unknown>)[nome]
  const v = typeof direto === 'number' ? direto : p.counters?.[nome]
  return typeof v === 'number' ? v : Number.parseInt(String(v ?? 0), 10) || 0
}

function quantidadeDe(escolha: Escolha, classe: RegistroDoConteudo<'class'> | null) {
  const c = escolha.choose
  if (typeof c === 'number') return c
  if ('counter' in c) return contadorDoNivel1(classe, c.counter)
  return c.start
}

const filtroDe = (e: Escolha) =>
  !Array.isArray(e.from) && 'filter' in e.from ? e.from.filter : undefined

/** Especialização: escolhe entre as perícias em que já é proficiente (depende da origem). */
export const dePericiasProficientes = (e: Escolha) => !!filtroDe(e)?.proficientSkills

const opcoesDoRegistro = (data: Record<string, unknown>): OpcaoInterna[] | undefined =>
  Array.isArray(data.options) ? (data.options as OpcaoInterna[]) : undefined

export function escolhasAtivas(e: EstadoDaCriacao, r: RegistrosDasEscolhas): EscolhaAtiva[] {
  const ativas: EscolhaAtiva[] = []
  const vistos = new Set<string>()

  const adicionar = (
    prefixo: string,
    dono: string,
    escolhas: Escolha[] | undefined,
    passo: PassoDaEscolha,
    extra: Partial<EscolhaAtiva> = {},
  ) => {
    for (const escolha of escolhas ?? []) {
      if (escolha.atLevel && escolha.atLevel > 1) continue
      const chave = `${prefixo}:${escolha.id}`
      if (vistos.has(chave)) continue
      vistos.add(chave)
      const ativa: EscolhaAtiva = {
        chave,
        prefixo,
        escolha,
        dono,
        passo: escolha.kind === 'spell' && !extra.doTalento ? 'magias' : passo,
        quantidade: quantidadeDe(escolha, r.classe),
        ...extra,
      }
      if (dePericiasProficientes(escolha)) ativa.passo = 'especie'
      ativas.push(ativa)
      // Talento escolhido (Estilo de Luta, Versátil): as escolhas dele vêm logo depois.
      if (escolha.kind === 'feat')
        for (const slug of e.escolhas[chave] ?? []) talento(slug, ativa.passo)
    }
  }

  const talento = (slug: string, passo: PassoDaEscolha, fixa?: string) => {
    const t = r.talentos.get(slug)
    if (!t) return
    const opcoes = opcoesDoRegistro(t.data)
    const prefixo = `feat:${t.slug}`
    for (const escolha of t.data.choices ?? []) {
      // A lista do Iniciado em Magia vem do antecedente ("cleric"): já escolhida.
      const fixo =
        fixa && escolha.kind === 'option' && opcoes?.some((o) => o.key === fixa)
          ? [fixa]
          : undefined
      adicionar(prefixo, t.name, [escolha], passo, { opcoes, fixo, doTalento: true })
    }
  }

  const { classe, antecedente, especie, subespecie } = r
  if (classe) {
    adicionar(`class:${classe.slug}`, classe.name, classe.data.choices, 'classe')
    // Opções internas escolhidas que dão truque extra (Ordem Divina: Taumaturgo).
    let truquesExtras = 0
    for (const f of r.caracteristicas) {
      const opcoes = opcoesDoRegistro(f.data) as OpcaoDeCaracteristica[] | undefined
      for (const escolha of f.data.choices ?? [])
        if (escolha.kind === 'option' && opcoes)
          for (const v of e.escolhas[`feature:${f.slug}:${escolha.id}`] ?? [])
            truquesExtras += opcoes.find((o) => o.key === v)?.extraCantrips ?? 0
    }
    for (const f of r.caracteristicas) {
      const antes = ativas.length
      adicionar(`feature:${f.slug}`, f.name, f.data.choices, 'classe', {
        opcoes: opcoesDoRegistro(f.data),
      })
      for (const a of ativas.slice(antes))
        if (a.escolha.kind === 'spell' && filtroDe(a.escolha)?.level === 0)
          a.quantidade += truquesExtras
    }
  }
  if (antecedente) {
    adicionar(
      `background:${antecedente.slug}`,
      antecedente.name,
      antecedente.data.choices,
      'antecedente',
    )
    const feat = antecedente.data.feat
    const opcao = Array.isArray(feat?.option) ? String(feat.option[0]) : undefined
    if (feat) talento(feat.slug, 'antecedente', opcao)
  }
  if (especie) {
    const prefixo = `species:${especie.slug}`
    for (const t of especie.data.traits)
      if (!t.atLevel || t.atLevel <= 1) adicionar(prefixo, especie.name, t.choices, 'especie')
    adicionar(prefixo, especie.name, especie.data.choices, 'especie')
    if (subespecie)
      for (const t of subespecie.data.traits)
        if (!t.atLevel || t.atLevel <= 1)
          adicionar(`subspecies:${subespecie.slug}`, subespecie.name, t.choices, 'especie')
  }
  return ativas
}

/** Os valores de uma escolha: os do jogador, ou o fixo. */
export const valoresDa = (e: EstadoDaCriacao, a: EscolhaAtiva) =>
  a.fixo ?? e.escolhas[a.chave] ?? []

/** A escolha está completa (a subespécie é conferida pelo passo da espécie). */
export const completa = (e: EstadoDaCriacao, a: EscolhaAtiva) =>
  a.escolha.kind === 'subspecies' || valoresDa(e, a).length === a.quantidade

/** A sugestão do livro (`recommended`) como lista. */
export const sugestaoDa = (a: EscolhaAtiva) =>
  a.escolha.recommended === undefined
    ? []
    : Array.isArray(a.escolha.recommended)
      ? a.escolha.recommended
      : [a.escolha.recommended]
