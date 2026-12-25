import type { ImagemNoForm } from '@/features/campanhas/imagens'
import type { Epoca } from '@/lib/api/campanhas'
import {
  CARACTERISTICAS,
  dadosIniciais,
  GRUPOS_DE_PERICIA,
  PERICIAS,
  type CampoDosAntecedentes,
  type Caracteristica,
  type DadosCoc,
  type GrupoDePericia,
  type Pericia,
} from '../dados'
import { ocupacaoPorId, type Ocupacao, type OpcaoDePericia } from '../ocupacoes'
import { baseDaPericia, definicaoDaPericia } from '../regras'
import {
  NOME_DA_PERICIA,
  nomeDaOutraPericia,
  SUGESTOES_DE_PERICIA,
  type SugestaoDePericia,
} from '../textos'

/**
 * O estado do assistente de criação do Call of Cthulhu (capítulo 3 do livro): só na memória, sem
 * rascunho no banco, como no D&D. As contas da criação (idade, pontos, valores) são funções puras
 * aqui; o `data` sai de `montarFicha`.
 */

/** Uma perícia concreta: a chave da ficha padrão ou `grupo:Especialização` (com nome). */
export type IdDePericia = string

/** O que o servidor rolou: os dados de cada característica, na ordem da ficha do livro. */
export const ORDEM_DA_ROLAGEM = [
  'str',
  'con',
  'dex',
  'app',
  'pow',
  'siz',
  'int',
  'edu',
  'luck',
] as const
export type ChaveRolada = (typeof ORDEM_DA_ROLAGEM)[number]

/** 3d6 × 5 (FOR, CON, DES, APA, POD e Sorte) ou (2d6 + 6) × 5 (TAM, INT e EDU). */
export const COM_2D6: readonly ChaveRolada[] = ['siz', 'int', 'edu']
export const FORMULA_DAS_CARACTERISTICAS = ORDEM_DA_ROLAGEM.map((c) =>
  COM_2D6.includes(c) ? '2d6' : '3d6',
).join('+')

export const valorRolado = (chave: ChaveRolada, soma: number) =>
  COM_2D6.includes(chave) ? (soma + 6) * 5 : soma * 5

export interface Rolados {
  valores: Record<ChaveRolada, number>
  dados: Record<ChaveRolada, number[]>
}

/**
 * Dois valores rolados podem trocar de lugar quando saíram dos mesmos dados: FOR, CON, DES, APA e
 * POD (3d6) entre si, e TAM, INT e EDU (2d6 + 6) entre si. A Sorte fica como saiu.
 */
export const podeTrocar = (a: ChaveRolada, b: ChaveRolada) =>
  a !== b && a !== 'luck' && b !== 'luck' && COM_2D6.includes(a) === COM_2D6.includes(b)

/** Os rolados com os valores (e os dados) de duas características trocados. */
export function comTroca(r: Rolados, a: ChaveRolada, b: ChaveRolada): Rolados {
  if (!podeTrocar(a, b)) return r
  return {
    valores: { ...r.valores, [a]: r.valores[b], [b]: r.valores[a] },
    dados: { ...r.dados, [a]: r.dados[b], [b]: r.dados[a] },
  }
}

/** As rolagens da idade: a segunda Sorte (15 a 19 anos) e as melhorias de EDU (d100 e d10). */
export interface RolagensDaIdade {
  faixa: string
  sorte: number | null
  melhorias: { d100: number; d10: number }[]
}

/** Uma faixa de idade da tabela do livro (p. 32). */
export interface FaixaDeIdade {
  id: string
  min: number
  max: number
  /** Pontos a tirar, à escolha do jogador, entre as características listadas. */
  reducao: { total: number; entre: Caracteristica[] }
  edu: number
  app: number
  melhorias: number
  /** Rola a Sorte duas vezes e fica com a maior. */
  sorteDupla: boolean
}

const FISICAS: Caracteristica[] = ['str', 'con', 'dex']
export const FAIXAS_DE_IDADE: FaixaDeIdade[] = [
  {
    id: '15',
    min: 15,
    max: 19,
    reducao: { total: 5, entre: ['str', 'siz'] },
    edu: -5,
    app: 0,
    melhorias: 0,
    sorteDupla: true,
  },
  {
    id: '20',
    min: 20,
    max: 39,
    reducao: { total: 0, entre: [] },
    edu: 0,
    app: 0,
    melhorias: 1,
    sorteDupla: false,
  },
  ...(
    [
      [40, 49, 5, 5, 2],
      [50, 59, 10, 10, 3],
      [60, 69, 20, 15, 4],
      [70, 79, 40, 20, 4],
      [80, 90, 80, 25, 4],
    ] as const
  ).map(([min, max, total, app, melhorias]) => ({
    id: String(min),
    min,
    max,
    reducao: { total, entre: FISICAS },
    edu: 0,
    app: -app,
    melhorias,
    sorteDupla: false,
  })),
]
export const IDADE_MINIMA = 15
export const IDADE_MAXIMA = 90

