import { isApiError } from '@/lib/api/problem'
import { textoDosDadosExtras } from './niveis'
import {
  dadosDaRolagem,
  semValores,
  type Bandeja,
  type Rolagem,
  type TesteDaRolagem,
} from '@/lib/api/rolagens'

export const AVISO_PAUSADA = 'A bandeja está pausada pelo mestre.'
export const AVISO_SO_PEDIDO = 'Agora o mestre só libera o teste que ele pedir.'

/** Se o detalhe vier sem `tray`, a API decide (ela confere o modo de novo). */
export const BANDEJA_LIVRE: Bandeja = { mode: 'free', openBy: [], rollRequest: null }

/**
 * O que o modo da bandeja e o pedido de teste dizem sobre uma rolagem (pela ficha ou pela
 * bandeja): o `rollRequestId` quando a pessoa foi chamada e o teste é o pedido (vale em qualquer
 * modo), ou o aviso quando o jogador não pode rolar. O mestre nunca é barrado.
 */
export function conferirBandeja(
  bandeja: Bandeja,
  meuId: string | undefined,
  mestre: boolean,
  check: TesteDaRolagem | null,
  /** Call of Cthulhu: o que o teste vale no combate pedido (luta ou esquiva). */
  combate?: 'luta' | 'esquiva',
): { aviso: string | null; rollRequestId?: string } {
  const pedido = bandeja.rollRequest
  // No teste oposto, o outro lado rola o teste dele.
  const ladoB = !!pedido?.check.opposed && pedido.check.opposed.userId === meuId
  const esperado = ladoB ? pedido?.check.opposed : pedido?.check
  // No combate, cada lado escolhe: quem ataca, luta; quem defende, luta ou esquiva.
  const papel = pedido?.check.combat
    ? ladoB === (pedido.check.combat === 'attacker')
      ? 'defender'
      : 'attacker'
    : null
  const testeCerto = papel
    ? combate === 'luta' || (papel === 'defender' && combate === 'esquiva')
    : // O ataque e o feitiço do Fabula Ultima não respondem a pedido: o Check pedido é outro.
      !(check && ('weapon' in check || 'spell' in check)) &&
      esperado?.type === check?.type &&
      esperado?.key === check?.key
  const chamado =
    !!check &&
    pedido?.status === 'open' &&
    pedido.targets.some((t) => t.userId === meuId && !t.roll) &&
    testeCerto
  if (chamado && pedido) return { aviso: null, rollRequestId: pedido.id }
  if (mestre || bandeja.mode === 'free') return { aviso: null }
  return { aviso: bandeja.mode === 'paused' ? AVISO_PAUSADA : AVISO_SO_PEDIDO }
}

/**
 * Call of Cthulhu, teste combinado: a segunda perícia pedida, com o valor dela na ficha, para ir
 * junto da rolagem que responde ao pedido. Vazio fora do combinado (ou sem a perícia na ficha).
 */
export function segundoDoPedido(
  bandeja: Bandeja,
  rollRequestId: string | undefined,
  testes: { categoria: string; key: string; alvo?: number }[],
): { second?: { type: string; key: string; label: string; target: number } } {
  const segundo = rollRequestId ? bandeja.rollRequest?.check.second : undefined
  if (!segundo) return {}
  const t = testes.find((x) => x.categoria === segundo.type && x.key === segundo.key)
  return t?.alvo != null ? { second: { ...segundo, target: t.alvo } } : {}
}

/** O aviso no lugar do seletor da bandeja, para o jogador, quando a mesa não está livre. */
export function textoDoBloqueio(bandeja: Bandeja, meuId: string | undefined) {
  if (bandeja.mode === 'free') return null
  const pedido = bandeja.rollRequest
  const chamado =
    pedido?.status === 'open' && pedido.targets.some((t) => t.userId === meuId && !t.roll)
  if (bandeja.mode === 'paused')
    return chamado
      ? 'Bandeja pausada pelo mestre. Você só pode rolar o teste pedido, no card acima.'
      : 'Bandeja pausada pelo mestre. Ninguém rola agora.'
  return chamado
    ? 'Só quando pedido: role o teste pedido no card acima.'
    : 'Só quando pedido: aguarde o mestre pedir um teste.'
}

