import { Search } from 'lucide-react'
import { useState } from 'react'
import { semAcento } from '@/features/campanhas/regras'
import { cn } from '@/lib/utils'
import dados from './emojis.json'

/** O emoji, o nome e as palavras de busca. */
type Emoji = [emoji: string, nome: string, busca: string]

/** O Windows não desenha bandeiras: no lugar delas aparecem as letras do país. */
const SEM_BANDEIRAS = /Windows/.test(navigator.userAgent)
const CATEGORIAS = (dados as { nome: string; emojis: Emoji[] }[]).filter(
  (c) => !(SEM_BANDEIRAS && c.nome === 'Bandeiras'),
)
const DE_RPG = [
  ...['🎲', '⚔️', '🛡️', '🏹', '🗡️', '🪄', '🧙', '🧝', '🧛', '🧟', '🐉', '👹', '👻', '💀', '👑'],
  ...['🏰', '🗺️', '📜', '🔮', '🧪', '💰', '💎', '🗝️', '🕯️', '🔥', '⚡', '🍺', '🍖', '🐺', '🕷️'],
]

const GUARDADOS = 'rpguild:emojis-recentes'
const RECENTES_MAXIMO = 24
const ACHADOS_MAXIMO = 120

function lerRecentes(): string[] {
  try {
    const lista: unknown = JSON.parse(localStorage.getItem(GUARDADOS) ?? '[]')
    return Array.isArray(lista) ? lista.filter((e) => typeof e === 'string') : []
  } catch {
    return []
  }
}

function guardarRecente(emoji: string) {
  const lista = [emoji, ...lerRecentes().filter((e) => e !== emoji)].slice(0, RECENTES_MAXIMO)
  try {
    localStorage.setItem(GUARDADOS, JSON.stringify(lista))
  } catch {
    // Sem espaço ou sem permissão: só não lembra.
  }
}

/** Todos os emojis, por categoria e com busca em português. Vem num pedaço à parte do site. */
export default function PainelDeEmojis({ aoEscolher }: { aoEscolher: (emoji: string) => void }) {
  const [busca, setBusca] = useState('')
  /** -1 é a primeira aba: os recentes e os de RPG. */
  const [aba, setAba] = useState(-1)
  const [recentes] = useState(lerRecentes)

  const termos = semAcento(busca.trim()).split(/\s+/).filter(Boolean)
  const noNome = ([, nome]: Emoji) => termos.every((t) => semAcento(nome).includes(t))
  const achados =
    termos.length > 0
      ? CATEGORIAS.flatMap((c) => c.emojis)
          .filter(([, nome, palavras]) => {
            const texto = semAcento(`${nome} ${palavras}`)
            return termos.every((t) => texto.includes(t))
          })
          // Primeiro os que têm a palavra no nome.
          .sort((a, b) => Number(noNome(b)) - Number(noNome(a)))
          .slice(0, ACHADOS_MAXIMO)
      : null

  const escolher = (emoji: string) => {
    guardarRecente(emoji)
    aoEscolher(emoji)
  }
  const soltos = (lista: string[]) => lista.map((e): Emoji => [e, e, ''])

  return (
    <div className="ms-emojis">
      <label className="ms-emojis-busca">
        <Search aria-hidden="true" size={17} strokeWidth={1.8} />
        <input
          type="search"
          aria-label="Buscar emoji"
          placeholder="Buscar emoji"
          value={busca}
          // No toque, o teclado taparia o painel.
          autoFocus={!window.matchMedia('(pointer: coarse)').matches}
          onChange={(e) => setBusca(e.target.value)}
        />
      </label>
      <div className="ms-emojis-rola">
        {achados ? (
          achados.length > 0 ? (
            <Grade titulo="Resultados" emojis={achados} aoEscolher={escolher} />
          ) : (
            <p className="ms-emojis-nada">Nenhum emoji com esse nome.</p>
          )
        ) : aba >= 0 ? (
          <Grade
            titulo={CATEGORIAS[aba].nome}
            emojis={CATEGORIAS[aba].emojis}
            aoEscolher={escolher}
          />
        ) : (
          <>
            {recentes.length > 0 && (
              <Grade titulo="Recentes" emojis={soltos(recentes)} aoEscolher={escolher} />
            )}
            <Grade titulo="De mesa" emojis={soltos(DE_RPG)} aoEscolher={escolher} />
          </>
        )}
      </div>
      <div className="ms-emojis-abas" role="group" aria-label="Categorias">
        {['🎲', ...CATEGORIAS.map((c) => c.emojis[0][0])].map((emoji, i) => {
          const nome = i === 0 ? 'Recentes e de mesa' : CATEGORIAS[i - 1].nome
          const atual = !achados && aba === i - 1
          return (
            <button
              key={nome}
              type="button"
              aria-label={nome}
              title={nome}
              aria-pressed={atual}
              className={cn(atual && 'ms-atual')}
              onClick={() => {
                setBusca('')
                setAba(i - 1)
              }}
            >
              {emoji}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Grade({
  titulo,
  emojis,
  aoEscolher,
}: {
  titulo: string
  emojis: Emoji[]
  aoEscolher: (emoji: string) => void
}) {
  return (
    <section aria-label={titulo}>
      <h3>{titulo}</h3>
      <div className="ms-emojis-grade">
        {emojis.map(([emoji, nome]) => (
          <button
            key={emoji}
            type="button"
            aria-label={nome}
            title={nome}
            onClick={() => aoEscolher(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
    </section>
  )
}
