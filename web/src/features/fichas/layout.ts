import { ehObjeto } from './remendo'
import type { DefinicaoDeSistema, PosicaoDoCard } from './sistemas/tipos'

/** Colunas da grade do PC. */
export const COLUNAS = 12

/** Parte do PC: as posições do react-grid-layout e os cards recolhidos. */
export interface LayoutDoPC {
  items: PosicaoDoCard[]
  collapsed: string[]
}

/** Parte do celular: a ordem dos cards em cada aba e os recolhidos. */
export interface LayoutDoCelular {
  tabs: Record<string, string[]>
  collapsed: string[]
}

/**
 * O layout salvo na API (`PUT /api/characters/{id}/layout`), um por usuário e ficha. As duas
 * partes são independentes: mexer numa não mexe na outra, e cada uma pode faltar (= padrão).
 */
export interface LayoutSalvo {
  version: 1
  desktop?: LayoutDoPC
  mobile?: LayoutDoCelular
}

type Definicao = Pick<DefinicaoDeSistema<unknown>, 'cards' | 'layoutPadrao' | 'abas'>

const ehInteiro = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v)
const textos = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []

/** Lê o que veio da API; qualquer coisa fora do formato conta como "sem layout". */
export function lerLayoutSalvo(bruto: unknown): LayoutSalvo {
  const salvo: LayoutSalvo = { version: 1 }
  if (!ehObjeto(bruto)) return salvo
  const { desktop, mobile } = bruto
  if (ehObjeto(desktop) && Array.isArray(desktop.items)) {
    salvo.desktop = {
      items: desktop.items.filter(
        (p): p is PosicaoDoCard =>
          ehObjeto(p) &&
          typeof p.i === 'string' &&
          ehInteiro(p.x) &&
          ehInteiro(p.y) &&
          ehInteiro(p.w) &&
          ehInteiro(p.h),
      ),
      collapsed: textos(desktop.collapsed),
    }
  }
  if (ehObjeto(mobile) && ehObjeto(mobile.tabs)) {
    salvo.mobile = {
      tabs: Object.fromEntries(Object.entries(mobile.tabs).map(([aba, ids]) => [aba, textos(ids)])),
      collapsed: textos(mobile.collapsed),
    }
  }
  return salvo
}

/**
 * As posições do PC: o que foi salvo, só com os cards que a definição ainda tem e dentro do
 * tamanho mínimo; card novo entra na posição padrão (o react-grid-layout empurra os outros).
 */
export function posicoesDoPC(def: Definicao, salvo?: LayoutDoPC): PosicaoDoCard[] {
  return def.cards.map((card) => {
    const padrao = def.layoutPadrao.find((p) => p.i === card.id) ?? {
      i: card.id,
      x: 0,
      y: Infinity,
      w: card.minimo.w,
      h: card.minimo.h,
    }
    const p = salvo?.items.find((s) => s.i === card.id) ?? padrao
    const w = Math.min(COLUNAS, Math.max(card.minimo.w, p.w))
    return {
      i: card.id,
      x: Math.min(Math.max(0, p.x), COLUNAS - w),
      y: Math.max(0, p.y),
      w,
      h: Math.max(card.minimo.h, p.h),
    }
  })
}

/** Abaixo desta largura (px) a grade do PC usa `posicoesEstreitas`: tela de 1024 com o painel aberto. */
export const LARGURA_ESTREITA = 760

/**
 * As mesmas posições em duas colunas iguais, para quando a grade fica estreita demais: um card de 3
 * colunas teria 150 px e o texto dele não caberia. Só muda o que aparece; o layout salvo fica igual.
 */
export function posicoesEstreitas(posicoes: PosicaoDoCard[]): PosicaoDoCard[] {
  const meia = COLUNAS / 2
  const fim = [0, 0]
  return [...posicoes]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((p) => {
      const coluna = p.x + p.w / 2 <= meia ? 0 : 1
      const y = fim[coluna]
      fim[coluna] += p.h
      return { ...p, x: coluna * meia, y, w: meia }
    })
}

/** A ordem dos cards de cada aba: a salva, sem os que saíram, e os novos no fim. */
export function ordemDasAbas(def: Definicao, salvo?: LayoutDoCelular): Record<string, string[]> {
  return Object.fromEntries(
    def.abas.map((aba) => {
      const salvos = (salvo?.tabs[aba.id] ?? []).filter((id) => aba.cards.includes(id))
      const unicos = [...new Set(salvos)]
      return [aba.id, [...unicos, ...aba.cards.filter((id) => !unicos.includes(id))]]
    }),
  )
}

/** Os recolhidos que ainda existem (e podem ser recolhidos). */
export function recolhidosValidos(def: Definicao, ids: string[] = []): string[] {
  return ids.filter((id) => def.cards.some((c) => c.id === id && c.recolhivel))
}

/** Os cards que podem ser recolhidos (o "Minimizar tudo" mexe só neles). */
const idsRecolhiveis = (def: Definicao) => def.cards.filter((c) => c.recolhivel).map((c) => c.id)

/** Tem card recolhível aberto: o botão é "Minimizar tudo"; senão, "Expandir tudo". */
export function temCardAberto(def: Definicao, recolhidos: string[] = []): boolean {
  const fechados = recolhidosValidos(def, recolhidos)
  return idsRecolhiveis(def).some((id) => !fechados.includes(id))
}

/**
 * O layout do PC com todos os cards recolhidos (ou todos abertos). As posições ficam como estão: o
 * recolhido guarda a altura de aberto, então expandir devolve cada card ao tamanho que tinha.
 */
export function recolherTudoNoPC(
  def: Definicao,
  recolher: boolean,
  salvo?: LayoutDoPC,
): LayoutDoPC {
  return { items: posicoesDoPC(def, salvo), collapsed: recolher ? idsRecolhiveis(def) : [] }
}

/** O layout do celular com todos os cards (de todas as abas) recolhidos ou abertos. */
export function recolherTudoNoCelular(
  def: Definicao,
  recolher: boolean,
  salvo?: LayoutDoCelular,
): LayoutDoCelular {
  return { tabs: ordemDasAbas(def, salvo), collapsed: recolher ? idsRecolhiveis(def) : [] }
}
