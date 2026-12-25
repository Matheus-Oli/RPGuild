import type { Dificuldade } from '@/lib/api/rolagens'
import { juntarRemendos, type Remendo } from '../../remendo'
import { PERICIAS, type Arma, type DadosCoc, type Feitico, type Pericia } from './dados'
import {
  danoExtraECorpo,
  pmAtual,
  sanidadeAtual,
  sofrerDano,
  valorDaOutraPericia,
  valorDaPericia,
} from './regras'
import { NOME_DA_PERICIA, NOME_DO_GRUPO, SUGESTOES_DE_PERICIA, nomeDaOutraPericia } from './textos'

/**
 * Combate e magia do Call of Cthulhu (cap. 6, p. 100–129; cap. 9, p. 176–179). Funções puras: os
 * cards e o `depoisDeRolar` chamam.
 */

// ---- A perícia da arma ----

export interface PericiaDaArma {
  /** A chave do teste: a da ficha padrão, o id da especialização na ficha ou o texto da arma. */
  chave: string
  nome: string
  valor: number
  /** A perícia está na ficha (padrão, ou especialização já adicionada). */
  naFicha: boolean
}

const PADRAO = new Set<string>(PERICIAS.map((p) => p.key))

const mesmoNome = (a: string, b: string) =>
  a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0

/**
 * A perícia que a arma usa, com o valor de agora: a da ficha padrão; ou a especialização
 * (`fighting:Espadas`) que está na ficha; ou, sem ela, a base (a da campanha ou a do livro).
 */
export function periciaDaArma(
  d: DadosCoc,
  skill: string,
  base: number | null = null,
): PericiaDaArma {
  if (PADRAO.has(skill)) {
    const p = skill as Pericia
    return { chave: p, nome: NOME_DA_PERICIA[p], valor: valorDaPericia(d, p), naFicha: true }
  }
  const [grupo, ...resto] = skill.split(':')
  const nome = resto.join(':')
  const outra = d.otherSkills.find((o) => o.group === grupo && mesmoNome(o.name, nome))
  if (outra)
    return {
      chave: outra.id,
      nome: nomeDaOutraPericia(outra.group, outra.name),
      valor: valorDaOutraPericia(outra),
      naFicha: true,
    }
  const sugestao = SUGESTOES_DE_PERICIA.find((s) => s.grupo === grupo && mesmoNome(s.nome, nome))
  const nomeDoGrupo = NOME_DO_GRUPO[grupo as keyof typeof NOME_DO_GRUPO]
  return {
    chave: skill.slice(0, 50),
    nome: nomeDoGrupo
      ? nomeDaOutraPericia(grupo as keyof typeof NOME_DO_GRUPO, nome)
      : nome || skill,
    valor: base ?? sugestao?.base ?? 1,
    naFicha: false,
  }
}

/**
 * A perícia do ataque: a chance própria da arma (ataques de criatura, "Garra 40%") ou a perícia dela.
 */
export function periciaDoAtaque(
  d: DadosCoc,
  a: Pick<Arma, 'skill' | 'skillBase' | 'chance'>,
): PericiaDaArma {
  if (a.chance != null)
    return { chave: '', nome: 'Chance do ataque', valor: a.chance, naFicha: false }
  return periciaDaArma(d, a.skill, a.skillBase)
}

/** As opções de perícia para a arma personalizada: as de luta e de tiro da ficha. */
export function periciasDeCombate(d: DadosCoc): { skill: string; nome: string }[] {
  const padrao = (['fightingBrawl', 'firearmsHandgun', 'firearmsRifle', 'throw'] as const).map(
    (p) => ({ skill: p, nome: NOME_DA_PERICIA[p] }),
  )
  const outras = d.otherSkills
    .filter((o) => o.group === 'fighting' || o.group === 'firearms')
    .map((o) => ({ skill: `${o.group}:${o.name}`, nome: nomeDaOutraPericia(o.group, o.name) }))
  return [...padrao, ...outras]
}

