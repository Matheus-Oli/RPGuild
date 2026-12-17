import type { Remendo } from '../../remendo'
import { novoId } from '../../componentes/edicao'
import {
  numerosVazios,
  type DadosFu,
  type ItemDoInventario,
  type Status,
  type TipoDeItem,
  STATUS,
} from './dados'
import {
  FRACAO_DA_VENDA,
  RECUPERACAO_DA_POCAO,
  ZENIT_POR_IP,
  type EquipamentoDoCatalogo,
  type ItemDeIp,
} from './equipamento'
import { itemPorId, numerosDaArma, podeEquipar, slTotal, type Mao } from './motor'
import { atualDa, ipMaximo, perder, recuperar } from './regras'

/**
 * Zenit, mochila, equipar e os itens de IP (livro básico, p. 104 e 122–133). Funções puras que
 * devolvem o remendo do `data` (ou o motivo de não dar).
 */

export const ZENIT_MAXIMO = 99999999

/** Um item novo do catálogo, com o nome do livro (dá para renomear depois, p. 165). */
const doCatalogo = (e: EquipamentoDoCatalogo): ItemDoInventario => ({
  id: novoId(),
  catalog: e.id,
  kind: e.tipo,
  name: e.nome,
  cost: e.custo,
  qualities: '',
  notes: '',
  stats: numerosVazios(),
})

/** Um item livre: nome e números à mão (a arma começa como corpo a corpo de uma mão). */
export const itemLivre = (kind: TipoDeItem): ItemDoInventario => ({
  id: novoId(),
  catalog: null,
  kind,
  name: '',
  cost: 0,
  qualities: '',
  notes: '',
  stats: numerosVazios(),
})

/** Por que não dá para comprar (null = dá): falta zenit ou é marcial sem a classe (p. 164). */
export function motivoParaNaoComprar(d: DadosFu, e: EquipamentoDoCatalogo): string | null {
  if (!podeEquipar(d, doCatalogo(e))) return 'item marcial: nenhuma classe sua libera'
  if (d.inventory.zenit < e.custo) return `faltam ${e.custo - d.inventory.zenit} zenit`
  return null
}

/** Compra: desconta o custo e põe na mochila. */
export const comprar = (d: DadosFu, e: EquipamentoDoCatalogo): Remendo<DadosFu> => ({
  inventory: {
    zenit: d.inventory.zenit - e.custo,
    items: [...d.inventory.items, doCatalogo(e)],
  },
})

/** Adiciona sem custo (loot, presente): do catálogo, ou um item livre. */
export const adicionar = (
  d: DadosFu,
  e: EquipamentoDoCatalogo | ItemDoInventario,
): Remendo<DadosFu> => ({
  inventory: { items: [...d.inventory.items, 'tipo' in e ? doCatalogo(e) : e] },
})

/** Os espaços em que o item está equipado, desequipados (null apaga a chave no remendo). */
function desequipar(d: DadosFu, id: string) {
  const eq: Remendo<DadosFu['equipment']> = {}
  for (const k of ['mainHand', 'offHand', 'armor', 'accessory'] as const)
    if (d.equipment[k] === id) eq[k] = null
  return eq
}

/** Quanto a venda devolve: metade do preço, para baixo (p. 124). */
export const valorDaVenda = (item: ItemDoInventario) => Math.floor(item.cost * FRACAO_DA_VENDA)

/** Vende: tira da mochila (e do corpo) e soma metade do preço. */
export const vender = (d: DadosFu, id: string): Remendo<DadosFu> => {
  const item = itemPorId(d, id)
  if (!item) return {}
  return {
    equipment: desequipar(d, id),
    inventory: {
      zenit: Math.min(ZENIT_MAXIMO, d.inventory.zenit + valorDaVenda(item)),
      items: d.inventory.items.filter((i) => i.id !== id),
    },
  }
}

/** Remove sem dinheiro (perdido, dado, quebrado). */
export const remover = (d: DadosFu, id: string): Remendo<DadosFu> => ({
  equipment: desequipar(d, id),
  inventory: { items: d.inventory.items.filter((i) => i.id !== id) },
})

/** Troca campos do item (nome, custo, números, anotações). */
export const mudarItem = (
  d: DadosFu,
  id: string,
  mudanca: Partial<ItemDoInventario>,
): Remendo<DadosFu> => ({
  inventory: {
    items: d.inventory.items.map((i) => (i.id === id ? { ...i, ...mudanca } : i)),
  },
})

