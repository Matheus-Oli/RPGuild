import type { ImagemNoForm } from '@/features/campanhas/imagens'
import { novoId } from '../../../componentes/edicao'
import { arcanoDoCatalogo, arcanoParaAFicha } from '../arcanos'
import { classeDoCatalogo } from '../classes'
import { ATRIBUTOS, dadosIniciais, type Atributo, type Dado, type DadosFu } from '../dados'
import { equipamentoDoCatalogo } from '../equipamento'
import { feiticoDoCatalogo, feiticoParaAFicha } from '../feiticos'
import { montarArma } from '../atlas/armasPersonalizadas'
import { equipar, itemDoCatalogo } from '../inventario'
import { slTotal } from '../motor'
import { NIVEIS_DO_ATRIBUTO } from '../niveis'
import { aplicarRemendo } from '../../../remendo'
import type { ClassicoFu } from './classicos'

/**
 * O estado do assistente de criação do Fabula Ultima (livro básico, p. 156–175), só na memória até o
 * "Criar". O rascunho da ficha (`dados`) guarda as escolhas que os cards da ficha já sabem editar
 * (Traits, nível, classes, Heroic Skills, Bonds, feitiços, Arcanos, mochila e equipados); os dados
 * dos atributos, o zenit e o dinheiro rolado ficam à parte e entram na ficha em `montarFicha`.
 */

/** Os três perfis de atributo (p. 162). */
export const PERFIS = [
  { id: 'jack', nome: 'Pau pra toda obra', dados: [8, 8, 8, 8] },
  { id: 'average', nome: 'Mediano', dados: [10, 8, 8, 6] },
  { id: 'specialized', nome: 'Especializado', dados: [10, 10, 6, 6] },
] as const satisfies readonly { id: string; nome: string; dados: readonly Dado[] }[]
export type IdDoPerfil = (typeof PERFIS)[number]['id']

export const perfilDoId = (id: IdDoPerfil | null) => PERFIS.find((p) => p.id === id) ?? null

/** Zenit para o equipamento (p. 164): 500, e +50 por nível acima do 5. */
export const ZENIT_DA_CRIACAO = 500
export const ZENIT_POR_NIVEL_A_MAIS = 50
export const orcamento = (nivel: number) =>
  ZENIT_DA_CRIACAO + ZENIT_POR_NIVEL_A_MAIS * Math.max(0, nivel - 5)

/** O dinheiro inicial (p. 165): 2d6 × 10, rolado no servidor. */
export const FORMULA_DO_DINHEIRO = '2d6'
export const MULTIPLICADOR_DO_DINHEIRO = 10

export const NIVEL_MINIMO = 5
export const NIVEL_MAXIMO = 50
/** Fabula Points do personagem novo (p. 165). */
export const FABULA_POINTS_INICIAIS = 3

export interface EstadoDaCriacao {
  dados: DadosFu
  perfil: IdDoPerfil | null
  /** O dado de cada atributo, tirado do perfil (null = ainda não escolhido). */
  base: Record<Atributo, Dado | null>
  /** O atributo que sobe um tamanho nos níveis 20 e 40 (só os que o nível alcança contam). */
  subidas: (Atributo | null)[]
  /** Os dois d6 do dinheiro inicial, rolados no servidor (null = ainda não rolou). */
  dinheiro: number[] | null
  /** O Personagem Clássico usado como ponto de partida (id), ou null. */
  classico: string | null
  /** O que vai para as Anotações da ficha (ex.: os Gadgets do Tinkerer). */
  anotacoes: string
  nome: string
  retrato: ImagemNoForm
}

export const estadoInicial = (): EstadoDaCriacao => ({
  dados: dadosIniciais(),
  perfil: null,
  base: { dex: null, ins: null, mig: null, wlp: null },
  subidas: [],
  dinheiro: null,
  classico: null,
  anotacoes: '',
  nome: '',
  retrato: { tipo: 'removida' },
})

/** Quantos atributos sobem pelo nível escolhido (um no 20, outro no 40). */
export const subidasDevidas = (nivel: number) => NIVEIS_DO_ATRIBUTO.filter((n) => nivel >= n).length

