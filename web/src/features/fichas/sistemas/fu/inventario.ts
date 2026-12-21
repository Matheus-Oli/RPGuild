import type { Remendo } from '../../remendo'
import { novoId } from '../../componentes/edicao'
import { descansar } from './conflito'
import {
  numerosVazios,
  type DadosFu,
  type ItemDoInventario,
  type QualityDoItem,
  type Status,
  type TipoDeItem,
  STATUS,
} from './dados'
import {
  equipamentoDoCatalogo,
  FRACAO_DA_VENDA,
  RECUPERACAO_DA_POCAO,
  ZENIT_POR_IP,
  type EquipamentoDoCatalogo,
  type ItemDeIp,
} from './equipamento'
import { itemPorId, numerosDaArma, podeEquipar, slTotal, type Mao } from './motor'
import { CUSTO_MAXIMO_DA_ENCOMENDA, qualityDoCatalogo } from './qualidades'
import { numerosDoCatalogo, podeEncomendar } from './raros'
import { atualDa, ipMaximo, perder, recuperar, temDosagemPrecisa } from './regras'
import { custoEmZenit } from './natural/comercio'

/**
 * Zenit, mochila, equipar e os itens de IP (livro básico, p. 104 e 122–133). Funções puras que
 * devolvem o remendo do `data` (ou o motivo de não dar).
 */

export const ZENIT_MAXIMO = 99999999

/** Um item novo do catálogo, com o nome do livro (dá para renomear depois, p. 165). */
export const itemDoCatalogo = (e: EquipamentoDoCatalogo): ItemDoInventario => ({
  id: novoId(),
  catalog: e.id,
  kind: e.tipo,
  name: e.nome,
  cost: e.custo,
  qualities: '',
  notes: '',
  stats: numerosVazios(),
  rare: null,
  custom: null,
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
  rare: null,
  custom: null,
})

/** Por que não dá para comprar (null = dá): falta zenit ou é marcial sem a classe (p. 164). */
export function motivoParaNaoComprar(d: DadosFu, e: EquipamentoDoCatalogo): string | null {
  if (!podeEquipar(d, itemDoCatalogo(e))) return 'item marcial: nenhuma classe sua libera'
  const custo = custoEmZenit(d, e.custo)
  if (d.inventory.zenit < custo) return `faltam ${custo - d.inventory.zenit} zênites`
  return null
}

/** Compra: desconta o custo e põe na mochila. */
export const comprar = (d: DadosFu, e: EquipamentoDoCatalogo): Remendo<DadosFu> => ({
  inventory: {
    zenit: d.inventory.zenit - custoEmZenit(d, e.custo),
    items: [...d.inventory.items, itemDoCatalogo(e)],
  },
})

/** Adiciona sem custo (loot, presente): do catálogo, ou um item livre. */
export const adicionar = (
  d: DadosFu,
  e: EquipamentoDoCatalogo | ItemDoInventario,
): Remendo<DadosFu> => ({
  inventory: { items: [...d.inventory.items, 'tipo' in e ? itemDoCatalogo(e) : e] },
})

/** Por que não dá para comprar o item pronto (Rare Item): marcial sem a classe ou falta zenit. */
export function motivoParaNaoComprarItem(d: DadosFu, item: ItemDoInventario): string | null {
  if (!podeEquipar(d, item)) return 'item marcial: nenhuma classe sua libera'
  const custo = custoEmZenit(d, item.cost)
  if (d.inventory.zenit < custo) return `faltam ${custo - d.inventory.zenit} zênites`
  return null
}

/** Compra um item pronto (Rare Item): desconta o custo dele e põe na mochila. */
export const comprarItem = (d: DadosFu, item: ItemDoInventario): Remendo<DadosFu> => ({
  inventory: {
    zenit: d.inventory.zenit - custoEmZenit(d, item.cost),
    items: [...d.inventory.items, item],
  },
})

// ---------------------------------------------------------------- encomendar Quality (p. 267)

/**
 * Por que a encomenda não dá (null = dá): só arma, armadura ou escudo do catálogo (ou um Rare Item
 * desses tipos), Quality da lista padrão do tipo, de até 1.000 zenit, diferente da atual, e o zenit
 * para pagar o custo dela.
 */
export function motivoParaNaoEncomendar(
  d: DadosFu,
  item: ItemDoInventario,
  quality: QualityDoItem,
): string | null {
  const q = qualityDoCatalogo(quality.catalog)
  if (!podeEncomendar(item)) return 'só arma, armadura ou escudo'
  if (!q || !q.itens.includes(item.kind as 'weapon' | 'armor' | 'shield'))
    return 'Característica fora da lista padrão deste tipo de item'
  if (q.custo > CUSTO_MAXIMO_DA_ENCOMENDA)
    return `só características de até ${CUSTO_MAXIMO_DA_ENCOMENDA} zênites`
  const atual = item.rare?.quality
  if (atual?.catalog === quality.catalog && atual.option === quality.option)
    return 'o item já tem esta característica'
  const custo = custoEmZenit(d, q.custo)
  if (d.inventory.zenit < custo) return `faltam ${custo - d.inventory.zenit} zênites`
  return null
}