/** Arma de fogo (alcance muda a dificuldade, munição, defeito, age com DES + 50 se pronta). */
export const ehArmaDeFogo = (a: Pick<Arma, 'skill'>) => /^firearms/.test(a.skill)

/** Arma de luta: serve para atacar e contra-atacar no combate corpo a corpo. */
export const ehDeLuta = (a: Pick<Arma, 'skill'>) => /^fighting/.test(a.skill)

/** Usa munição: tem capacidade anotada. */
export const usaMunicao = (a: Pick<Arma, 'capacity'>) => a.capacity != null && a.capacity > 0

export const municaoAtual = (a: Pick<Arma, 'capacity' | 'loaded'>) => a.loaded ?? a.capacity ?? 0

// ---- Alcance e ajustes do ataque ----

/** Faixa de alcance da arma de fogo (p. 112): base, longo (até 2×) e muito longo (até 4×). */
export type Faixa = 0 | 1 | 2

export const FAIXAS: { id: Faixa; nome: string; dica: string }[] = [
  { id: 0, nome: 'Base', dica: 'Até o alcance base: Normal.' },
  { id: 1, nome: 'Longo', dica: 'Até o dobro do alcance base: Difícil.' },
  {
    id: 2,
    nome: 'Muito longo',
    dica: 'Até 4× o alcance base: Extremo (e só empala no 01).',
  },
]

/** Espingarda: o dano muda com a distância ("4d6/2d6/1d6"), e a dificuldade não. */
export const ehEspingarda = (a: Pick<Arma, 'damage'>) => a.damage.includes('/')

export interface AjustesDoAtaque {
  faixa: Faixa
  /** Mirou por uma rodada: +1 dado de bônus. */
  mirou: boolean
  /** Queima-roupa (até DES/5 metros): +1 dado de bônus. */
  queimaRoupa: boolean
  /** Penalidades: tiros extras de pistola, cobertura, alvo rápido ou pequeno... */
  penalidade: number
  /** Corpo a corpo: o alvo já se defendeu nesta rodada (cercado), +1 dado de bônus. */
  cercado: boolean
}

export const SEM_AJUSTES: AjustesDoAtaque = {
  faixa: 0,
  mirou: false,
  queimaRoupa: false,
  penalidade: 0,
  cercado: false,
}

/** A dificuldade do ataque: a arma de fogo pela faixa (espingarda não muda); o resto, Normal. */
export function dificuldadeDoAtaque(a: Arma, ajustes: AjustesDoAtaque): Dificuldade {
  if (!ehArmaDeFogo(a) || ehEspingarda(a)) return 'regular'
  return ajustes.faixa === 2 ? 'extreme' : ajustes.faixa === 1 ? 'hard' : 'regular'
}

/** Os dados de bônus (+) e de penalidade (−) do ataque, de −2 a +2. */
export function extrasDoAtaque(a: Arma, ajustes: AjustesDoAtaque): number {
  const fogo = ehArmaDeFogo(a)
  const bonus =
    (fogo && ajustes.mirou ? 1 : 0) +
    (fogo && ajustes.queimaRoupa ? 1 : 0) +
    (!fogo && ajustes.cercado ? 1 : 0)
  return Math.max(-2, Math.min(2, bonus - ajustes.penalidade))
}

// ---- Dano ----

/** O dano da arma na faixa (espingarda: uma fórmula por faixa; as outras, a única). */
export function danoNaFaixa(a: Pick<Arma, 'damage'>, faixa: Faixa = 0): string {
  const partes = a.damage
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean)
  return partes[Math.min(faixa, partes.length - 1)] ?? ''
}

/** Metade de um Dano Extra ("+1d6" → "+1d3", "+2d6" → "+1d6", "−2" → "−1"). */
export function metadeDoDanoExtra(db: string): string {
  const n = /^([+-])?(\d+)$/.exec(db)
  if (n) {
    const v = Math.trunc(Number(db) / 2)
    return v === 0 ? '0' : v > 0 ? `+${v}` : `${v}`
  }
  const m = /^\+(\d+)d(\d+)$/.exec(db)
  if (!m) return '0'
  const qtd = Number(m[1])
  const lados = Number(m[2])
  if (qtd === 1) return `+1d${lados / 2}`
  const inteiros = Math.floor(qtd / 2)
  return `+${inteiros}d${lados}${qtd % 2 ? `+1d${lados / 2}` : ''}`
}

