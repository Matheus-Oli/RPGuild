import { novoId } from '../../../componentes/edicao'
import type { Remendo } from '../../../remendo'
import type { DadosFu, ItemDoInventario } from '../dados'
import { remover, ZENIT_MAXIMO } from '../inventario'
import { custoEmZenit } from './comercio'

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
  const custo = custoEmZenit(d, valorDoMaterial(novo))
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
 * As tabelas do gerador de Materiais (Atlas Natural Fantasy, pp. 78–81). Cada grupo tem as suas tabelas; o dado é o
 * tamanho da tabela (Natureza animal d10; Outra natureza d8 ou d12; Descritor elemental d6; Outros descritores d10).
 */
export interface TabelaDoGerador {
  id: string
  nome: string
  itens: readonly string[]
}

const tab = (id: string, nome: string, itens: string) => ({ id, nome, itens: itens.split(', ') })

export const NATUREZA_ANIMAL: readonly TabelaDoGerador[] = [
  tab(
    'arthropod',
    'Artrópodes',
    'Antena, Carapaça, Glândula, Chifre, Perna, Mandíbula, Pinça, Carapaça, Ferrão, Teia',
  ),
  tab(
    'mammal',
    'Mamíferos',
    'Garra, Crânio, Presa, Pele, Chifre, Costela, Cauda, Tendões, Vértebra, Bigodes',
  ),
  tab(
    'mollusk',
    'Moluscos',
    'Antena, Glândula, Membrana, Bolsa, Escama, Concha, Carapaça, Gosma, Ferrão, Tentáculo',
  ),
  tab(
    'bird',
    'Pássaros',
    'Osso, Crânio, Crista, Ovo, Pena, Membrana, Bolsa, Garra, Tendão, Barbela',
  ),
  tab(
    'fish',
    'Peixes',
    'Osso, Cartilagem, Crista, Ovas, Barbatana, Glândula, Bolsa, Escama, Espinha, Dente',
  ),
  tab(
    'reptile',
    'Répteis',
    'Osso, Garra, Crânio, Crista, Ovo, Presa, Glândula, Escama, Espinha, Cauda',
  ),
]

export const OUTRA_NATUREZA: readonly TabelaDoGerador[] = [
  tab(
    'fungal',
    'Fúngica',
    'Boleto, Maitake, Armillaria, Morácea, Mucilagem, Cogumelo, Cogumelo-ostra, Trufa',
  ),
  tab('incorporeal', 'Incorpórea', 'Cinzas, Bolhas, Essência, Gás, Miragem, Fumaça, Fio, Vapor'),
  tab('liquid', 'Líquida', 'Coágulo, Gota, Extrato, Fluido, Icor, Óleo, Reagente, Lodo'),
  tab(
    'artificial',
    'Artificial',
    'Corrente, Núcleo, Tecido, Engrenagem, Couro, Lente, Placa, Propulsor, Corda, Sucata, Mola, Válvula',
  ),
  tab(
    'botanical',
    'Botânica',
    'Alga, Casca, Baga, Espinheiro, Galho, Flor, Fruto, Folha, Musgo, Pétala, Raiz, Espinho',
  ),
  tab(
    'mineral',
    'Mineral',
    'Bloco, Carvão, Cristal, Poeira, Fragmento, Gema, Calcário, Rocha, Sal, Caco, Estela, Pedra',
  ),
]

export const DESCRITOR_ELEMENTAL: readonly TabelaDoGerador[] = [
  tab('water', 'Água', 'Azul, Coral, Submarino, Safra, Ralo, Molhado'),
  tab('air', 'Ar', 'Cerúleo, Seco, Esmeralda, Verde, Oco, Claro'),
  tab('fire', 'Fogo', 'Flamejante, Explosivo, Incendiário, Rubi, Escarlate, Ardente'),
  tab('ice', 'Gelo', 'Ártico, Celeste, Cristalino, Congelante, Gélido, Pálido'),
  tab('light', 'Luz', 'Etéreo, Opalescente, Real, Brilhante, Prateado, Transparente'),
  tab('bolt', 'Raio', 'Âmbar, Condutor, Eletrostático, Magnético, Trovejante, Amarelo'),
  tab('earth', 'Terra', 'Entalhado, Diamante, Fóssil, Ferro, Metal, Arenoso'),
  tab('dark', 'Trevas', 'Ametista, Astral, Incolor, Frágil, Arruinado, Espectral'),
  tab('poison', 'Veneno', 'Corrosivo, Infectado, Manchado, Listrado, Tóxico, Violeta'),
]

export const OUTROS_DESCRITORES: readonly TabelaDoGerador[] = [
  tab(
    'agility',
    'Agilidade e Precisão',
    'Elástico, Vítreo, Inflexível, Oleado, Polido, Fino, Afiado, Esguio, Escorregadio, Pequeno',
  ),
  tab(
    'damage',
    'Dano e Poder',
    'Inflado, Corrompido, Lascado, Colossal, Fermentado, Pesado, Monstruoso, Serrilhado, Afiado, Espesso',
  ),
  tab(
    'protection',
    'Proteção',
    'Antigo, Curvo, Endurecido, Sagrado, Real, Rústico, Emborrachado, Escamoso, Acetinado, Resistente',
  ),
  tab(
    'recovery',
    'Recuperação',
    'Aromático, Amargo, Sangrento, Fragrante, Fresco, Suculento, Purificador, Marcado, Suave, Doce',
  ),
  tab(
    'sabotage',
    'Sabotagem',
    'Amargo, Deslumbrante, Ecoante, Perturbador, Amaldiçoado, Torto, Irritante, Repugnante, Enferrujado, Grudento',
  ),
  tab(
    'support',
    'Suporte',
    'Entalhado, Feérico, Luminoso, Harmonioso, Iridescente, Sortudo, Mágico, Nobre, Macio, Aconchegante',
  ),
]

/** A tabela pelo id, num grupo. */
export const tabelaDoGerador = (grupo: readonly TabelaDoGerador[], id: string) =>
  grupo.find((t) => t.id === id) ?? grupo[0]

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
