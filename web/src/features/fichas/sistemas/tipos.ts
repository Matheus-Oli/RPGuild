import type { LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import type { Remendo } from '../remendo'

/** Posição de um card na grade de 12 colunas do PC (formato do react-grid-layout). */
export interface PosicaoDoCard {
  i: string
  x: number
  y: number
  w: number
  h: number
}

/** Um card da ficha. A página só monta a moldura; o conteúdo é do sistema. */
export interface DefinicaoDeCard {
  id: string
  titulo: string
  /** Texto do "i" ao lado do título, para quem nunca jogou. */
  dica: string
  icone: LucideIcon
  Componente: ComponentType
  /** Algo pequeno no cabeçalho, antes do botão de recolher (ex.: a carga do inventário). */
  NoCabecalho?: ComponentType
  /** Tamanho mínimo na grade do PC, em colunas e linhas. */
  minimo: { w: number; h: number }
  recolhivel: boolean
  /** O `data-tour` do card, para o passo do tour que o destaca (só na grade do PC). */
  tour?: string
}

/** Aba do celular: cada uma mostra os seus cards numa coluna. */
export interface AbaDoCelular {
  id: string
  rotulo: string
  cards: string[]
}

/** Campos do "Editar personagem" além do nome, num rascunho que só vale ao salvar. */
export interface PropsDoEditarPersonagem<D> {
  /** O rascunho (dados da ficha com as mudanças ainda não salvas). */
  dados: D
  /** Os dados de antes de abrir o modal. */
  original: D
  /** Está criando a ficha (o "Nova ficha"), não editando. */
  criando?: boolean
  aoMudar: (remendo: Remendo<D>) => void
}

/**
 * Tudo o que é de um sistema de jogo (`features/fichas/sistemas/<slug>/`). A página da ficha é
 * genérica: ela só conhece esta definição, escolhida pelo sistema da campanha (`registro.ts`).
 */
export interface DefinicaoDeSistema<D, C = unknown> {
  /** O mesmo `system.slug` da API. */
  slug: string
  nome: string
  /** Versão atual do `data` (o campo `version` gravado na ficha). */
  versao: number
  /**
   * Lê o `data` da API: migra versões antigas e preenche o que falta com os padrões. Nunca
   * quebra: valor inválido vira o padrão (e o que veio continua gravado até ser editado).
   */
  lerDados: (bruto: unknown) => D
  /** O `data` de uma ficha nova (usado pelo "Nova ficha"). */
  dadosIniciais: () => D
  cards: DefinicaoDeCard[]
  layoutPadrao: PosicaoDoCard[]
  abas: AbaDoCelular[]
  /** O topo fixo do celular (retrato e nome ficam com a página). */
  TopoDoCelular: ComponentType
  /** A linha abaixo do nome no cabeçalho (ex.: "Elfo · Patrulheiro 5"). */
  resumo: (dados: D) => string
  CamposDoPersonagem?: ComponentType<PropsDoEditarPersonagem<D>>
  /** As contas do sistema (funções puras). */
  calculos: C
  /** Os textos dos "i", por termo. */
  dicas: Record<string, string>
}
