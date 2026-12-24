/**
 * Gera src/features/mensagens/emojis.json a partir do emojibase-data (MIT): só o que o painel usa, com os nomes e as
 * palavras de busca em português. Rode com `node scripts/gerar-emojis.mjs` depois de atualizar o pacote.
 */
import { readFileSync, writeFileSync } from 'node:fs'

/** Os mais novos ainda viram um quadrado em aparelhos que não atualizam. */
const VERSAO_MAXIMA = 15

/** As categorias do painel, com os grupos do emojibase de cada uma. */
const CATEGORIAS = [
  ['Rostos', 0],
  ['Pessoas e gestos', 1],
  ['Animais e natureza', 3],
  ['Comida e bebida', 4],
  ['Lugares e viagem', 5],
  ['Atividades', 6],
  ['Objetos', 7],
  ['Símbolos', 8],
  ['Bandeiras', 9],
]

const ler = (caminho) => JSON.parse(readFileSync(new URL(caminho, import.meta.url), 'utf8'))
const todos = ler('../node_modules/emojibase-data/pt/data.json').sort((a, b) => a.order - b.order)

const categorias = CATEGORIAS.map(([nome, grupo]) => ({
  nome,
  emojis: todos
    .filter((e) => e.group === grupo && e.version <= VERSAO_MAXIMA)
    .map((e) => [e.emoji, e.label, (e.tags ?? []).join(' ')]),
}))

writeFileSync(
  new URL('../src/features/mensagens/emojis.json', import.meta.url),
  JSON.stringify(categorias),
)
console.log(categorias.map((c) => `${c.nome}: ${c.emojis.length}`).join('\n'))