/**
 * "+5" de "1d20+5" (o bônus do d20); no Call of Cthulhu, o valor ("45%"); a fórmula inteira nos
 * outros.
 */
export const bonusDoTeste = (t: { formula: string; usaD20: boolean; alvo?: number }) =>
  t.alvo != null
    ? `${t.alvo}%`
    : t.usaD20
      ? t.formula.replace(/^1d20/, '').replace('-', '−') || '+0'
      : t.formula

/** O texto do aviso quando a API recusa uma rolagem (`formula` entra na mensagem do 400). */
export function erroAoRolar(erro: unknown, formula: string): string {
  if (!isApiError(erro)) return 'Não foi possível rolar agora. Confira a conexão e tente de novo.'
  const { status, code, position, reason, detail } = erro.problem
  if (status === 409 && code === 'tray_paused') return AVISO_PAUSADA
  if (status === 409 && code === 'not_requested') return AVISO_SO_PEDIDO
  if (status === 400 && typeof position === 'number')
    return `A fórmula ${formula} não vale${typeof reason === 'string' ? `: ${reason}` : '.'}`
  if (status === 403) return 'Só o dono da ficha rola com ela.'
  return detail ?? 'Não foi possível rolar agora. Tente de novo.'
}

/** O d2 e o d3 (Call of Cthulhu) não existem no dado 3D: caem como um d6 com o mesmo número. */
const LADOS_NO_3D = (lados: number) => (lados < 4 ? 6 : lados)

/** Acima disso, o dado 3D não aparece (só o alerta): a tela vira uma chuva de dados. */
const MAXIMO_DE_DADOS_NO_3D = 20

/**
 * O d100 do dice-box-threejs é só o dado das dezenas (faces 10, 20 ... 90 e "00", que vale 100):
 * com `1d100@51` ele não acha a face e cai onde a física mandar, diferente em cada tela. Por isso
 * cada d100 vira o par percentual, as dezenas num d100 e as unidades num d10 (a face "0" vale 10).
 * 51 vira 50 + 1, 5 vira 00 + 5, 10 vira 10 + 0 e 100 vira 00 + 0.
 */
export const dezenasDoD100 = (v: number) => Math.floor((v % 100) / 10) * 10 || 100
export const unidadesDoD100 = (v: number) => v % 10 || 10

/**
 * A notação do dice-box-threejs com o resultado do servidor: `1d8+1d6@3,5`. Os dados vão na
 * ordem em que foram lançados (descartados e explosões contam), agrupados por tipo na ordem em que
 * aparecem (a biblioteca junta os grupos do mesmo tipo e lança grupo por grupo). As unidades de
 * cada d100 entram no grupo do d10, junto com os d10 da rolagem. Null quando não há dado para
 * mostrar (só constantes, valores ocultos ou dados demais).
 */
export function notacaoDoDado3D(r: Rolagem): string | null {
  if (semValores(r)) return notacaoSemValores(r)
  const grupos = new Map<number, number[]>()
  const juntar = (lados: number, valores: number[]) =>
    grupos.set(lados, [...(grupos.get(lados) ?? []), ...valores])
  for (const termo of r.results) {
    if (!termo.sides || !termo.dice?.length) continue
    const valores = termo.dice.map((d) => d.value)
    if (termo.sides === 100 && (termo.bonusDice || termo.penaltyDice)) {
      // Bônus e penalidade: uma dezena por dado e um d10 só das unidades (o mesmo em todos).
      juntar(100, valores.map(dezenasDoD100))
      juntar(10, [unidadesDoD100(valores[0])])
    } else if (termo.sides === 100) {
      juntar(100, valores.map(dezenasDoD100))
      juntar(10, valores.map(unidadesDoD100))
    } else juntar(LADOS_NO_3D(termo.sides), valores)
  }
  const todos = [...grupos.values()].flat()
  if (!todos.length || todos.length > MAXIMO_DE_DADOS_NO_3D) return null
  const tipos = [...grupos].map(([lados, valores]) => `${valores.length}d${lados}`).join('+')
  return `${tipos}@${todos.join(',')}`
}