export const faixaDaIdade = (idade: number | null) =>
  idade === null ? null : (FAIXAS_DE_IDADE.find((f) => idade >= f.min && idade <= f.max) ?? null)

/** A fórmula das rolagens da faixa: a segunda Sorte (3d6) ou as melhorias de EDU (1d100 + 1d10 cada). */
export const formulaDaIdade = (f: FaixaDeIdade) =>
  f.sorteDupla ? '3d6' : Array.from({ length: f.melhorias }, () => '1d100+1d10').join('+') || null

/** Ocupação livre: só o mestre (NPC), com pontos em qualquer perícia. */
export const OCUPACAO_LIVRE = 'livre'

export const ANTECEDENTES_DA_CRIACAO = [
  'description',
  'ideology',
  'people',
  'locations',
  'possessions',
  'traits',
] as const satisfies readonly CampoDosAntecedentes[]

export interface PertenceNovo {
  id: string
  name: string
  notes: string
}

/** Um valor gerado (rolado ou pronto) para distribuir, com os dados que o geraram. */
export interface ValorGerado {
  valor: number
  dados: number[]
}

export interface EstadoDaCriacao {
  /** As características finais da geração (de qualquer forma); null até estarem completas. */
  rolados: Rolados | null
  /**
   * Rolar e distribuir (opção 3): os oito valores rolados uma vez, para o jogador escolher onde vai
   * cada um (`escolha`, pelo índice).
   */
  geradosParaDistribuir: ValorGerado[] | null
  /** Nas formas sem a rolagem padrão: a Sorte (3D6 × 5), rolada uma vez. */
  sorteGerada: ValorGerado | null
  /** Rolar e distribuir e valores prontos: o índice do valor escolhido para cada característica. */
  escolha: Partial<Record<Caracteristica, number>>
  /** Comprar pontos (opção 4): o valor de cada característica. */
  compra: Partial<Record<Caracteristica, number>>
  idade: number | null
  rolagensDaIdade: RolagensDaIdade | null
  /** Os pontos tirados de cada característica pela idade (à escolha do jogador). */
  reducoes: Partial<Record<Caracteristica, number>>
  ocupacao: string | null
  /** A ocupação criada pelo mestre, quando a escolhida é uma delas (a cópia de quando escolheu). */
  ocupacaoDaCampanha: Ocupacao | null
  /** As perícias criadas pelo mestre: o assistente põe as da campanha de agora. */
  periciasDaCampanha: SugestaoDePericia[]
  /** O nome da ocupação livre (mestre). */
  nomeDaOcupacao: string
  /** A perícia escolhida em cada vaga da ocupação (null: falta escolher). */
  vagas: (IdDePericia | null)[]
  pontosDaOcupacao: Record<IdDePericia, number>
  pontosDeInteresse: Record<IdDePericia, number>
  /** Perícias de especialização que o jogador acrescentou no interesse pessoal. */
  extras: IdDePericia[]
  antecedentes: Record<(typeof ANTECEDENTES_DA_CRIACAO)[number], string>
  conexaoChave: CampoDosAntecedentes | null
  pertences: PertenceNovo[]
  nome: string
  retrato: ImagemNoForm
  genero: string
  residencia: string
  nascimento: string
}

export const estadoInicial = (): EstadoDaCriacao => ({
  rolados: null,
  geradosParaDistribuir: null,
  sorteGerada: null,
  escolha: {},
  compra: {},
  idade: null,
  rolagensDaIdade: null,
  reducoes: {},
  ocupacao: null,
  ocupacaoDaCampanha: null,
  periciasDaCampanha: [],
  nomeDaOcupacao: '',
  vagas: [],
  pontosDaOcupacao: {},
  pontosDeInteresse: {},
  extras: [],
  antecedentes: {
    description: '',
    ideology: '',
    people: '',
    locations: '',
    possessions: '',
    traits: '',
  },
  conexaoChave: null,
  pertences: [],
  nome: '',
  retrato: { tipo: 'removida' },
  genero: '',
  residencia: '',
  nascimento: '',
})

