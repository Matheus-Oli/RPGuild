import { novoId } from '../../componentes/edicao'
import type { Remendo } from '../../remendo'
import {
  type AreaDoProject,
  type DadosFu,
  type PotenciaDoProject,
  type UsoDoProject,
} from './dados'
import { slTotal } from './motor'
import { custoEmZenit } from './natural/comercio'

/**
 * Projects do livro básico (p. 134–139): o custo vem da potência, da área e do uso; o defeito corta
 * 25%; o progresso pedido é um centésimo do custo. Funções puras sobre o `data`.
 */

export type ProjectDaFicha = DadosFu['projects'][number]

export const MAXIMO_DE_PROJECTS = 30

/** Potência: custo base em zenit e o que a invenção faz (p. 135). */
export const POTENCIAS: {
  id: PotenciaDoProject
  nome: string
  custo: number
  exemplos: string
}[] = [
  {
    id: 'minor',
    nome: 'Menor',
    custo: 100,
    exemplos: 'Iluminar, transportar pessoas ou carga por terra ou água, uma pequena proteção.',
  },
  {
    id: 'medium',
    nome: 'Média',
    custo: 200,
    exemplos:
      'Viajar submersa, suprimir um efeito mágico, emitir sons ou fala, fazer uma operação específica no lugar do inventor, energia a curto prazo.',
  },
  {
    id: 'major',
    nome: 'Maior',
    custo: 400,
    exemplos:
      'Voar, alterar a natureza de uma área por pouco tempo, cancelar efeitos de um feitiço, inteligência rudimentar, lutar junto ao inventor, energia a longo prazo, capturar ou imobilizar o alvo.',
  },
  {
    id: 'extreme',
    nome: 'Extrema',
    custo: 800,
    exemplos:
      'Alterar a natureza de uma área por um longo período, suprimir o poder de um demônio, evitar uma catástrofe, inteligência e personalidade completas.',
  },
]

/** Área: multiplicador e o que a invenção afeta (p. 135). */
export const AREAS: { id: AreaDoProject; nome: string; vezes: number; exemplos: string }[] = [
  {
    id: 'individual',
    nome: 'Individual',
    vezes: 1,
    exemplos: 'Uma criatura de tamanho humano, uma porta, uma árvore, uma arma.',
  },
  {
    id: 'small',
    nome: 'Pequena',
    vezes: 2,
    exemplos:
      'Um grupo de criaturas de tamanho humano, uma criatura grande, uma pequena clareira, um vagão de trem, uma cabana.',
  },
  {
    id: 'large',
    nome: 'Grande',
    vezes: 3,
    exemplos:
      'Uma multidão, uma pequena floresta, uma aeronave ou galeão, um salão de castelo, uma casa, uma criatura gigante.',
  },
  {
    id: 'huge',
    nome: 'Enorme',
    vezes: 4,
    exemplos: 'Uma fortaleza, um lago, um cume de montanha, uma aldeia, um quarteirão.',
  },
]

/** Uso: multiplicador e como a invenção se comporta depois de ativada (p. 135). */
export const USOS: { id: UsoDoProject; nome: string; vezes: number; exemplos: string }[] = [
  {
    id: 'consumable',
    nome: 'Consumível',
    vezes: 1,
    exemplos: 'Não pode ser usada outra vez, a menos que o criador faça uma cópia dela.',
  },
  {
    id: 'permanent',
    nome: 'Permanente',
    vezes: 5,
    exemplos: 'Fica disponível para vários usos e em várias situações diferentes.',
  },
]

/** Dano, cura e proteção que o mestre usa de guia por potência (p. 136), com as quantidades por nível. */
export const POTENCIA_DE_EFEITO = [
  { potencia: 'Menor', dano: 'Indisponível', cura: 'Indisponível', protecao: 'Indisponível' },
  { potencia: 'Média', dano: 'Fraco', cura: 'Forte', protecao: 'Uma Resistência (só consumíveis)' },
  { potencia: 'Maior', dano: 'Forte', cura: 'Intenso', protecao: 'Uma Resistência' },
  {
    potencia: 'Extrema',
    dano: 'Intenso',
    cura: 'Intenso + 20',
    protecao: 'Uma Imunidade ou duas Resistências (ou duas Imunidades ou três Resistências)',
  },
] as const

export const QUANTIDADES_POR_NIVEL = [
  { nivel: '5+', fraco: 10, forte: 30, intenso: 40 },
  { nivel: '20+', fraco: 20, forte: 40, intenso: 60 },
  { nivel: '40+', fraco: 30, forte: 50, intenso: 80 },
] as const

/** A fração do custo que o defeito corta (p. 134). */
export const CORTE_DO_DEFEITO = 0.25

/** Cada ajudante contratado custa metade do custo total e gera +1 progresso por dia (p. 137). */
export const FRACAO_DO_AJUDANTE = 0.5

/** A potência pede um ingrediente ou material especial a partir da média (p. 134). */
export const pedeIngrediente = (p: PotenciaDoProject) => p !== 'minor'

