import type { DadosFu, TipoAprendido } from '../dados'
import { slTotal } from '../motor'

/**
 * Quantas Danças, Símbolos, escalas, tons, dons e terioformas o personagem pode ter (Atlas High e Techno Fantasy): Dance dá uma
 * Dança por SL; Symbolism, dois símbolos por SL; Magichant, os três volumes e uma escala e um tom
 * no primeiro nível e mais uma escala ou um tom a cada nível seguinte.
 */
export function limiteAprendido(d: DadosFu, tipo: TipoAprendido): number {
  if (tipo === 'dance') return slTotal(d, 'dance')
  if (tipo === 'symbol') return slTotal(d, 'symbolism') * 2
  // Esper: um dom por SL de Psychic Gifts. Mutant: uma terioforma por SL de Theriomorphosis.
  if (tipo === 'gift') return slTotal(d, 'psychic-gifts')
  if (tipo === 'therioform') return slTotal(d, 'theriomorphosis')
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
