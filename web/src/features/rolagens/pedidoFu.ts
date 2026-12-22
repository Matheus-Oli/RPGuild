import type { PedidoDeTeste, TesteDoPedido, TesteRolado } from '@/lib/api/rolagens'

/**
 * O pedido de Check do Fabula Ultima (livro básico, p. 48 a 50 e 60 a 61): com Difficulty Level,
 * Open, Opposed, Group e a Iniciativa do conflito. As contas do Opposed e do Group ficam aqui (o
 * servidor só sorteia e grava o Check de cada um).
 */

export type TipoDoPedidoFu = 'simples' | 'aberto' | 'oposto' | 'grupo' | 'iniciativa'

/** A Difficulty Level do Support Check (p. 50). A API confere a mesma. */
export const DL_DO_APOIO = 10

export const ehPedidoFu = (p: PedidoDeTeste | null | undefined) => p?.check.type === 'fu_check'

export function tipoDoPedidoFu(check: TesteDoPedido): TipoDoPedidoFu {
  if (check.initiative) return 'iniciativa'
  if (check.group) return 'grupo'
  if (check.opposed) return 'oposto'
  return check.dl == null && !check.hiddenDl ? 'aberto' : 'simples'
}

/**
 * A DL do pedido para quem a vê: a `dl` (todos) ou, com a DL escondida, a `dc` (só o mestre
 * recebe). Undefined para quem não vê.
 */
export const dlDoPedido = (pedido: PedidoDeTeste) =>
  pedido.check.dl ?? (pedido.check.hiddenDl ? (pedido.dc ?? undefined) : undefined)

export const NOME_DO_TIPO_FU: Record<TipoDoPedidoFu, string> = {
  simples: 'Teste',
  aberto: 'Teste aberto',
  oposto: 'Teste oposto',
  grupo: 'Teste em grupo',
  iniciativa: 'Iniciativa',
}

/** O papel de quem foi chamado: no Group Check, líder ou apoio; no Opposed, o lado. */
export function papelNoPedidoFu(pedido: PedidoDeTeste, userId: string) {
  const { group, opposed } = pedido.check
  if (group) return group.leaderId === userId ? 'lider' : 'apoio'
  if (opposed) return opposed.userId === userId ? 'b' : 'a'
  return null
}

/**
 * A Difficulty Level que a resposta leva: a do pedido; no Group Check, 10 para o apoio e nenhuma
 * para o líder (o card soma os apoios e compara).
 */
export function dlDaResposta(pedido: PedidoDeTeste, userId: string): number | undefined {
  const papel = papelNoPedidoFu(pedido, userId)
  if (papel === 'apoio') return DL_DO_APOIO
  if (papel === 'lider') return undefined
  // Com a DL escondida, a resposta vai sem ela; o servidor diz ao mestre se passou.
  return pedido.check.dl
}

/** As faixas do Open Check (p. 49), da maior para a menor, com palavras nossas. */
export const FAIXAS_DO_OPEN = [
  { min: 16, rotulo: '16+', dica: 'Digno de ser lembrado por eras' },
  { min: 13, rotulo: '13+', dica: 'De especialista' },
  { min: 10, rotulo: '10+', dica: 'De alguém competente' },
  { min: 7, rotulo: '7+', dica: 'De alguém com algum treino' },
]

/** A faixa do Open Check pelo total; abaixo de 7 (ou Fumble), nenhuma. */
export function faixaDoOpen(total: number, c?: TesteRolado) {
  if (c?.fumble) return null
  return FAIXAS_DO_OPEN.find((f) => total >= f.min) ?? null
}

type Resposta = { total: number | null; check?: TesteRolado } | null | undefined

/** No Opposed, Fumble é o menor resultado possível e Critical o maior (p. 48). */
const pesoNoOposto = (r: { total: number; check?: TesteRolado }) =>
  r.check?.fumble ? -Infinity : r.check?.critical ? Infinity : r.total

/** Quem venceu o Opposed: `a`, `b` ou empate (dois Critical ou dois Fumble também empatam). */
export function vencedorDoOpostoFu(a: Resposta, b: Resposta): 'a' | 'b' | 'empate' | null {
  if (a?.total == null || b?.total == null) return null
  const pa = pesoNoOposto({ total: a.total, check: a.check })
  const pb = pesoNoOposto({ total: b.total, check: b.check })
  if (pa === pb) return 'empate'
  return pa > pb ? 'a' : 'b'
}

/** "Venceu Rowan", "Empate: repitam o Check"; null enquanto falta alguém. */
export function resultadoDoOpostoFu(pedido: PedidoDeTeste): string | null {
  const b = pedido.check.opposed
  if (!b) return null
  const ladoB = pedido.targets.find((t) => t.userId === b.userId)
  const ladoA = pedido.targets.find((t) => t.userId !== b.userId)
  const v = vencedorDoOpostoFu(ladoA?.roll, ladoB?.roll)
  if (!v) return null
  if (v === 'empate') return 'Empate: repitam o teste'
  const vencedor = v === 'a' ? ladoA : ladoB
  return `Venceu ${vencedor?.roll?.characterName ?? vencedor?.name}`
}

