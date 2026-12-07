import type { Ref } from '@/lib/api/conteudo'
import type { Atributo } from '../dados'

/**
 * O estado do "Subir de nível" (12.2): só na memória; a ficha só muda ao confirmar o resumo
 * (`montar.ts`). Guarda só o que entra neste nível.
 */

export interface EstadoDoNivel {
  /** A classe que ganha o nível: uma das atuais ou uma nova (multiclasse). */
  classe: Ref | null
  /** PV do nível: o fixo da classe ou o dado rolado pelo servidor (12.2). */
  pv: 'fixo' | 'rolado'
  /** O resultado do dado rolado (sem a CON). */
  rolado: number | null
  /** A subclasse escolhida neste nível (no `subclassLevel` da classe). */
  subclasse: string | null
  /** Só os valores novos, pela chave da 12.16 (o que já está na ficha não entra). */
  escolhas: Record<string, string[]>
  /**
   * Os aumentos de atributo de cada talento escolhido, pela chave `<chave da escolha>:<talento>`:
   * uma lista de "+1" (Aumento no Valor de Atributo: dois; `[a, a]` é +2 num atributo só).
   */
  aumentos: Record<string, Atributo[]>
}

export const estadoInicial = (classe: Ref | null): EstadoDoNivel => ({
  classe,
  pv: 'fixo',
  rolado: null,
  subclasse: null,
  escolhas: {},
  aumentos: {},
})

/** Já tem algo escolhido além da classe (fechar pede confirmação). */
export const emAndamento = (e: EstadoDoNivel) =>
  e.rolado !== null ||
  !!e.subclasse ||
  Object.values(e.escolhas).some((v) => v.length > 0) ||
  Object.values(e.aumentos).some((v) => v.length > 0)

/** A chave dos aumentos de um talento escolhido. */
export const chaveDoAumento = (chaveDaEscolha: string, talento: string) =>
  `${chaveDaEscolha}:${talento}`
