import type { PedidoDeTeste, Rolagem } from '@/lib/api/rolagens'
import { ehCheckFu } from './checkFu'
import { testeDaRolagem } from './regras'
import { contaDoGrupo, dlDoPedido, ehPedidoFu, vencedorDoOpostoFu } from './pedidoFu'

/**
 * A ajuda de avanço dos Clocks do Fabula Ultima (livro básico, p. 53 e 54): o mestre escolhe um
 * Check e um Clock, e confere a conta antes de aplicar. Nada é aplicado sozinho.
 */

/** Um Check que dá para aplicar num Clock: o resultado contra a Difficulty ou o oponente. */
export interface FonteDoAvanco {
  /** Quem rolou e o quê ("Rowan · Percepção"). */
  rotulo: string
  passou: boolean
  /** O resultado menos a Difficulty (ou o resultado do oponente); negativo quando ficou abaixo. */
  margem: number
  critical: boolean
  fumble: boolean
  /** A Opportunity anotada no Critical foi Progress (marca a caixa já de início). */
  oportunidadeProgress: boolean
  /** A ficha que rolou e os atributos do Check (Dinamotéria e Taquitéria: 1 seção a mais). */
  fichaId?: string
  atributos?: string[]
}

export type ContarComo = 'sucesso' | 'falha'

export interface ContaDoAvanco {
  /** Seções a mexer (0: o Check não conta desse jeito). */
  secoes: number
  /** As parcelas da conta, para mostrar ("1 (sucesso)", "1 (passou por 3 ou mais)"). */
  partes: string[]
}

/**
 * Contando sucesso: 1 se passou, +1 se passou por 3 ou mais (+2 por 6 ou mais) e +2 se gastar a
 * Opportunity do Critical. Contando falha (Clock de ameaça): o mesmo com a falha e o Fumble.
 */
export function contaDoAvanco(
  fonte: FonteDoAvanco,
  contar: ContarComo,
  gastarOportunidade: boolean,
  /** A terioforma de quem rolou que dá 1 seção a mais no sucesso (o nome), ou null. */
  terioforma: string | null = null,
): ContaDoAvanco {
  const sucesso = contar === 'sucesso'
  if (fonte.passou !== sucesso) return { secoes: 0, partes: [] }
  const distancia = sucesso ? fonte.margem : -fonte.margem
  const partes = [sucesso ? '1 (sucesso)' : '1 (falha)']
  let secoes = 1
  if (distancia >= 6) {
    secoes += 2
    partes.push(sucesso ? '2 (passou por 6 ou mais)' : '2 (ficou 6 ou mais abaixo)')
  } else if (distancia >= 3) {
    secoes += 1
    partes.push(sucesso ? '1 (passou por 3 ou mais)' : '1 (ficou 3 ou mais abaixo)')
  }
  if (gastarOportunidade && podeGastarOportunidade(fonte, contar)) {
    secoes += 2
    partes.push('2 (oportunidade)')
  }
  if (sucesso && terioforma) {
    secoes += 1
    partes.push(`1 (${terioforma})`)
  }
  return { secoes, partes }
}

/** A caixa "Gastar a Opportunity" vale no Critical contando sucesso e no Fumble contando falha. */
export const podeGastarOportunidade = (fonte: FonteDoAvanco, contar: ContarComo) =>
  contar === 'sucesso' ? fonte.critical : fonte.fumble

const nomeDaRolagem = (r: Rolagem) => `${r.character?.name ?? r.author.name} · ${testeDaRolagem(r)}`

/**
 * Um Check do Fabula Ultima com Difficulty, ainda não rolado de novo. Sem Difficulty (Open Check,
 * lado de um Opposed, líder de um Group Check), null: esses vêm pelo pedido.
 */
export function fonteDaRolagem(r: Rolagem): FonteDoAvanco | null {
  const c = r.check
  if (!ehCheckFu(c) || c.rerolledBy || c.dl == null || c.passed == null || r.total == null)
    return null
  return {
    rotulo: nomeDaRolagem(r),
    passou: c.passed,
    margem: r.total - c.dl,
    critical: c.critical,
    fumble: c.fumble,
    oportunidadeProgress: c.opportunity?.choice === 'progress',
    ...(r.character?.id ? { fichaId: r.character.id } : {}),
    atributos: c.attributes,
  }
}

/**
 * Os Checks de um pedido do Fabula Ultima que dá para aplicar: no Opposed, cada lado contra o
 * outro; no Group Check, o líder com os apoios; no Check com Difficulty (inclusive a escondida, que
 * só o mestre vê), cada resposta.
 */
export function fontesDoPedido(pedido: PedidoDeTeste): FonteDoAvanco[] {
  if (!ehPedidoFu(pedido) || pedido.check.initiative) return []
  const rotulo = (t: PedidoDeTeste['targets'][number]) =>
    `${t.roll?.characterName ?? t.name} · ${pedido.check.label}`

  const oposto = pedido.check.opposed
  if (oposto) {
    const b = pedido.targets.find((t) => t.userId === oposto.userId)
    const a = pedido.targets.find((t) => t.userId !== oposto.userId)
    const v = vencedorDoOpostoFu(a?.roll, b?.roll)
    if (!a?.roll || !b?.roll || v == null || v === 'empate') return []
    const lado = (
      eu: NonNullable<typeof a>,
      outro: NonNullable<typeof a>,
      venceu: boolean,
    ): FonteDoAvanco => ({
      rotulo: rotulo(eu),
      passou: venceu,
      margem: (eu.roll?.total ?? 0) - (outro.roll?.total ?? 0),
      critical: !!eu.roll?.check?.critical,
      fumble: !!eu.roll?.check?.fumble,
      oportunidadeProgress: eu.roll?.check?.opportunity?.choice === 'progress',
    })
    return [lado(a, b, v === 'a'), lado(b, a, v === 'b')]
  }

  const grupo = pedido.check.group
  if (grupo) {
    const conta = contaDoGrupo(pedido)
    const lider = pedido.targets.find((t) => t.userId === grupo.leaderId)
    if (!conta || conta.dl == null || conta.passou == null || !lider) return []
    return [
      {
        rotulo: `${rotulo(lider)} (teste em grupo)`,
        passou: conta.passou,
        margem: conta.total - conta.dl,
        critical: conta.critical,
        fumble: conta.fumble,
        oportunidadeProgress: lider.roll?.check?.opportunity?.choice === 'progress',
      },
    ]
  }

  const dl = dlDoPedido(pedido)
  if (dl == null) return []
  return pedido.targets.flatMap((t) => {
    const c = t.roll?.check
    if (t.roll?.total == null || !c || c.rerolledBy) return []
    const critical = !!c.critical
    const fumble = !!c.fumble
    return [
      {
        rotulo: rotulo(t),
        passou: c.passed ?? t.success ?? (critical || (!fumble && t.roll.total >= dl)),
        margem: t.roll.total - dl,
        critical,
        fumble,
        oportunidadeProgress: c.opportunity?.choice === 'progress',
      },
    ]
  })
}