/** Custo da tabela: base da potência × área × uso (antes do defeito). */
export const custoDaTabela = (p: ProjectDaFicha) => {
  const pot = POTENCIAS.find((x) => x.id === p.potency)?.custo ?? 0
  const area = AREAS.find((x) => x.id === p.area)?.vezes ?? 1
  const uso = USOS.find((x) => x.id === p.use)?.vezes ?? 1
  return pot * area * uso
}

/** Custo em materiais do Project: o digitado (modo manual) ou o da tabela, com o defeito (−25%). */
export const custoTotal = (p: ProjectDaFicha) => {
  const base = p.manual ? p.cost : custoDaTabela(p)
  return p.flaw ? Math.ceil(base * (1 - CORTE_DO_DEFEITO)) : base
}

/** O Visionary da própria ficha: até SL × 100 zenit do custo saem de graça (Tinkerer, p. 207). */
export const nivelDoVisionary = (d: DadosFu) => slTotal(d, 'visionary')

/** Quanto do custo o Visionary da ficha paga. */
export const abatimentoDoVisionary = (d: DadosFu, p: ProjectDaFicha) =>
  Math.min(custoTotal(p), nivelDoVisionary(d) * 100)

/** O que falta pagar em zenit ou materiais (com o Visionary da ficha já descontado). */
export const custoAPagar = (d: DadosFu, p: ProjectDaFicha) =>
  custoTotal(p) - abatimentoDoVisionary(d, p)

/** Progresso pedido: um centésimo do custo em zenit, para cima, no mínimo 1 (p. 134). */
export const progressoPedido = (p: ProjectDaFicha) => Math.max(1, Math.ceil(custoTotal(p) / 100))

export const projectPronto = (p: ProjectDaFicha) => p.progress >= progressoPedido(p)

/** Pagamento de todos os ajudantes de um Project (metade do custo total cada um). */
export const pagamentoDosAjudantes = (p: ProjectDaFicha) =>
  Math.ceil(custoTotal(p) * FRACAO_DO_AJUDANTE) * p.helpers

export interface DiaDeTrabalho {
  /** PJs que trabalharam no Project (inclui o dono da ficha, se trabalhou). */
  pjs: number
  /** Desses, quantos têm pelo menos um nível de Tinkerer (cada um dá +1). */
  inventores: number
  /** Soma dos SL de Visionary de quem trabalhou. */
  visionary: number
  /** Ajudantes contratados que trabalharam (cada um dá +1). */
  ajudantes: number
}

/** O progresso de um dia: +1 por PJ, +1 por PJ com Tinkerer, Visionary e +1 por ajudante (p. 134 e 137). */
export const progressoDoDia = (d: DiaDeTrabalho) =>
  Math.max(0, d.pjs) +
  Math.max(0, d.inventores) +
  Math.max(0, d.visionary) +
  Math.max(0, d.ajudantes)

/** O dia de trabalho padrão desta ficha: ela trabalha, com o próprio Visionary e os ajudantes do Project. */
export const diaPadrao = (
  d: DiaDeTrabalho | null,
  dados: DadosFu,
  p: ProjectDaFicha,
): DiaDeTrabalho =>
  d ?? {
    pjs: 1,
    inventores: dados.classes.some((c) => c.catalog === 'tinkerer') ? 1 : 0,
    visionary: nivelDoVisionary(dados),
    ajudantes: p.helpers,
  }

export const projectVazio = (): ProjectDaFicha => ({
  id: novoId(),
  name: '',
  manual: false,
  cost: 0,
  potency: 'minor',
  area: 'individual',
  use: 'consumable',
  ingredient: '',
  gotIngredient: false,
  flaw: false,
  flawText: '',
  helpers: 0,
  paid: false,
  progress: 0,
  notes: '',
})

/** Soma o progresso de um dia ao Project (não passa do pedido; o que sobra faz o Project ficar pronto em 1 ou 2 horas). */
export const trabalharNoProject = (
  d: DadosFu,
  id: string,
  dia: DiaDeTrabalho,
): Remendo<DadosFu> => ({
  projects: d.projects.map((p) =>
    p.id === id
      ? { ...p, progress: Math.min(progressoPedido(p), p.progress + progressoDoDia(dia)) }
      : p,
  ),
})

/** Por que não dá para pagar com zenit (null = dá). */
export function motivoParaNaoPagar(d: DadosFu, p: ProjectDaFicha): string | null {
  if (p.paid) return 'O custo já está pago.'
  const custo = custoEmZenit(d, custoAPagar(d, p))
  if (custo > d.inventory.zenit) return `Faltam ${custo - d.inventory.zenit} zênites.`
  return null
}

/** Paga o custo com o zenit da ficha (descontado o Visionary) e marca o Project como pago. */
export function pagarProject(d: DadosFu, id: string): Remendo<DadosFu> | string {
  const p = d.projects.find((x) => x.id === id)
  if (!p) return 'Projeto não encontrado.'
  const motivo = motivoParaNaoPagar(d, p)
  if (motivo) return motivo
  return {
    inventory: { ...d.inventory, zenit: d.inventory.zenit - custoEmZenit(d, custoAPagar(d, p)) },
    projects: d.projects.map((x) => (x.id === id ? { ...x, paid: true } : x)),
  }
}
