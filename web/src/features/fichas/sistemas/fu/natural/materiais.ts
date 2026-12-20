import { novoId } from '../../../componentes/edicao'
import type { Remendo } from '../../../remendo'
import type { DadosFu, ItemDoInventario } from '../dados'
import { remover, ZENIT_MAXIMO } from '../inventario'

/**
 * Materiais e fabricação (Atlas Natural Fantasy, regra opcional da mesa "fu.materials"). Funções puras sobre o
 * `data`. O estoque da campanha e a aprovação das fabricações ficam na API; aqui só o que a ficha faz sozinha.
 */

export type MaterialDaFicha = DadosFu['materials'][number]

/** O valor de um Material vai de 500 a 3.000 zenit (fora disso só avisa). */
export const VALOR_MINIMO = 500
export const VALOR_MAXIMO = 3000
export const MAXIMO_DE_TIPOS = 60
export const MAXIMO_POR_TIPO = 999

/** O esboço custa até 60 × o maior nível dos PJs (acima disso só avisa). */
export const CUSTO_POR_NIVEL = 60
/** "Criar material": o valor vai até nível × 30 zenit. */
export const CRIAR_POR_NIVEL = 30
/** O artesão NPC cobra 10% do custo em zenit. */
export const TAXA_DO_ARTESAO = 0.1
/** Vender um material devolve metade do valor. */
export const FRACAO_DA_VENDA = 0.5

export const zenit = (n: number) => `${n.toLocaleString('pt-BR')} z`

/** O aviso (não bloqueio) de um valor fora da faixa do livro. */
export const avisoDoValor = (valor: number) =>
  valor < VALOR_MINIMO || valor > VALOR_MAXIMO
    ? `O livro pede materiais de ${zenit(VALOR_MINIMO)} a ${zenit(VALOR_MAXIMO)}.`
    : null

export const materialVazio = (): MaterialDaFicha => ({
  id: novoId(),
  name: '',
  value: VALOR_MINIMO,
  qty: 1,
  note: '',
})

/** O valor de várias unidades (valor × quantidade). */
export const valorDoMaterial = (m: Pick<MaterialDaFicha, 'value' | 'qty'>) => m.value * m.qty

/** O maior nível do grupo: o campo da ficha ou, sem ele, o nível do PJ. */
export const maiorNivelDoGrupo = (d: DadosFu) => d.crafting.groupLevel ?? d.level

/** O teto de custo do esboço (acima só avisa). */
export const tetoDoEsboco = (d: DadosFu) => CUSTO_POR_NIVEL * maiorNivelDoGrupo(d)

/** O teto do valor de um "Criar material". */
export const tetoParaCriar = (d: DadosFu) => CRIAR_POR_NIVEL * d.level

/** O que o artesão NPC cobra (10% do custo, para cima); os outros não cobram. */
export const taxaDoArtesao = (tipo: Artesao, custo: number) =>
  tipo === 'npc' ? Math.ceil(custo * TAXA_DO_ARTESAO) : 0

export type Artesao = 'npc' | 'artifact' | 'pc'

export const ARTESAOS: { id: Artesao; nome: string; dica: string }[] = [
  { id: 'npc', nome: 'Artesão NPC', dica: 'Cobra 10% do custo do esboço, em zenit.' },
  { id: 'artifact', nome: 'Artefato', dica: 'Um artefato que fabrica, sem custo.' },
  {
    id: 'pc',
    nome: 'PJ inventor ou com ofício',
    dica: 'Um PJ inventor (Tinkerer) ou com um ofício que sirva; sem custo.',
  },
]

/** Soma ao material de mesmo nome e valor, ou cria um (a lista vai até 60 tipos e 999 unidades cada). */
export function somarMaterial(
  d: DadosFu,
  novo: Omit<MaterialDaFicha, 'id'>,
): Remendo<DadosFu> | string {
  const nome = novo.name.trim() || 'Material'
  const igual = d.materials.find(
    (m) => m.name.trim().toLowerCase() === nome.toLowerCase() && m.value === novo.value,
  )
  if (igual) {
    if (igual.qty + novo.qty > MAXIMO_POR_TIPO)
      return `No máximo ${MAXIMO_POR_TIPO} unidades por material.`
    return {
      materials: d.materials.map((m) => (m.id === igual.id ? { ...m, qty: m.qty + novo.qty } : m)),
    }
  }
  if (d.materials.length >= MAXIMO_DE_TIPOS)
    return `A ficha já tem ${MAXIMO_DE_TIPOS} tipos de material.`
  return { materials: [...d.materials, { id: novoId(), ...novo, name: nome }] }
}

/** Compra pelo valor cheio: desconta o zenit e soma o material. */
export function comprarMaterial(
  d: DadosFu,
  novo: Omit<MaterialDaFicha, 'id'>,
): Remendo<DadosFu> | string {
  const custo = valorDoMaterial(novo)
  if (custo > d.inventory.zenit) return `Faltam ${zenit(custo - d.inventory.zenit)}.`
  const r = somarMaterial(d, novo)
  if (typeof r === 'string') return r
  return { ...r, inventory: { zenit: d.inventory.zenit - custo } }
}

