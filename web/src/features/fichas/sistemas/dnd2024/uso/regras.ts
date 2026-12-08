import type { Ativacao, Recarga } from '@/lib/api/conteudo'
import type { Remendo } from '../../../remendo'
import {
  DADOS_DE_VIDA,
  LADOS,
  NIVEIS_DE_MAGIA,
  PV_FIXO,
  type Condicao,
  type DadoDeVida,
  type DadosDnd2024,
} from '../dados'
import type { AtivacaoDaFicha, Numeros, RecursoDaFicha } from '../motor'

/**
 * As contas dos descansos (12.3), dos recursos (4.4) e das ativações (12.12): funções puras que
 * recebem o `data` e os números do motor e devolvem o remendo a gravar. A ficha só guarda o que
 * foi usado e o que está ligado; o máximo de cada recurso vem sempre do motor.
 */

/** Condições que incluem Incapacitado (12.6): encerram a concentração e as ativações com `incapacitated`. */
export const INCAPACITAM: readonly Condicao[] = [
  'incapacitated',
  'paralyzed',
  'petrified',
  'stunned',
  'unconscious',
]

export const estaIncapacitado = (d: DadosDnd2024) =>
  d.conditions.some((c) => INCAPACITAM.includes(c))

const NOME_DA_RECARGA: Record<Recarga, string> = {
  shortRest: 'descanso curto',
  longRest: 'descanso longo',
  dawn: 'amanhecer',
  turn: 'a cada turno',
  none: 'sem recarga',
}

// ---- Recursos ----

/** Usos gastos, limitados ao máximo (perdeu nível: o gravado pode passar dele). */
export const usadosDe = (d: DadosDnd2024, r: RecursoDaFicha) =>
  Math.min(r.maximo, d.resources[r.id]?.used ?? 0)

export const restantesDe = (d: DadosDnd2024, r: RecursoDaFicha) => r.maximo - usadosDe(d, r)

/** "descanso longo; recupera 1 no descanso curto" (item com cargas: "amanhecer: recupera 1d3"). */
export function textoDaRecarga(r: RecursoDaFicha) {
  const base = NOME_DA_RECARGA[r.recarga]
  if (r.carga) return r.carga.recupera ? `${base}: recupera ${r.carga.recupera}` : base
  return r.parcial
    ? `${base}; recupera ${r.parcial.quantidade} no ${NOME_DA_RECARGA[r.parcial.em]}`
    : base
}

/** A recarga que o descanso longo trata como "tudo de volta" (`dawn` conta como descanso longo). */
const voltaNoLongo = (r: RecursoDaFicha) =>
  r.recarga === 'shortRest' || r.recarga === 'longRest' || r.recarga === 'dawn'

/**
 * Item com cargas recarregado no amanhecer: volta tudo se o item não diz quanto (ou diz "all");
 * se `regain` é fórmula ("1d6+1"), o jogador ajusta à mão.
 */
const cargaFormula = (r: RecursoDaFicha) =>
  !!r.carga?.recupera && r.carga.recupera.toLowerCase() !== 'all'

// ---- Descansos ----

