import type { CSSProperties } from 'react'

/** As cores dos itens. A chave vai para a API; o tom de cada tema está em `mapa-mental.css`. */
export const CORES = [
  { chave: 'azul', nome: 'Azul' },
  { chave: 'verde', nome: 'Verde' },
  { chave: 'ouro', nome: 'Dourado' },
  { chave: 'terracota', nome: 'Terracota' },
  { chave: 'vinho', nome: 'Vinho' },
] as const

/** A cor no tema de agora, ou null sem cor (ou com uma que este site não conhece). */
export const tomDaCor = (cor: string | null) =>
  CORES.some((c) => c.chave === cor) ? `var(--mm-${cor})` : null

/** `--mm-cor` só existe com cor: o CSS tem o tom de quem não tem. */
export const estiloDaCor = (cor: string | null) => {
  const tom = tomDaCor(cor)
  return (tom ? { '--mm-cor': tom, '--mm-na-cor': 'var(--mm-sobre-cor)' } : {}) as CSSProperties
}

/** Sempre a mesma cor para a mesma pessoa. */
export function corDaPessoa(userId: string) {
  let soma = 0
  for (const letra of userId) soma = (soma * 31 + letra.charCodeAt(0)) % 997
  return `var(--mm-${CORES[soma % CORES.length].chave})`
}
