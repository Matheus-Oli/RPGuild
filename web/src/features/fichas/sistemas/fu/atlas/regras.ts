import type { DadosFu, TipoAprendido } from '../dados'
import { slTotal } from '../motor'

/**
 * Quantas Danças, Símbolos, escalas e tons o personagem pode ter (Atlas High Fantasy): Dance dá uma
 * Dança por SL; Symbolism, dois símbolos por SL; Magichant, os três volumes e uma escala e um tom
 * no primeiro nível e mais uma escala ou um tom a cada nível seguinte.
 */
export function limiteAprendido(d: DadosFu, tipo: TipoAprendido): number {
  if (tipo === 'dance') return slTotal(d, 'dance')
  if (tipo === 'symbol') return slTotal(d, 'symbolism') * 2
  const sl = slTotal(d, 'magichant')
  return sl > 0 ? sl + 1 : 0
}

/** Quantos já foram aprendidos (escalas e tons dividem o mesmo limite). */
export function aprendidos(d: DadosFu, tipo: TipoAprendido): number {
  const tipos = tipo === 'scale' || tipo === 'tone' ? ['scale', 'tone'] : [tipo]
  return d.learned.filter((l) => tipos.includes(l.kind)).length
}

/** Quantos ainda faltam aprender (0 se já tem tudo ou mais). */
export const faltaAprender = (d: DadosFu, tipo: TipoAprendido) =>
  Math.max(0, limiteAprendido(d, tipo) - aprendidos(d, tipo))