/** Os dados do perfil que ainda não foram para nenhum atributo. */
export function dadosQueSobram(e: EstadoDaCriacao): Dado[] {
  const perfil = perfilDoId(e.perfil)
  if (!perfil) return []
  const sobra: Dado[] = [...perfil.dados]
  for (const a of ATRIBUTOS) {
    const i = e.base[a] == null ? -1 : sobra.indexOf(e.base[a])
    if (i >= 0) sobra.splice(i, 1)
  }
  return sobra
}

/** Os quatro atributos têm dado, e os dados são exatamente os do perfil. */
export function atributosCompletos(e: EstadoDaCriacao) {
  const perfil = perfilDoId(e.perfil)
  if (!perfil || ATRIBUTOS.some((a) => e.base[a] == null)) return false
  const usados = ATRIBUTOS.map((a) => e.base[a] as number).sort()
  return [...perfil.dados].sort().every((d, i) => d === usados[i])
}

const subir = (d: Dado): Dado => (d >= 12 ? 12 : ((d + 2) as Dado))

/** Os dados base com as subidas dos níveis 20 e 40 (atributo sem dado ainda: d8, só na prévia). */
export function atributosFinais(e: EstadoDaCriacao): Record<Atributo, Dado> {
  const finais = Object.fromEntries(ATRIBUTOS.map((a) => [a, e.base[a] ?? 8])) as Record<
    Atributo,
    Dado
  >
  for (const a of e.subidas.slice(0, subidasDevidas(e.dados.level)))
    if (a) finais[a] = subir(finais[a])
  return finais
}

/** O zenit gasto na mochila (o preço de cada item, comprado ou dado ao NPC). */
/** Na criação, cada hoplosfera custa 500 zenit do orçamento inicial (Atlas Techno Fantasy, p. 140). */
export const CUSTO_DA_HOPLOSFERA_NA_CRIACAO = 500

export const gasto = (d: DadosFu) =>
  d.inventory.items.reduce((s, i) => s + i.cost, 0) +
  d.technospheres.hoplospheres.length * CUSTO_DA_HOPLOSFERA_NA_CRIACAO

/** O que sobra do orçamento do equipamento (negativo só no NPC, que não tem a trava). */
export const sobra = (e: EstadoDaCriacao) => orcamento(e.dados.level) - gasto(e.dados)

/** O dinheiro inicial rolado (2d6 × 10), ou 0 antes de rolar. */
export const dinheiroRolado = (e: EstadoDaCriacao) =>
  (e.dinheiro ?? []).reduce((s, v) => s + v, 0) * MULTIPLICADOR_DO_DINHEIRO

/**
 * O rascunho como os cards o veem durante a criação: com os atributos de agora e, no zenit, o que
 * sobra do orçamento (o mestre não tem a trava: o zenit fica alto, e a compra não para nele).
 */
export function rascunhoNaTela(e: EstadoDaCriacao, mestre: boolean): DadosFu {
  return {
    ...e.dados,
    attributes: atributosFinais(e),
    inventory: {
      ...e.dados.inventory,
      zenit: mestre ? 99999999 : Math.max(0, sobra(e)),
    },
  }
}

/** A ficha pronta para o "Criar": tudo cheio, 3 Fabula Points e o zenit que sobrou + o rolado. */
export function montarFicha(e: EstadoDaCriacao): DadosFu {
  // Winds of Commerce na criação: começa com 2 Pontos de Comércio.
  const comercio =
    slTotal(e.dados, 'winds-of-commerce') > 0 && e.dados.commerce.points === 0
      ? { ...e.dados.commerce, points: 2 }
      : e.dados.commerce
  return {
    ...e.dados,
    commerce: comercio,
    kind: 'player',
    exp: 0,
    attributes: atributosFinais(e),
    fabulaPoints: FABULA_POINTS_INICIAIS,
    hp: { current: null },
    mp: { current: null },
    ip: { current: null },
    inventory: { ...e.dados.inventory, zenit: Math.max(0, sobra(e)) + dinheiroRolado(e) },
    arcana: { ...e.dados.arcana, summoned: null },
  }
}