/**
 * A oculta do mestre vista por um jogador: só os tipos e as quantidades (`2d6+1d20`), sem `@`. Os
 * dados caem onde a física mandar, e o pote fica borrado: nenhum número real aparece. Cada d100
 * leva o seu d10 das unidades, como na rolagem aberta.
 */
function notacaoSemValores(r: Rolagem): string | null {
  const grupos = new Map<number, number>()
  const somar = (lados: number, n: number) => grupos.set(lados, (grupos.get(lados) ?? 0) + n)
  for (const termo of r.results) {
    if (!termo.sides || !termo.count) continue
    somar(LADOS_NO_3D(termo.sides), termo.count)
    if (termo.sides === 100) somar(10, termo.bonusDice || termo.penaltyDice ? 1 : termo.count)
  }
  const total = [...grupos.values()].reduce((s, n) => s + n, 0)
  if (!total || total > MAXIMO_DE_DADOS_NO_3D) return null
  return [...grupos].map(([lados, n]) => `${n}d${lados}`).join('+')
}

/** O pote é pequeno: os dados nele são menores que os da tela, mesmo sozinhos. */
export const ESCALA_NO_POTE = 0.75

/**
 * O tamanho dos dados para a quantidade que cai de uma vez: 1 ou 2 dados no tamanho cheio, e
 * cada dado a mais encolhe um pouco, até 45% (com 12 ou mais), para caberem sem se amontoar.
 * `base` é o tamanho cheio do destino (o pote é menor que a tela).
 */
export function escalaDosDados(notacao: string, base = 1) {
  const quantos = [...notacao.split('@')[0].matchAll(/(\d*)d(\d+)/g)].reduce(
    (s, [, n]) => s + (Number(n) || 1),
    0,
  )
  return base * Math.min(1, Math.max(0.45, 1.15 - 0.065 * quantos))
}

/** Quantos dados a rolagem lançou (na oculta vista por um jogador, os da fórmula). */
export const quantosDados = (r: Rolagem) =>
  r.results.reduce((s, t) => s + (t.dice?.length ?? t.count ?? 0), 0)

/** 20 ou 1 natural num d20 que valeu (não descartado). O 20 ganha do 1. */
export function naturalDaRolagem(r: Rolagem): 20 | 1 | null {
  const d20 = dadosDaRolagem(r).filter((d) => d.lados === 20 && !d.dropped)
  if (d20.some((d) => d.value === 20)) return 20
  if (d20.some((d) => d.value === 1)) return 1
  return null
}

/**
 * O que o 20 e o 1 naturais valem na rolagem: num ataque, "Crítico!" (acerto automático) e "Erro
 * automático"; nos outros d20, só o número ("20 natural!").
 */
export function rotuloDoNatural(r: Rolagem, natural: 20 | 1 | null) {
  if (!natural) return ''
  const ataque = /^Ataque ·/.test(r.description ?? '')
  if (natural === 20) return ataque ? ' · Crítico!' : ' · 20 natural!'
  return ataque ? ' · Erro automático' : ' · 1 natural'
}

/**
 * A fórmula como foi rolada, com a vantagem ou a desvantagem escrita ("2d20kh1+5 · vantagem"). No
 * d100 com bônus ou penalidade, a notação curta vira texto ("1d100 · 1 dado de bônus").
 */
export function formulaDaRolagem(r: Rolagem): string {
  if (r.mode === 'advantage') return `${r.finalFormula} · vantagem`
  if (r.mode === 'disadvantage') return `${r.finalFormula} · desvantagem`
  const extras = textoDosDadosExtras(r)
  if (extras) return `${r.finalFormula.replace(/1d100[bp]\d/, '1d100')} · ${extras}`
  return r.finalFormula
}

/** O que foi rolado: a descrição, a chave do teste ou "Rolagem" ("Dados livres" sem ficha). */
export const testeDaRolagem = (r: Rolagem) =>
  r.description ?? r.check?.key ?? (r.character ? 'Rolagem' : 'Dados livres')