export interface ResumoDoDescanso {
  remendo: Remendo<DadosDnd2024>
  /** Linhas para o painel ("Fúria: +1 uso", "Espaços de Pacto: todos"). */
  linhas: string[]
  /** O que o descanso não faz sozinho (carga com fórmula). */
  manuais: string[]
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

function recursosRecuperados(d: DadosDnd2024, n: Numeros, tipo: 'curto' | 'longo') {
  const mudancas: { id: string; nome: string; de: number; para: number }[] = []
  const manuais: string[] = []
  for (const r of n.recursos) {
    const usados = usadosDe(d, r)
    if (usados === 0) continue
    let novo = usados
    if (tipo === 'curto') {
      if (r.recarga === 'shortRest') novo = 0
      else if (r.parcial?.em === 'shortRest') novo = Math.max(0, usados - r.parcial.quantidade)
    } else if (r.carga) {
      if (r.recarga === 'dawn') {
        if (cargaFormula(r)) manuais.push(`${r.nome}: recupera ${r.carga.recupera} (ajuste à mão)`)
        else novo = 0
      }
    } else if (voltaNoLongo(r)) novo = 0
    if (novo !== usados) mudancas.push({ id: r.id, nome: r.nome, de: usados, para: novo })
  }
  return { mudancas, manuais }
}

const remendoDosRecursos = (m: { id: string; para: number }[]): Remendo<DadosDnd2024> => ({
  resources: Object.fromEntries(m.map((x) => [x.id, { used: x.para }])),
})

/** Os espaços de Pacto gastos (voltam nos dois descansos). */
const pactoGasto = (d: DadosDnd2024, n: Numeros) =>
  n.espacos.pacto ? Math.min(d.spellcasting.pactSlotsUsed, n.espacos.pacto.quantidade) : 0

const espacosGastos = (d: DadosDnd2024, n: Numeros) =>
  NIVEIS_DE_MAGIA.map((nivel, i) => ({
    nivel,
    gastos: Math.min(d.spellcasting.slotsUsed[nivel], n.espacos.magia[i] ?? 0),
  })).filter((x) => x.gastos > 0)

/** Os dados de vida ainda não gastos de cada tipo: `{ dado, restantes }` (só os que a ficha tem). */
export function dadosDisponiveis(d: DadosDnd2024) {
  return DADOS_DE_VIDA.map((dado) => {
    const total = d.identity.classes
      .filter((c) => c.hitDie === dado)
      .reduce((t, c) => t + c.level, 0)
    return { dado, total, restantes: Math.max(0, total - d.hitDice.used[dado]) }
  }).filter((x) => x.total > 0)
}

/** A cura de um dado de vida: valor + mod. de CON, mínimo 1. */
export const curaDoDado = (valor: number, modCon: number) => Math.max(1, valor + modCon)

/** A média fixa do dado (d12 → 7, d10 → 6, d8 → 5, d6 → 4). */
export const mediaDoDado = (dado: DadoDeVida) => PV_FIXO[dado]

export const ladosDoDado = (dado: DadoDeVida) => LADOS[dado]

export interface DadoGasto {
  dado: DadoDeVida
  valor: number
  modo: 'rolado' | 'media'
}

/** Descanso curto: os dados gastos curam, voltam os recursos de descanso curto e o Pacto. */
export function descansoCurto(d: DadosDnd2024, n: Numeros, gastos: DadoGasto[]): ResumoDoDescanso {
  const cura = gastos.reduce((t, g) => t + curaDoDado(g.valor, n.atributos.con.mod), 0)
  const atual = Math.min(n.pvMaximo.valor, d.hp.current + cura)
  const { mudancas, manuais } = recursosRecuperados(d, n, 'curto')
  const pacto = pactoGasto(d, n)
  const usados = { ...d.hitDice.used }
  for (const g of gastos) usados[g.dado] += 1
  const linhas = [
    ...(gastos.length
      ? [
          `PV: ${d.hp.current} → ${atual} (${gastos.length} ${gastos.length === 1 ? 'dado' : 'dados'} de vida)`,
        ]
      : []),
    ...mudancas.map((m) => `${m.nome}: +${m.de - m.para} ${m.de - m.para === 1 ? 'uso' : 'usos'}`),
    ...(pacto ? [`Espaços de Pacto: ${plural(pacto, 'espaço volta', 'espaços voltam')}`] : []),
  ]
  return {
    remendo: {
      hp: { current: atual },
      hitDice: { used: usados },
      ...(mudancas.length ? remendoDosRecursos(mudancas) : {}),
      ...(pacto ? { spellcasting: { pactSlotsUsed: 0 } } : {}),
      ...(d.hp.current === 0 && atual > 0 ? { deathSaves: { successes: 0, failures: 0 } } : {}),
    },
    linhas,
    manuais,
  }
}

/** Descanso longo: PV cheios, todos os dados de vida, espaços, recursos, −1 de exaustão e tudo desligado. */
export function descansoLongo(d: DadosDnd2024, n: Numeros): ResumoDoDescanso {
  const max = n.pvMaximo.valor
  const { mudancas, manuais } = recursosRecuperados(d, n, 'longo')
  const dados = DADOS_DE_VIDA.map((x) => ({ dado: x, gastos: d.hitDice.used[x] })).filter(
    (x) => x.gastos > 0,
  )
  const espacos = espacosGastos(d, n)
  const pacto = pactoGasto(d, n)
  const ligadas = d.activations.filter((a) => a.active).length
  const linhas = [
    ...(d.hp.current < max || d.hp.temp > 0
      ? [`PV: ${d.hp.current} → ${max}${d.hp.temp > 0 ? ' (os PV temporários zeram)' : ''}`]
      : []),
    ...(dados.length
      ? [`Dados de vida: todos de volta (${dados.map((x) => `${x.gastos}${x.dado}`).join(', ')})`]
      : []),
    ...(d.exhaustion > 0 ? [`Exaustão: ${d.exhaustion} → ${d.exhaustion - 1}`] : []),
    ...(espacos.length
      ? [`Espaços de magia: ${espacos.map((x) => `${x.gastos} de nível ${x.nivel}`).join(', ')}`]
      : []),
    ...(pacto ? [`Espaços de Pacto: ${pacto}`] : []),
    ...mudancas.map((m) => `${m.nome}: ${m.de === 1 ? 'volta' : `+${m.de} usos`}`),
    ...(ligadas ? [`Ativações desligadas: ${ligadas}`] : []),
    ...(d.concentration ? ['Concentração encerrada'] : []),
  ]
  return {
    remendo: {
      hp: { current: max, temp: 0 },
      hitDice: {
        used: Object.fromEntries(DADOS_DE_VIDA.map((x) => [x, 0])) as Record<DadoDeVida, number>,
      },
      exhaustion: Math.max(0, d.exhaustion - 1),
      spellcasting: {
        slotsUsed: Object.fromEntries(NIVEIS_DE_MAGIA.map((x) => [x, 0])) as Record<
          (typeof NIVEIS_DE_MAGIA)[number],
          number
        >,
        pactSlotsUsed: 0,
      },
      ...(mudancas.length ? remendoDosRecursos(mudancas) : {}),
      activations: [],
      concentration: null,
      ...(d.hp.current === 0 ? { deathSaves: { successes: 0, failures: 0 } } : {}),
    },
    linhas,
    manuais,
  }
}

// ---- Ativações ----

/** O que ligar uma ativação gasta (12.12: os custos em ordem, o primeiro que dá para pagar). */
export type PlanoDeCusto =
  | { tipo: 'livre' }
  | { tipo: 'recurso'; id: string; nome: string; quantidade: number }
  | {
      tipo: 'espaco'
      /** Os níveis com espaço disponível (o jogador escolhe). */
      niveis: number[]
      /** Espaço de Pacto disponível (o nível dele). */
      pacto?: number
      /** Nível mínimo (a magia, ou o `spellSlot` do custo). */
      minimo: number
    }
  | { tipo: 'impossivel'; motivo: string }

/** Os níveis de espaço de magia com algum disponível, a partir de um mínimo. */
export function niveisComEspaco(d: DadosDnd2024, n: Numeros, minimo = 1) {
  return NIVEIS_DE_MAGIA.flatMap((nivel, i) => {
    const max = n.espacos.magia[i] ?? 0
    return Number(nivel) >= minimo && max - d.spellcasting.slotsUsed[nivel] > 0
      ? [Number(nivel)]
      : []
  })
}

/** O espaço de Pacto disponível (o nível dele), se houver. */
export const pactoDisponivel = (d: DadosDnd2024, n: Numeros, minimo = 1) =>
  n.espacos.pacto &&
  n.espacos.pacto.nivel >= minimo &&
  n.espacos.pacto.quantidade - d.spellcasting.pactSlotsUsed > 0
    ? n.espacos.pacto.nivel
    : undefined

export function planoDeCusto(a: Ativacao, d: DadosDnd2024, n: Numeros): PlanoDeCusto {
  if (!a.cost?.length) return { tipo: 'livre' }
  const motivos: string[] = []
  for (const custo of a.cost) {
    if ('resource' in custo) {
      const r = n.recursos.find((x) => x.id === custo.resource)
      if (r && restantesDe(d, r) >= custo.amount)
        return { tipo: 'recurso', id: r.id, nome: r.nome, quantidade: custo.amount }
      motivos.push(`sem usos de ${r?.nome ?? custo.resource}`)
    } else {
      const minimo = custo.spellSlot === 'any' ? 1 : custo.spellSlot
      const niveis = niveisComEspaco(d, n, minimo)
      const pacto = pactoDisponivel(d, n, minimo)
      if (niveis.length || pacto) return { tipo: 'espaco', niveis, pacto, minimo }
      motivos.push('sem espaços de magia')
    }
  }
  return { tipo: 'impossivel', motivo: `Não dá para ligar: ${motivos.join(' e ')}.` }
}

/** O remendo que paga um custo (o `nivel` só vale no plano `espaco`; 0 = espaço de Pacto). */
export function pagarCusto(
  d: DadosDnd2024,
  plano: PlanoDeCusto,
  nivel?: number,
): Remendo<DadosDnd2024> {
  if (plano.tipo === 'recurso')
    return {
      resources: { [plano.id]: { used: (d.resources[plano.id]?.used ?? 0) + plano.quantidade } },
    }
  if (plano.tipo === 'espaco' && nivel === 0)
    return { spellcasting: { pactSlotsUsed: d.spellcasting.pactSlotsUsed + 1 } }
  if (plano.tipo === 'espaco' && nivel) {
    const chave = String(nivel) as (typeof NIVEIS_DE_MAGIA)[number]
    return { spellcasting: { slotsUsed: { [chave]: d.spellcasting.slotsUsed[chave] + 1 } } }
  }
  return {}
}

/** A lista de ativações com esta ligada (ou desligada). */
export function comAtivacao(
  d: DadosDnd2024,
  id: string,
  active: boolean,
  concentration?: boolean,
): DadosDnd2024['activations'] {
  const resto = d.activations.filter((a) => a.id !== id)
  return [...resto, { id, active, ...(concentration ? { concentration: true } : {}) }]
}

/** O PV temporário que a ativação dá ao ligar (maior entre o atual e o novo); 0 se não dá. */
export function pvTemporarioDaAtivacao(a: AtivacaoDaFicha, nivelTotal: number, profBonus: number) {
  const t = a.ativacao.tempHp
  if (t === undefined) return 0
  if (typeof t === 'number') return t
  if (t === 'profBonus') return profBonus
  return t.perClassLevel * (a.nivelDaClasse ?? nivelTotal)
}

/** O texto do que a ativação gasta ("1 Fúria", "1 Fúria ou um espaço de magia"). */
export function textoDoCusto(a: Ativacao, n: Numeros) {
  if (!a.cost?.length) return ''
  return a.cost
    .map((c) =>
      'resource' in c
        ? `${c.amount} ${n.recursos.find((r) => r.id === c.resource)?.nome ?? c.resource}`
        : c.spellSlot === 'any'
          ? 'um espaço de magia'
          : `um espaço de magia de nível ${c.spellSlot}`,
    )
    .join(' ou ')
}

export const NOME_DA_ACAO: Record<Ativacao['action'], string> = {
  action: 'Ação',
  bonusAction: 'Ação bônus',
  reaction: 'Reação',
  free: 'Sem ação',
  special: 'Especial',
}

/** A duração como texto ("10 minutos", "até ser encerrada"); sem temporizador. */
export function textoDaDuracao(a: Ativacao) {
  const d = a.duration as unknown
  if (!d) return ''
  if (d === 'untilEnded') return 'até ser encerrada'
  const x = d as { amount?: number; unit?: string; hoursPerClassLevel?: number }
  if (x.amount && x.unit) {
    const un: Record<string, [string, string]> = {
      round: ['rodada', 'rodadas'],
      minute: ['minuto', 'minutos'],
      hour: ['hora', 'horas'],
      day: ['dia', 'dias'],
    }
    return `${x.amount} ${(un[x.unit] ?? [x.unit, x.unit])[x.amount === 1 ? 0 : 1]}`
  }
  if (x.hoursPerClassLevel) return `${x.hoursPerClassLevel} h por nível de classe`
  return ''
}

const NOME_DO_FIM: Record<string, string> = {
  heavyArmor: 'vestir armadura pesada',
  incapacitated: 'ficar Incapacitado',
}

/** "ao vestir armadura pesada ou ficar Incapacitado". */
export const textoDoFim = (a: Ativacao) =>
  a.endsWhen?.length ? `Encerra ao ${a.endsWhen.map((e) => NOME_DO_FIM[e] ?? e).join(' ou ')}.` : ''

/** A CD da salvaguarda de CON para manter a concentração: 10 ou metade do dano, máx. 30 (12.4). */
export const cdDaConcentracao = (dano: number) => Math.min(30, Math.max(10, Math.floor(dano / 2)))