// ---------------------------------------------------------------- equipar

export type Espaco = Mao | 'armor' | 'accessory'

/** Os itens da mochila que cabem no espaço (marciais sem a classe vêm com o motivo). */
export function opcoesDoEspaco(d: DadosFu, espaco: Espaco) {
  return d.inventory.items
    .filter((i) => cabe(d, i, espaco))
    .map((i) => ({ item: i, motivo: podeEquipar(d, i) ? null : 'marcial: nenhuma classe libera' }))
}

/**
 * O item cabe no espaço: arma nas mãos (a de duas mãos só na principal, e ocupa as duas); escudo na
 * mão secundária (nas duas com Dual Shieldbearer); armadura e acessório nos espaços deles.
 */
function cabe(d: DadosFu, item: ItemDoInventario, espaco: Espaco) {
  if (espaco === 'armor') return item.kind === 'armor'
  if (espaco === 'accessory') return item.kind === 'accessory'
  if (item.kind === 'weapon') return espaco === 'mainHand' || !numerosDaArma(item)?.duasMaos
  if (item.kind === 'shield') return espaco === 'offHand' || slTotal(d, 'dual-shieldbearer') > 0
  return false
}

/**
 * Equipa (ou, com null, esvazia) o espaço. Um item só fica num espaço; a arma de duas mãos esvazia
 * a mão secundária, e equipar a secundária tira a arma de duas mãos da principal.
 */
export function equipar(d: DadosFu, espaco: Espaco, id: string | null): Remendo<DadosFu> {
  const eq: Remendo<DadosFu['equipment']> = id ? desequipar(d, id) : {}
  eq[espaco] = id
  const item = itemPorId(d, id)
  const duasMaos = (i: ItemDoInventario | undefined) => !!i && !!numerosDaArma(i)?.duasMaos
  if (espaco === 'mainHand' && duasMaos(item)) eq.offHand = null
  if (espaco === 'offHand' && id && duasMaos(itemPorId(d, d.equipment.mainHand))) eq.mainHand = null
  return { equipment: eq }
}

/** O espaço em que o item está (a arma de duas mãos responde "mainHand"). */
export const espacoDoItem = (d: DadosFu, id: string): Espaco | null =>
  (['mainHand', 'offHand', 'armor', 'accessory'] as const).find((k) => d.equipment[k] === id) ??
  null

// ---------------------------------------------------------------- IP

/**
 * Usar um item de IP (p. 104): gasta os IP e, na própria ficha, aplica o efeito (Elixir: +50 MP;
 * Remedy: +50 HP; Tonic: sem status). Em outra criatura (ou no Elemental Shard e na Magic Tent), só
 * gasta os IP: quem aplica é a ficha da outra criatura (ou o mestre).
 */
export function usarItemDeIp(d: DadosFu, item: ItemDeIp, emMim: boolean): Remendo<DadosFu> {
  const ip = perder(d, 'ip', item.ip)
  if (!emMim) return ip
  if (item.efeito === 'mp') return { ...ip, ...recuperar(d, 'mp', RECUPERACAO_DA_POCAO) }
  if (item.efeito === 'hp') return { ...ip, ...recuperar(d, 'hp', RECUPERACAO_DA_POCAO) }
  if (item.efeito === 'status')
    return {
      ...ip,
      statuses: Object.fromEntries(STATUS.map((s) => [s, false])) as Record<Status, boolean>,
    }
  return ip
}

/** Quantos IP faltam para o máximo. */
export const ipQueFalta = (d: DadosFu) => ipMaximo(d) - atualDa(d, 'ip')

/**
 * Recarregar IP (p. 125): 10 zenit por ponto, até o máximo e até onde o zenit dá. Cheio volta a
 * null (acompanha o máximo).
 */
export function recarregarIp(d: DadosFu, pontos: number): Remendo<DadosFu> {
  const p = Math.max(
    0,
    Math.min(pontos, ipQueFalta(d), Math.floor(d.inventory.zenit / ZENIT_POR_IP)),
  )
  return {
    inventory: { zenit: d.inventory.zenit - p * ZENIT_POR_IP },
    ...recuperar(d, 'ip', p),
  }
}