export interface ContaDoGrupo {
  /** O resultado do líder (com o Bond que ele invocou e o modificador de Initiative). */
  base: number
  apoiosQuePassaram: number
  /** A maior força de Bond com o líder entre os apoios que passaram. */
  bond: number
  total: number
  dl: number | undefined
  critical: boolean
  fumble: boolean
  /** Null sem DL. */
  passou: boolean | null
}

/**
 * A conta do Group Check (p. 50): +1 por apoio que passou e a maior força de Bond com o líder entre
 * eles. Null enquanto o líder não rolou ou quando o total dele está escondido.
 */
export function contaDoGrupo(pedido: PedidoDeTeste): ContaDoGrupo | null {
  const grupo = pedido.check.group
  if (!grupo) return null
  const lider = pedido.targets.find((t) => t.userId === grupo.leaderId)
  if (lider?.roll?.total == null) return null
  const passaram = pedido.targets.filter(
    (t) => t.userId !== grupo.leaderId && t.roll?.check?.passed === true,
  )
  const bond = Math.max(0, ...passaram.map((t) => t.roll?.check?.leaderBond ?? 0))
  const base = lider.roll.total
  const total = base + passaram.length + bond
  const c = lider.roll.check
  const critical = !!c?.critical
  const fumble = !!c?.fumble
  const dl = dlDoPedido(pedido)
  return {
    base,
    apoiosQuePassaram: passaram.length,
    bond,
    total,
    dl,
    critical,
    fumble,
    passou: dl == null ? null : critical || (!fumble && total >= dl),
  }
}

/** "Líder 9 + 2 apoios + Bond 2 = 13 · DL 13 · passou". */
export function textoDoGrupo(conta: ContaDoGrupo) {
  const partes = [`Líder ${conta.base}`]
  if (conta.apoiosQuePassaram)
    partes.push(`${conta.apoiosQuePassaram} apoio${conta.apoiosQuePassaram > 1 ? 's' : ''}`)
  if (conta.bond) partes.push(`Laço ${conta.bond}`)
  const soma = partes.length > 1 ? `${partes.join(' + ')} = ${conta.total}` : `${conta.total}`
  const resultado = conta.critical
    ? 'Sucesso crítico'
    : conta.fumble
      ? 'Falha crítica'
      : conta.passou == null
        ? ''
        : conta.passou
          ? 'passou'
          : 'não passou'
  return [soma, conta.dl != null ? `ND ${conta.dl}` : '', resultado].filter(Boolean).join(' · ')
}

/** Na Iniciativa: o lado que começa cada rodada (p. 61). Sem ver a DL, o mestre diz. */
export const quemComecaNaIniciativa = (conta: ContaDoGrupo) =>
  conta.passou == null
    ? 'O mestre diz que lado começa.'
    : conta.passou
      ? 'Os PJs começam cada rodada.'
      : 'Os adversários começam cada rodada.'

/** O texto de uma resposta no card e no histórico: "13 · Critical", "9 ✓", "12 · 10+". */
export function textoDaResposta(
  pedido: PedidoDeTeste,
  userId: string,
  r: { total: number | null; check?: TesteRolado },
  /** Com a DL escondida, o `success` que só o mestre recebe. */
  sucesso?: boolean,
) {
  if (r.total == null) return null
  const c = r.check
  const marca = c?.critical ? 'Sucesso crítico' : c?.fumble ? 'Falha crítica' : ''
  const tipo = tipoDoPedidoFu(pedido.check)
  const papel = papelNoPedidoFu(pedido, userId)
  let resultado = ''
  if (tipo === 'aberto') resultado = faixaDoOpen(r.total, c)?.rotulo ?? 'abaixo de 7'
  else if (c?.passed != null && papel !== 'lider') resultado = c.passed ? '✓' : '✗'
  else if (sucesso != null && !pedido.check.group) resultado = sucesso ? '✓' : '✗'
  const bond = papel === 'apoio' && c?.leaderBond ? `Laço ${c.leaderBond}` : ''
  return [String(r.total), marca, resultado, bond].filter(Boolean).join(' · ')
}

/** O resultado do pedido inteiro (Opposed, Group ou Iniciativa), para o card e o histórico. */
export function resultadoDoPedidoFu(pedido: PedidoDeTeste): string | null {
  const tipo = tipoDoPedidoFu(pedido.check)
  if (tipo === 'oposto') return resultadoDoOpostoFu(pedido)
  if (tipo !== 'grupo' && tipo !== 'iniciativa') return null
  const conta = contaDoGrupo(pedido)
  if (!conta) return null
  return tipo === 'iniciativa'
    ? `${textoDoGrupo(conta)} · ${quemComecaNaIniciativa(conta)}`
    : textoDoGrupo(conta)
}

/** O Opposed terminou empatado: o mestre pode pedir de novo. */
export const empatouNoOposto = (pedido: PedidoDeTeste) =>
  ehPedidoFu(pedido) &&
  !!pedido.check.opposed &&
  vencedorDoOpostoFu(
    pedido.targets.find((t) => t.userId !== pedido.check.opposed?.userId)?.roll,
    pedido.targets.find((t) => t.userId === pedido.check.opposed?.userId)?.roll,
  ) === 'empate'