/** Já tem algo escolhido (fechar pede confirmação). */
export const emAndamento = (e: EstadoDaCriacao) =>
  !!(
    e.rolados ||
    e.geradosParaDistribuir ||
    e.sorteGerada ||
    Object.keys(e.compra).length ||
    Object.keys(e.escolha).length ||
    e.idade !== null ||
    e.ocupacao ||
    e.nome.trim()
  )

// ---- Outras formas de gerar as características (p. 47–48) ----

/** Os valores prontos do tiro rápido (opção 5). */
export const VALORES_PRONTOS = [40, 50, 50, 50, 60, 60, 70, 80]
/** Comprar pontos (opção 4): o total e a faixa de cada característica. */
export const PONTOS_PARA_COMPRAR = 460
export const COMPRA_MINIMA = 15
export const COMPRA_MAXIMA = 90

/** Os valores a distribuir na forma (rolados ou prontos), ou null antes de rolar. */
export function valoresParaDistribuir(e: EstadoDaCriacao, forma: 'arrange' | 'quick') {
  return forma === 'quick'
    ? VALORES_PRONTOS.map((valor) => ({ valor, dados: [] as number[] }))
    : e.geradosParaDistribuir
}

/**
 * As características da forma escolhida, quando completas (com a Sorte): vira o `rolados` de
 * sempre, e o resto do assistente (idade, perícias) segue igual.
 */
export function roladosDaForma(
  e: EstadoDaCriacao,
  forma: 'arrange' | 'quick' | 'pointBuy',
): Rolados | null {
  if (!e.sorteGerada) return null
  const valores = {} as Rolados['valores']
  const dados = {} as Rolados['dados']
  if (forma === 'pointBuy') {
    let soma = 0
    for (const c of CARACTERISTICAS) {
      const v = e.compra[c]
      if (v == null || v < COMPRA_MINIMA || v > COMPRA_MAXIMA) return null
      valores[c] = v
      dados[c] = []
      soma += v
    }
    if (soma !== PONTOS_PARA_COMPRAR) return null
  } else {
    const pool = valoresParaDistribuir(e, forma)
    if (!pool) return null
    const usados = new Set<number>()
    for (const c of CARACTERISTICAS) {
      const i = e.escolha[c]
      if (i == null || !pool[i] || usados.has(i)) return null
      usados.add(i)
      valores[c] = pool[i].valor
      dados[c] = pool[i].dados
    }
  }
  valores.luck = e.sorteGerada.valor
  dados.luck = e.sorteGerada.dados
  return { valores, dados }
}

// ---- Características e idade ----

export const somaDasReducoes = (e: EstadoDaCriacao) =>
  Object.values(e.reducoes).reduce((t, v) => t + (v ?? 0), 0)

/** Quanto a idade manda tirar (limitado ao que as características têm). */
export function reducaoDevida(e: EstadoDaCriacao, f: FaixaDeIdade) {
  if (!e.rolados) return f.reducao.total
  const disponivel = f.reducao.entre.reduce((t, c) => t + e.rolados!.valores[c], 0)
  return Math.min(f.reducao.total, disponivel)
}

/** A EDU depois da idade: menos 5 (15 a 19) e as melhorias, uma a uma, até 99. */
export function eduComMelhorias(eduRolada: number, f: FaixaDeIdade, r: RolagensDaIdade | null) {
  let edu = Math.max(0, eduRolada + f.edu)
  const passos: { d100: number; d10: number; antes: number; melhorou: boolean }[] = []
  for (const m of r?.melhorias ?? []) {
    const melhorou = m.d100 > edu
    passos.push({ ...m, antes: edu, melhorou })
    if (melhorou) edu = Math.min(99, edu + m.d10)
  }
  return { edu, passos }
}

/** As características finais (rolagem e idade) e a Sorte. Null antes de rolar. */
export function caracteristicasFinais(
  e: EstadoDaCriacao,
): { valores: Record<Caracteristica, number>; sorte: number } | null {
  if (!e.rolados) return null
  const r = e.rolados.valores
  const f = faixaDaIdade(e.idade)
  const aplicada = f && e.rolagensDaIdade?.faixa === f.id ? e.rolagensDaIdade : null
  const valores = Object.fromEntries(
    CARACTERISTICAS.map((c) => [c, Math.max(0, r[c] - (f ? (e.reducoes[c] ?? 0) : 0))]),
  ) as Record<Caracteristica, number>
  let sorte = r.luck
  if (f) {
    valores.app = Math.max(0, valores.app + f.app)
    valores.edu = eduComMelhorias(r.edu, f, aplicada).edu
    if (f.sorteDupla && aplicada?.sorte != null) sorte = Math.max(sorte, aplicada.sorte)
  }
  return { valores, sorte }
}

