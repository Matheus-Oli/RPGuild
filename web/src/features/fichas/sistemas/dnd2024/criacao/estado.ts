import type { ImagemNoForm } from '@/features/campanhas/imagens'
import type { OrigemDoConteudo } from '@/lib/api/conteudo'
import { ATRIBUTOS, type Atributo, type Tamanho } from '../dados'

/**
 * O estado do assistente de criação (seção 12.1): só na memória, sem rascunho no banco. A ficha
 * v2 sai dele em `montar.ts` ao confirmar o resumo.
 */

export type MetodoDosAtributos = 'standard' | 'pointBuy' | 'rolled'

/** Um dos 6 valores rolados pelo servidor (4d6, descarta o menor), com os dados. */
export interface ValorRolado {
  valor: number
  dados: { valor: number; descartado: boolean }[]
}

export interface EstadoDaCriacao {
  /**
   * O nível com que o personagem começa (1 a 20). A ficha é montada no nível 1; acima disso, o
   * "Subir de nível" abre em seguida, uma vez por nível (veja `NIVEL_ALVO_NA_NAVEGACAO`).
   */
  nivelInicial: number
  classe: string | null
  antecedente: string | null
  especie: { slug: string; origin: OrigemDoConteudo } | null
  subespecie: string | null
  /** Só quando a espécie permite dois tamanhos. */
  tamanho: Tamanho | null
  /** Aumentos do antecedente: +2/+1 ou +1/+1/+1, entre os 3 atributos dele. */
  modoDosAumentos: 'doisUm' | 'tresUns'
  mais2: Atributo | null
  mais1: Atributo | null
  /** Escolhas pela chave da 12.16 ("class:guerreiro:pericias"); as de magia também ficam aqui. */
  escolhas: Record<string, string[]>
  /** Os 2 idiomas além do Comum (slugs). */
  idiomas: string[]
  metodo: MetodoDosAtributos
  /** Arranjo padrão e compra de pontos: o valor base de cada atributo. */
  base: Record<Atributo, number | null>
  /** A classe da sugestão do arranjo padrão já aplicada (para não sobrescrever o que mudou). */
  sugestaoAplicada: string | null
  /** Rolagem: os 6 valores (uma vez só, travados) e qual vai em cada atributo (índice). */
  rolados: ValorRolado[] | null
  /** O mestre desligou a rolagem no meio do assistente: o passo Atributos avisa da volta ao arranjo padrão. */
  rolagemDesligada: boolean
  distribuicao: Record<Atributo, number | null>
  /** Opção de equipamento inicial ("A", "B", "C") da classe e do antecedente. */
  equipamentoDaClasse: string
  equipamentoDoAntecedente: string
  /** Item à escolha do equipamento ("class:3" → slug escolhido). */
  itensEscolhidos: Record<string, string>
  nome: string
  tendencia: string
  retrato: ImagemNoForm
  personalidade: {
    appearance: string
    personality: string
    allies: string
    enemies: string
    history: string
  }
}

const porAtributo = <T>(v: T) =>
  Object.fromEntries(ATRIBUTOS.map((a) => [a, v])) as Record<Atributo, T>

export const estadoInicial = (): EstadoDaCriacao => ({
  nivelInicial: 1,
  classe: null,
  antecedente: null,
  especie: null,
  subespecie: null,
  tamanho: null,
  modoDosAumentos: 'doisUm',
  mais2: null,
  mais1: null,
  escolhas: {},
  idiomas: [],
  metodo: 'standard',
  base: porAtributo(null),
  sugestaoAplicada: null,
  rolados: null,
  rolagemDesligada: false,
  distribuicao: porAtributo(null),
  equipamentoDaClasse: 'A',
  equipamentoDoAntecedente: 'A',
  itensEscolhidos: {},
  nome: '',
  tendencia: '',
  retrato: { tipo: 'removida' },
  personalidade: { appearance: '', personality: '', allies: '', enemies: '', history: '' },
})

/** Já tem algo escolhido (fechar pede confirmação). */
export const emAndamento = (e: EstadoDaCriacao) =>
  !!(e.classe || e.antecedente || e.especie || e.rolados || e.nome.trim())

/** Arranjo padrão (12.1). */
export const ARRANJO_PADRAO = [15, 14, 13, 12, 10, 8] as const

/** Compra de pontos: 27 pontos, valores de 8 a 15 antes dos aumentos (12.1). */
export const PONTOS_DA_COMPRA = 27
export const CUSTO_DA_COMPRA: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
}

/** Os 6 rolamentos de 4d6 descartando o menor, numa rolagem só (cada termo é um atributo). */
export const FORMULA_DOS_ATRIBUTOS = Array.from({ length: 6 }, () => '4d6kh3').join('+')

/** O valor base de cada atributo pelo método escolhido (null: ainda falta). */
export function baseDosAtributos(e: EstadoDaCriacao): Record<Atributo, number | null> {
  if (e.metodo !== 'rolled') return e.base
  return Object.fromEntries(
    ATRIBUTOS.map((a) => {
      const i = e.distribuicao[a]
      return [a, i === null || !e.rolados ? null : (e.rolados[i]?.valor ?? null)]
    }),
  ) as Record<Atributo, number | null>
}

/** Pontos gastos na compra (só os atributos já definidos). */
export const pontosGastos = (base: Record<Atributo, number | null>) =>
  ATRIBUTOS.reduce((t, a) => t + (base[a] === null ? 0 : (CUSTO_DA_COMPRA[base[a]] ?? 99)), 0)

/** Os aumentos do antecedente por atributo. */
export function aumentosDoAntecedente(
  e: EstadoDaCriacao,
  opcoes: readonly Atributo[] | undefined,
): Partial<Record<Atributo, number>> {
  if (!opcoes?.length) return {}
  if (e.modoDosAumentos === 'tresUns') return Object.fromEntries(opcoes.map((a) => [a, 1]))
  const r: Partial<Record<Atributo, number>> = {}
  if (e.mais2 && opcoes.includes(e.mais2)) r[e.mais2] = 2
  if (e.mais1 && opcoes.includes(e.mais1) && e.mais1 !== e.mais2) r[e.mais1] = 1
  return r
}

/** Nível máximo do personagem. */
export const NIVEL_MAXIMO = 20

/**
 * O `state` da navegação para a ficha recém-criada: o nível a alcançar pelo "Subir de nível"
 * (só quando o nível inicial é maior que 1).
 */
export interface NivelAlvoNaNavegacao {
  subirAteNivel: number
}