/** O Dano Extra que a arma soma ("" quando não soma ou é 0). */
export function danoExtraDaArma(d: DadosCoc, a: Pick<Arma, 'db'>): string {
  if (a.db === 'none') return ''
  const { danoExtra } = danoExtraECorpo(d)
  const db = a.db === 'half' ? metadeDoDanoExtra(danoExtra) : danoExtra
  if (db === '0') return ''
  return db.startsWith('-') || db.startsWith('+') ? db : `+${db}`
}

/** O máximo de uma fórmula simples ("1d8+1d4+2" → 14; "-1" → −1). */
export function maximoDaFormula(formula: string): number {
  let total = 0
  for (const m of formula.replace(/\s+/g, '').matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/gi)) {
    const sinal = m[1] === '-' ? -1 : 1
    total += sinal * (m[3] ? (Number(m[2]) || 1) * Number(m[3]) : Number(m[4]))
  }
  return total
}

export type TipoDeDano = 'normal' | 'extremo'

/**
 * A fórmula do dano (p. 105 e 113): normal, a da arma mais o Dano Extra; no sucesso extremo, a
 * arma que empala causa o máximo da arma e do Dano Extra mais uma rolagem da arma, e a que não
 * empala causa o máximo dos dois. Null quando a arma não tem dano em fórmula.
 */
export function formulaDoDano(
  d: DadosCoc,
  a: Arma,
  tipo: TipoDeDano,
  faixa: Faixa = 0,
): string | null {
  const base = danoNaFaixa(a, ehEspingarda(a) ? faixa : 0)
  if (!base || !/\d/.test(base)) return null
  const db = danoExtraDaArma(d, a)
  if (tipo === 'normal') return `${base}${db}`
  const maximo = maximoDaFormula(base) + (db ? maximoDaFormula(db) : 0)
  return a.impale ? `${base}+${maximo}` : `${Math.max(0, maximo)}`
}

// ---- Manobras (p. 105–107) ----

/**
 * Manobra contra um alvo com Corpo maior: 1 a menos, 1 dado de penalidade; 2 a menos, 2; 3 ou mais
 * a menos, impossível (null).
 */
export function penalidadeDaManobra(d: DadosCoc, corpoDoAlvo: number): number | null {
  const diferenca = corpoDoAlvo - danoExtraECorpo(d).corpo
  if (diferenca >= 3) return null
  return Math.max(0, diferenca)
}

// ---- Armadura ----

/** O dano que passa pela armadura (nunca negativo). */
export const danoDepoisDaArmadura = (d: DadosCoc, dano: number) =>
  Math.max(0, dano - d.armor.points)

// ---- Ordem de combate (p. 102) ----

/** DES para a ordem de ataque; com arma de fogo pronta, +50. */
export const desNaOrdem = (d: DadosCoc, armaPronta: boolean) =>
  d.characteristics.dex + (armaPronta ? 50 : 0)

export const temArmaDeFogo = (d: DadosCoc) => d.weapons.some(ehArmaDeFogo)

// ---- Magia ----

export interface Custo {
  /** O dado do custo ("1d6"), ou null. */
  dados: string | null
  /** A parte fixa (o número, ou o "+2" de "1d4+2"). */
  fixo: number
}

/** Lê um custo: vazio = 0; "8"; "1d6"; "1d4+3"; null quando não dá para ler. */
export function lerCusto(texto: string): Custo | null {
  const s = texto.replace(/\s+/g, '').toLowerCase()
  if (!s) return { dados: null, fixo: 0 }
  if (/^\d+$/.test(s)) return { dados: null, fixo: Number(s) }
  const m = /^(\d*d\d+)(?:\+(\d+))?$/.exec(s) ?? /^(\d+)\+(\d*d\d+)$/.exec(s)
  if (!m) return null
  const [dados, fixo] = /d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]]
  return { dados: dados.startsWith('d') ? `1${dados}` : dados, fixo: Number(fixo ?? 0) }
}