/**
 * Encomenda a Quality (p. 267): paga o custo dela e o item vira Rare Item (os números do catálogo
 * passam para `stats`). Troca a Quality que ele tinha; o valor do item sobe pela Quality nova e
 * desce pela antiga.
 */
export function encomendarQuality(
  d: DadosFu,
  id: string,
  quality: QualityDoItem,
): Remendo<DadosFu> {
  const item = itemPorId(d, id)
  if (!item || motivoParaNaoEncomendar(d, item, quality)) return {}
  const base = equipamentoDoCatalogo(item.catalog)
  const antiga = item.rare?.quality?.cost ?? 0
  const novo: ItemDoInventario = {
    ...item,
    catalog: null,
    stats: base ? numerosDoCatalogo(base) : item.stats,
    cost: Math.max(0, item.cost - antiga) + quality.cost,
    rare: {
      base: base?.id ?? item.rare?.base ?? null,
      example: item.rare?.example ?? null,
      quality,
    },
  }
  return {
    inventory: {
      zenit: d.inventory.zenit - custoEmZenit(d, quality.cost),
      items: d.inventory.items.map((i) => (i.id === id ? novo : i)),
    },
  }
}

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
export function opcoesDoEspaco(d: DadosFu, espaco: Espaco, restrito = false) {
  return d.inventory.items
    .filter((i) => cabe(d, i, espaco))
    .map((i) => ({
      item: i,
      motivo:
        restrito && ((i.kind === 'weapon' && !i.custom) || i.kind === 'shield')
          ? 'Tecnosferas: só arma personalizada, armadura ou acessório'
          : podeEquipar(d, i)
            ? null
            : 'marcial: nenhuma classe libera',
    }))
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
 * Remedy: +50 HP; Tonic: sem status; Magic Tent: descansa, passo 9). Em outra criatura (ou no
 * Elemental Shard, ou na Magic Tent armada para os outros), só gasta os IP: quem aplica é a ficha da
 * outra criatura (ou o mestre).
 */
export function usarItemDeIp(
  d: DadosFu,
  item: ItemDeIp,
  emMim: boolean,
  estoque = false,
): Remendo<DadosFu> {
  // Personal Stock: 1 Ponto de Comércio no lugar dos IP.
  const ip: Remendo<DadosFu> =
    estoque && podeUsarEstoquePessoal(d, item.ip)
      ? { commerce: { points: d.commerce.points - 1 } }
      : perder(d, 'ip', item.ip)
  if (!emMim) return ip
  if (item.efeito === 'mp')
    return { ...ip, ...recuperar(d, 'mp', RECUPERACAO_DA_POCAO, undefined, temDosagemPrecisa(d)) }
  if (item.efeito === 'hp')
    return { ...ip, ...recuperar(d, 'hp', RECUPERACAO_DA_POCAO, undefined, temDosagemPrecisa(d)) }
  if (item.efeito === 'descanso') return { ...descansar(d), ...ip }
  if (item.efeito === 'status')
    return {
      ...ip,
      statuses: Object.fromEntries(STATUS.map((s) => [s, false])) as Record<Status, boolean>,
    }
  return ip
}

/**
 * Personal Stock (Merchant, Atlas Natural Fantasy): quem gasta NP + 2 IP ou menos pode ignorar o custo
 * com 1 Ponto de Comércio do Merchant.
 */
export const podeUsarEstoquePessoal = (d: DadosFu, custoEmIp: number) => {
  const np = slTotal(d, 'personal-stock')
  return np > 0 && custoEmIp <= np + 2 && d.commerce.points >= 1
}

/** O zenit de cada IP na recarga, com a prosperidade do povoado atual. */
export const zenitPorIp = (d: DadosFu) => custoEmZenit(d, ZENIT_POR_IP)

/** Quantos IP faltam para o máximo. */
export const ipQueFalta = (d: DadosFu) => ipMaximo(d) - atualDa(d, 'ip')

/**
 * Recarregar IP (p. 125): 10 zenit por ponto, até o máximo e até onde o zenit dá. Cheio volta a
 * null (acompanha o máximo).
 */
export function recarregarIp(d: DadosFu, pontos: number): Remendo<DadosFu> {
  const p = Math.max(
    0,
    Math.min(pontos, ipQueFalta(d), Math.floor(d.inventory.zenit / Math.max(1, zenitPorIp(d)))),
  )
  return {
    inventory: { zenit: d.inventory.zenit - custoEmZenit(d, p * ZENIT_POR_IP) },
    ...recuperar(d, 'ip', p),
  }
}