/** Já há algo escolhido (para avisar antes de sair). */
export function emAndamento(e: EstadoDaCriacao) {
  const d = e.dados
  return (
    !!e.perfil ||
    !!e.classico ||
    !!e.nome.trim() ||
    e.retrato.tipo === 'nova' ||
    !!e.dinheiro ||
    d.level !== NIVEL_MINIMO ||
    Object.values(d.traits).some((t) => t.trim()) ||
    d.classes.length > 0 ||
    d.bonds.length > 0 ||
    d.inventory.items.length > 0
  )
}

/**
 * Preenche as escolhas com um Personagem Clássico (p. 172–175): perfil e dados, classes e Skills,
 * feitiços, Arcanos, itens (comprados e equipados) e as Anotações. Traits, nível, Bonds, nome e
 * retrato ficam como estão; o dinheiro rolado continua valendo.
 */
export function aplicarClassico(e: EstadoDaCriacao, c: ClassicoFu): EstadoDaCriacao {
  const usados = ATRIBUTOS.map((a) => c.atributos[a]).sort()
  const perfil =
    PERFIS.find((p) => [...p.dados].sort().every((d, i) => d === usados[i]))?.id ?? null
  const classes = c.classes.flatMap((k) => {
    const classe = classeDoCatalogo(k.classe)
    if (!classe) return []
    const skills = k.skills.map(([catalog, level]) => ({ catalog, level }))
    return [
      {
        id: novoId(),
        catalog: classe.id,
        name: classe.nome,
        level: skills.reduce((s, x) => s + x.level, 0),
        choice: null,
        skills,
      },
    ]
  })
  const spells = c.feiticos.flatMap((id) => {
    const x = feiticoDoCatalogo(id)
    return x ? [feiticoParaAFicha(x)] : []
  })
  const bound = c.arcanos.flatMap((id) => {
    const a = arcanoDoCatalogo(id)
    return a ? [arcanoParaAFicha(a)] : []
  })
  const itens = c.itens.flatMap((i) => {
    const doCatalogo = equipamentoDoCatalogo(i.id)
    return doCatalogo ? [{ item: itemDoCatalogo(doCatalogo), espaco: i.espaco }] : []
  })
  const personalizada = c.armaPersonalizada
    ? montarArma(c.armaPersonalizada.nome, [
        c.armaPersonalizada.spec,
        ...(c.armaPersonalizada.formas ?? []),
      ])
    : null
  let dados: DadosFu = {
    ...e.dados,
    classes,
    heroicSkills: [],
    spells,
    arcana: { bound, summoned: null },
    equipment: { mainHand: null, offHand: null, armor: null, accessory: null },
    inventory: {
      ...e.dados.inventory,
      items: [...itens.map((i) => i.item), ...(personalizada ?? [])],
    },
    learned: (c.aprendidos ?? []).map((a) => ({ id: novoId(), ...a })),
    gadgets: { alchemy: 0, infusions: 0, magitech: 0, magispheres: [], ...c.gadgets },
    garden: { ...e.dados.garden, known: c.jardim ?? [], planted: null, clock: 0 },
    vehicle: c.veiculo
      ? {
          ...e.dados.vehicle,
          frame: c.veiculo.estrutura,
          modules: c.veiculo.modulos.map((catalog) => ({
            id: novoId(),
            catalog,
            name: '',
            active: true,
            hand: null,
            option: '',
            rare: null,
            notes: '',
          })),
        }
      : { ...e.dados.vehicle, frame: null, modules: [] },
    technospheres: {
      ...e.dados.technospheres,
      mnemospheres: (c.mnemosferas ?? []).map((m) => ({
        id: novoId(),
        name: m.nome,
        classCatalog: m.classe,
        skills: m.skills.map(([catalog, level]) => ({ catalog, level })),
        heroic: null,
        notes: '',
      })),
      integrated: [],
      slots: {},
    },
  }
  for (const { item, espaco } of itens)
    if (espaco) dados = aplicarRemendo(dados, equipar(dados, espaco, item.id))
  if (personalizada) dados = aplicarRemendo(dados, equipar(dados, 'mainHand', personalizada[0].id))
  return {
    ...e,
    dados,
    perfil,
    base: { ...c.atributos },
    classico: c.id,
    anotacoes: c.anotacoes ?? '',
  }
}