export const CUSTOS = ['mp', 'san', 'pow'] as const
export type TipoDeCusto = (typeof CUSTOS)[number]

export const NOME_DO_CUSTO: Record<TipoDeCusto, string> = {
  mp: 'PM',
  san: 'SAN',
  pow: 'POD',
}

/** Os custos lidos do feitiço, ou null se algum não der para ler. */
export function custosDoFeitico(f: Feitico): Record<TipoDeCusto, Custo> | null {
  const lidos = CUSTOS.map((c) => [c, lerCusto(f[c])] as const)
  if (lidos.some(([, l]) => !l)) return null
  return Object.fromEntries(lidos) as Record<TipoDeCusto, Custo>
}

/** A fórmula que o servidor rola para os custos com dado ("1d6+1d4"), ou null sem dado. */
export function formulaDosCustos(custos: Record<TipoDeCusto, Custo>): string | null {
  const dados = CUSTOS.flatMap((c) => (custos[c].dados ? [custos[c].dados] : []))
  return dados.length ? dados.join('+') : null
}

/** "8 PM, 1D6 SAN, 5 POD" (vazio = sem custo). */
export function textoDosCustos(f: Pick<Feitico, TipoDeCusto>): string {
  return CUSTOS.filter((c) => f[c].trim())
    .map((c) => `${f[c].trim().toUpperCase()} ${NOME_DO_CUSTO[c]}`)
    .join(', ')
}

export interface Conjuracao {
  remendo: Remendo<DadosCoc>
  /** O que saiu: PM, Sanidade e POD pagos, e os PV que cobriram a falta de PM. */
  pm: number
  san: number
  pod: number
  pv: number
}

/**
 * Paga a conjuração (p. 177): os PM saem dos atuais; o que faltar sai dos PV (pode dar lesão
 * grave); a Sanidade desconta como uma perda comum (sem teste); o POD sai da característica (e os
 * PM máximos caem junto). `rolados` são os valores dos custos com dado, na ordem PM, SAN, POD.
 */
export function pagarConjuracao(
  d: DadosCoc,
  f: Feitico,
  rolados: number[],
  perderSanidade: (d: DadosCoc, pontos: number) => Remendo<DadosCoc>,
): Conjuracao | null {
  const custos = custosDoFeitico(f)
  if (!custos) return null
  const fila = [...rolados]
  const valor = (c: TipoDeCusto) => custos[c].fixo + (custos[c].dados ? (fila.shift() ?? 0) : 0)
  const pm = valor('mp')
  const san = valor('san')
  const pod = valor('pow')
  const atual = pmAtual(d)
  const pmPagos = Math.min(atual, pm)
  const pv = pm - pmPagos
  let remendo: Remendo<DadosCoc> = {
    magic: { current: atual - pmPagos },
    spells: d.spells.map((s) => (s.id === f.id ? { ...s, cast: true } : s)),
  }
  if (pod > 0) {
    const novoPod = Math.max(0, d.characteristics.pow - pod)
    remendo = {
      ...remendo,
      characteristics: { pow: novoPod },
      magic: { current: Math.min(atual - pmPagos, Math.floor(novoPod / 5)) },
    }
  }
  if (san > 0) remendo = juntarRemendos(remendo, perderSanidade(d, san))
  if (pv > 0) remendo = juntarRemendos(remendo, sofrerDano(d, pv).remendo)
  return { remendo, pm: pmPagos, san: Math.min(san, sanidadeAtual(d)), pod, pv }
}

/** PM de volta (p. 176): 1 por hora, até o máximo. */
export const recuperarPm = (d: DadosCoc, pontos: number, maximo: number): Remendo<DadosCoc> => ({
  magic: { current: Math.min(maximo, pmAtual(d) + Math.max(0, pontos)) },
})
