/** As cores dos itens. A chave vai para a API; o tom de cada tema está em `mapa-mental.css`. */
export const CORES = [
  { chave: 'azul', nome: 'Azul' },
  { chave: 'verde', nome: 'Verde' },
  { chave: 'ouro', nome: 'Dourado' },
  { chave: 'terracota', nome: 'Terracota' },
  { chave: 'vinho', nome: 'Vinho' },
] as const

const conhecida = (cor: string | null) => CORES.some((c) => c.chave === cor)

/** O estilo do item no Mind Elixir. Vazio (e não ausente) sem cor, para a cor antiga sair. */
export const estiloDaCor = (cor: string | null) =>
  conhecida(cor)
    ? { background: `var(--mm-${cor})`, color: 'var(--mm-sobre-cor)' }
    : { background: '', color: '' }