// ---- Perícias ----

const BASE_DO_GRUPO: Record<GrupoDePericia, number> = {
  artCraft: 5,
  science: 1,
  fighting: 1,
  firearms: 1,
  pilot: 1,
  language: 1,
  survival: 10,
  lore: 1,
  uncommon: 1,
  custom: 1,
}

/** Os grupos que aceitam especialização na vaga "qualquer perícia". */
export const GRUPOS_COM_ESPECIALIZACAO = GRUPOS_DE_PERICIA.filter((g) => g !== 'custom')

const ePadrao = (id: string): id is Pericia => !id.includes(':')

/** Grupo e especialização de um id `grupo:Nome`. */
export function partesDoId(id: IdDePericia): { grupo: GrupoDePericia; nome: string } {
  const i = id.indexOf(':')
  return { grupo: id.slice(0, i) as GrupoDePericia, nome: id.slice(i + 1) }
}

export const nomeDaPericia = (id: IdDePericia) => {
  if (ePadrao(id)) return NOME_DA_PERICIA[id]
  const { grupo, nome } = partesDoId(id)
  return nomeDaOutraPericia(grupo, nome)
}

/** O nome de uma opção da ocupação ("Arte e Ofício (qualquer)" para a especialização livre). */
export function nomeDaOpcao(o: OpcaoDePericia) {
  if (ePadrao(o)) return NOME_DA_PERICIA[o]
  const { grupo, nome } = partesDoId(o)
  return nome ? nomeDaOutraPericia(grupo, nome) : nomeDaOutraPericia(grupo, 'qualquer')
}

/** A base de uma perícia com as características finais. */
export function baseDoId(
  id: IdDePericia,
  caracteristicas: Record<Caracteristica, number>,
  daCampanha: SugestaoDePericia[],
) {
  if (ePadrao(id)) {
    const d = { ...dadosIniciais(), characteristics: caracteristicas }
    return baseDaPericia(d, definicaoDaPericia(id).base)
  }
  const { grupo, nome } = partesDoId(id)
  const sugestao = [...daCampanha, ...SUGESTOES_DE_PERICIA].find(
    (s) => s.grupo === grupo && s.nome.toLowerCase() === nome.toLowerCase(),
  )
  return sugestao?.base ?? BASE_DO_GRUPO[grupo]
}

/** As perícias da ficha padrão que existem na época (sem Mythos, que não recebe pontos). */
export const periciasDaEpoca = (epoca: Epoca): Pericia[] =>
  PERICIAS.filter(
    (p) => p.key !== 'cthulhuMythos' && (p.epoca === 'any' || epoca === 'modern'),
  ).map((p) => p.key)

/** A opção serve para o id escolhido (a especialização livre aceita qualquer nome do grupo). */
export function opcaoAceita(o: OpcaoDePericia, id: IdDePericia) {
  if (o === id) return true
  if (ePadrao(o) || ePadrao(id)) return false
  const a = partesDoId(o)
  const b = partesDoId(id)
  return a.grupo === b.grupo && (a.nome === '' || a.nome.toLowerCase() === b.nome.toLowerCase())
}

/** Ids normalizados (sem espaços sobrando na especialização). */
export function normalizarId(id: IdDePericia): IdDePericia {
  if (ePadrao(id)) return id
  const { grupo, nome } = partesDoId(id)
  return `${grupo}:${nome.trim()}`
}

export const idCompleto = (id: IdDePericia | null): id is IdDePericia =>
  !!id && (ePadrao(id) || partesDoId(id).nome.trim() !== '')

/** As perícias da ocupação: as das vagas preenchidas e o Nível de Crédito. */
export function periciasDaOcupacao(e: EstadoDaCriacao): IdDePericia[] {
  const das = e.vagas.filter(idCompleto).map(normalizarId)
  return [...new Set(das)].filter((id) => id !== 'creditRating').concat('creditRating')
}

/** Pontos de perícia da ocupação pela fórmula (com a maior das opções, quando há escolha). */
export function pontosDaOcupacao(
  o: Ocupacao | null,
  c: Record<Caracteristica, number>,
): { total: number; usa: Caracteristica | null } {
  if (!o) return { total: c.edu * 4, usa: null }
  let total = Object.entries(o.pontos.fixas).reduce(
    (t, [k, m]) => t + c[k as Caracteristica] * (m ?? 0),
    0,
  )
  let usa: Caracteristica | null = null
  for (const k of o.pontos.umaEntre ?? []) if (usa === null || c[k] > c[usa]) usa = k
  if (usa) total += c[usa] * 2
  return { total, usa }
}

