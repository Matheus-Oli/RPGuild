import type { ComponentType } from 'react'
import type { Criacao, CriacaoSalva, ParteDaCriacao, TipoDeCriacao } from '@/lib/api/homebrew'

/** O que a seção Homebrew sabe de cada tipo de criação; cada sistema tem a sua lista. */
export interface TipoDoSistema {
  tipo: TipoDeCriacao
  textos: {
    plural: string
    novo: string
    editar: string
    exemplo: string
    vazio: string
    comoUsar: string
  }
  formulario: Formulario<object>
  /** O que o cartão mostra. */
  resumir: (c: Criacao) => Resumo
  /** O jogador é que escolhe, ao criar ou subir de nível (não tem "Dar para…"). */
  soNaCriacao?: boolean
  /** O que entra na ficha no "Dar para…" (no Call of Cthulhu, a API já sabe). */
  partes?: (c: Criacao) => ParteDaCriacao[]
  /** Criar a partir do catálogo do sistema: o botão ao lado do "Novo…". */
  DoCatalogo?: ComponentType<{
    aberto: boolean
    onFechar: () => void
    aoCriar: (c: CriacaoSalva) => void
  }>
}

export interface Resumo {
  /** Os números, cada um num quadrinho. */
  numeros: string[]
  texto?: string
  /** O resto do que foi preenchido, que só aparece com a criação aberta inteira. */
  mais?: { nome: string; texto: string }[]
  /** O texto comprido (os poderes da classe), que o cartão mostra só quando abrem. */
  detalhes?: { titulo: string; itens: { nome: string; texto: string }[] }
}

/** Os números de um cartão, sem os que não se aplicam. */
export const soTextos = (partes: (string | false | null | undefined)[]) =>
  partes.filter((x): x is string => typeof x === 'string' && x !== '')

/** Os erros do formulário, pelo nome do campo. */
export type Erros = Record<string, string | undefined>

/** Como um tipo é preenchido: o estado do formulário é só texto e escolhas; `montar` faz o `data`. */
export interface Formulario<F> {
  /** O formulário vazio ou o da criação que está sendo editada. */
  ler(data: Record<string, unknown> | null): F
  validar(f: F): Erros
  montar(f: F, criacoes: Criacao[]): Record<string, unknown>
  Campos(p: PropsDosCampos<F>): React.ReactNode
}

export interface PropsDosCampos<F> {
  id: string
  f: F
  mudar(r: Partial<F>): void
  erros: Erros
  /** Todas as criações da campanha ou da oficina (a arma usa as perícias, o antecedente usa os talentos). */
  criacoes: Criacao[]
}