/** A venda de n unidades: metade do valor, para baixo, por unidade. */
export const valorDaVendaDoMaterial = (m: MaterialDaFicha, qty: number) =>
  Math.floor(m.value * FRACAO_DA_VENDA) * qty

/** Vende unidades: tira do material e soma metade do valor ao zenit. */
export function venderMaterial(d: DadosFu, id: string, qty: number): Remendo<DadosFu> | string {
  const m = d.materials.find((x) => x.id === id)
  if (!m || qty < 1 || qty > m.qty) return 'Não há essa quantidade.'
  return {
    materials: tirarDaLista(d.materials, id, qty),
    inventory: {
      zenit: Math.min(ZENIT_MAXIMO, d.inventory.zenit + valorDaVendaDoMaterial(m, qty)),
    },
  }
}

/** A lista sem n unidades de um material (some da lista se zerar). */
export const tirarDaLista = (lista: MaterialDaFicha[], id: string, qty: number) =>
  lista.flatMap((m) => (m.id !== id ? [m] : m.qty - qty > 0 ? [{ ...m, qty: m.qty - qty }] : []))

/** O que a ficha usa de cada material (id → unidades) vira o remendo que os tira. */
export const usarMateriais = (d: DadosFu, usos: Record<string, number>): Remendo<DadosFu> => ({
  materials: Object.entries(usos).reduce((l, [id, qty]) => tirarDaLista(l, id, qty), d.materials),
})

/** O valor total do que será usado (valor × unidades, por inteiro). */
export const valorDosUsos = (d: DadosFu, usos: Record<string, number>) =>
  d.materials.reduce((s, m) => s + m.value * Math.min(usos[m.id] ?? 0, m.qty), 0)

/** Destruir um item: ele sai da mochila e vira um material de valor igual ao custo dele. */
export function destruirItem(d: DadosFu, id: string): Remendo<DadosFu> | string {
  const item: ItemDoInventario | undefined = d.inventory.items.find((i) => i.id === id)
  if (!item) return 'Item não encontrado.'
  const material = somarMaterial(d, {
    name: `Material de ${item.name.trim() || 'item'}`,
    value: Math.max(0, item.cost),
    qty: 1,
    note: 'Item destruído.',
  })
  if (typeof material === 'string') return material
  const tirado = remover(d, id)
  return { ...tirado, ...material }
}

/** Criar material: o valor vai até nível × 30 zenit. Por que não dá (null = dá). */
export const motivoParaNaoCriar = (d: DadosFu, valor: number): string | null =>
  valor > tetoParaCriar(d) ? `No seu nível o teto é ${zenit(tetoParaCriar(d))}.` : null

// ---------------------------------------------------------------- gerador de Materiais

/**
 * As tabelas do gerador de Materiais, em palavras soltas. Natureza animal e Outra natureza rolam d10; o Descritor
 * elemental, d6; os Outros descritores, d10. As listas são do projeto (não o texto exato do Atlas): a mesa troca o
 * nome que sair.
 */
export const NATUREZA_ANIMAL = [
  'Garra',
  'Presa',
  'Escama',
  'Pena',
  'Couro',
  'Chifre',
  'Osso',
  'Casco',
  'Pelo',
  'Carapaça',
] as const

export const OUTRA_NATUREZA = [
  'Raiz',
  'Folha',
  'Pétala',
  'Resina',
  'Cristal',
  'Pedra',
  'Minério',
  'Fungo',
  'Seiva',
  'Musgo',
] as const

export const DESCRITOR_ELEMENTAL = [
  'Flamejante',
  'Gélido',
  'Ventoso',
  'Elétrico',
  'Rochoso',
  'Venenoso',
] as const

export const OUTROS_DESCRITORES = [
  'Brilhante',
  'Antigo',
  'Raro',
  'Pesado',
  'Leve',
  'Maleável',
  'Resistente',
  'Cintilante',
  'Sussurrante',
  'Etéreo',
] as const

export type NaturezaDoMaterial = 'animal' | 'other'

export interface PedidoDoGerador {
  natureza: NaturezaDoMaterial
  elemental: boolean
  outro: boolean
}

export interface ResultadoDoGerador {
  natureza: string
  elemental: string | null
  outro: string | null
}

/** A palavra de uma tabela para o resultado do dado (1 a n). */
export const palavraDaTabela = (tabela: readonly string[], dado: number) =>
  tabela[Math.min(Math.max(dado, 1), tabela.length) - 1]

/** O nome sugerido: a natureza e os descritores, em palavras soltas ("Garra Flamejante Antiga"). */
export const nomeSugerido = (r: ResultadoDoGerador) =>
  [r.natureza, r.elemental, r.outro].filter(Boolean).join(' ')