export const somaDosPontos = (p: Record<string, number>) =>
  Object.values(p).reduce((t, v) => t + (v || 0), 0)

/** Valor final de uma perícia: base + pontos da ocupação + interesse. */
export const valorFinal = (
  e: EstadoDaCriacao,
  id: IdDePericia,
  c: Record<Caracteristica, number>,
) =>
  baseDoId(id, c, e.periciasDaCampanha) +
  (e.pontosDaOcupacao[id] ?? 0) +
  (e.pontosDeInteresse[id] ?? 0)

/** Teto de uma perícia na criação. */
export const MAXIMO_DA_PERICIA = 99
/** O teto com a regra opcional do limite (p. 48). */
export const MAXIMO_COM_LIMITE = 75

/** O teto de uma perícia: com o limite, 75, menos no Nível de Crédito (que segue a faixa da ocupação). */
export const tetoDaPericia = (id: IdDePericia, maximo: number) =>
  id === 'creditRating' ? MAXIMO_DA_PERICIA : maximo

export const ocupacaoDoEstado = (e: EstadoDaCriacao) =>
  e.ocupacaoDaCampanha ?? ocupacaoPorId(e.ocupacao)

/** Todas as perícias com pontos ou da ocupação (para o resumo e a ficha). */
export function periciasComPontos(e: EstadoDaCriacao): IdDePericia[] {
  const ids = new Set<IdDePericia>()
  for (const id of periciasDaOcupacao(e)) ids.add(id)
  for (const [id, v] of [
    ...Object.entries(e.pontosDaOcupacao),
    ...Object.entries(e.pontosDeInteresse),
  ])
    if (v > 0) ids.add(id)
  for (const id of e.extras) ids.add(id)
  return [...ids]
}

/** Limpa os pontos de perícias que saíram da ocupação (troca de vaga ou de ocupação). */
export function semPontosOrfaos(e: EstadoDaCriacao): Record<IdDePericia, number> {
  if (e.ocupacao === OCUPACAO_LIVRE) return e.pontosDaOcupacao
  const validas = new Set(periciasDaOcupacao(e))
  return Object.fromEntries(Object.entries(e.pontosDaOcupacao).filter(([id]) => validas.has(id)))
}

// ---- Montagem do `data` ----

export interface ContextoDaMontagem {
  epoca: Epoca
  financas: { cash: string; assets: string; spendingLevel: string }
}

/** O `data` da ficha a partir das escolhas (versão 1 de `dados.ts`). */
export function montarFicha(e: EstadoDaCriacao, ctx: ContextoDaMontagem): DadosCoc {
  const d = dadosIniciais()
  const finais = caracteristicasFinais(e)
  const c = finais?.valores ?? d.characteristics
  const o = ocupacaoDoEstado(e)
  const skills: DadosCoc['skills'] = {}
  const otherSkills: DadosCoc['otherSkills'] = []
  for (const id of periciasComPontos(e)) {
    const pontos = (e.pontosDaOcupacao[id] ?? 0) + (e.pontosDeInteresse[id] ?? 0)
    const base = baseDoId(id, c, e.periciasDaCampanha)
    if (ePadrao(id)) {
      if (pontos > 0) skills[id] = { value: base + pontos, improve: false }
      continue
    }
    const { grupo, nome } = partesDoId(id)
    otherSkills.push({
      id: `pericia-${otherSkills.length}`,
      group: grupo,
      name: nome,
      base,
      value: pontos > 0 ? base + pontos : null,
      improve: false,
    })
  }
  return {
    ...d,
    identity: {
      occupation: o?.nome ?? e.nomeDaOcupacao.trim(),
      age: e.idade,
      gender: e.genero.trim(),
      residence: e.residencia.trim(),
      birthplace: e.nascimento.trim(),
    },
    characteristics: c,
    sanity: { current: null, starting: c.pow, dayStart: null, lossToday: 0, episodes: '' },
    luck: { current: Math.min(99, finais?.sorte ?? d.luck.current) },
    skills,
    otherSkills,
    finances: ctx.financas,
    possessions: e.pertences
      .filter((p) => p.name.trim())
      .map((p) => ({ id: p.id, name: p.name.trim(), notes: p.notes.trim() })),
    backstory: {
      ...d.backstory,
      ...Object.fromEntries(ANTECEDENTES_DA_CRIACAO.map((k) => [k, e.antecedentes[k].trim()])),
      keyConnection: e.conexaoChave,
    },
  }
}
