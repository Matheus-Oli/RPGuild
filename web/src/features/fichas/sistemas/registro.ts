import { coc } from './coc'
import { dnd2024 } from './dnd2024'
import { fu } from './fu'
import type { DefinicaoDeSistema } from './tipos'

/** Uma definição qualquer, vista pela página (que não conhece o `data` de nenhum sistema). */
export type QualquerSistema = DefinicaoDeSistema<unknown>

/**
 * Os sistemas que têm ficha no front, pelo `system.slug` da campanha. Quem manda é o sistema
 * da campanha (escolhido na criação, nunca muda); o `data.system` da ficha é só registro.
 */
const SISTEMAS: Record<string, QualquerSistema> = {
  [dnd2024.slug]: dnd2024 as unknown as QualquerSistema,
  [coc.slug]: coc as unknown as QualquerSistema,
  [fu.slug]: fu as unknown as QualquerSistema,
}

/** A definição do sistema da campanha, ou `null` se ele ainda não tem ficha no RPGuild. */
export function definicaoDoSistema(slug: string): QualquerSistema | null {
  return SISTEMAS[slug] ?? null
}
