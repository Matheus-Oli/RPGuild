/**
 * JSON Merge Patch (RFC 7396), o formato do `PATCH` da ficha: objeto faz merge, `null` apaga a
 * chave e qualquer outro valor (inclusive lista) substitui.
 */

/** Um remendo de `T`: só as chaves que mudaram; listas vão sempre inteiras. */
export type Remendo<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: Remendo<T[K]> | null }
    : T

/** Recebe o valor atual e devolve o remendo (para mudar a partir do valor mais novo). */
export type Mudanca<T> = Remendo<T> | ((atual: T) => Remendo<T>)

export const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Aplica o remendo no alvo sem mexer em nenhum dos dois. */
export function aplicarRemendo<T>(alvo: T, remendo: unknown): T {
  if (!ehObjeto(remendo)) return remendo as T
  const base: Record<string, unknown> = ehObjeto(alvo) ? { ...alvo } : {}
  for (const [chave, valor] of Object.entries(remendo)) {
    if (valor === null) delete base[chave]
    else base[chave] = aplicarRemendo(base[chave], valor)
  }
  return base as T
}

/** Junta dois remendos seguidos num só (o segundo vale por cima do primeiro). */
export function juntarRemendos<T extends object>(primeiro: T | null, segundo: T): T {
  if (!primeiro) return segundo
  const junto: Record<string, unknown> = { ...(primeiro as Record<string, unknown>) }
  for (const [chave, valor] of Object.entries(segundo)) {
    const antes = junto[chave]
    junto[chave] = ehObjeto(antes) && ehObjeto(valor) ? juntarRemendos(antes, valor) : valor
  }
  return junto as T
}
