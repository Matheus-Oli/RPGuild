import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { reduzMovimento } from '@/lib/movimento'
import { IMAGENS_DO_LIVRO } from './livro/paginas'

// three.js + React Three Fiber + drei só são baixados quando o livro chega perto da tela.
const CenaDoLivro = lazy(() => import('./livro/CenaDoLivro'))

/** Aberturas: 0 fechado; 1 verso da capa e página 1; 2 páginas 2 e 3; 3 página 4 e contracapa. */
const ULTIMA = 3
const DESCRICAO = [
  'Livro fechado: capa do Diário do Mestre',
  'Aberto no verso da capa e na página 1, Campanhas',
  'Páginas 2 e 3: Fichas e Rolagens',
  'Página 4, Agenda e Taberna, e o fim do livro',
]

const CAPA_PARADA = (
  <div className="flex h-full items-center justify-center">
    <img
      src={IMAGENS_DO_LIVRO.capa}
      alt=""
      className="h-[78%] w-auto rounded-[6px] shadow-[0_18px_40px_rgb(var(--sombra-rgb)/0.3)]"
    />
  </div>
)

/** Monta a cena só quando a seção chega perto da tela (e mantém depois). */
function usePerto<T extends Element>() {
  const ref = useRef<T>(null)
  const [perto, setPerto] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setPerto(true)
          obs.disconnect()
        }
      },
      { rootMargin: '300px 0px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return [ref, perto] as const
}

/**
 * Documentos, na Início: o Diário do Mestre em 3D. A capa abre de verdade e as duas folhas
 * viram com curva. Clique na metade direita avança e na esquerda volta; setas e os botões
 * abaixo fazem o mesmo. Nada segue o cursor e nada anima sozinho.
 */
export function LivroDaMesa() {
  const [aberta, setAberta] = useState(0)
  const [reduz] = useState(reduzMovimento)
  const [ref, perto] = usePerto<HTMLDivElement>()

  const avancar = () => setAberta((a) => (a >= ULTIMA ? 0 : a + 1))
  const voltar = () => setAberta((a) => Math.max(0, a - 1))

  const clicar = (e: MouseEvent<HTMLDivElement>) => {
    if (aberta === 0) return avancar()
    const r = e.currentTarget.getBoundingClientRect()
    if (e.clientX - r.left >= r.width / 2) avancar()
    else voltar()
  }

  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      avancar()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      voltar()
    }
  }

  return (
    <div className="vis-in flex flex-col items-center gap-3">
      <div
        ref={ref}
        role="group"
        aria-roledescription="livro"
        aria-label="Diário do Mestre do RPGuild. Use as setas para virar as páginas."
        tabIndex={0}
        onClick={clicar}
        onKeyDown={tecla}
        className="livro-palco relative h-[380px] w-full cursor-pointer md:h-[480px]"
      >
        {perto ? (
          <Suspense fallback={CAPA_PARADA}>
            <CenaDoLivro aberta={aberta} reduz={reduz} fallback={CAPA_PARADA} />
          </Suspense>
        ) : (
          CAPA_PARADA
        )}
      </div>
      <p className="sr-only" role="status">
        {DESCRICAO[aberta]}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="livro-seta"
          onClick={voltar}
          disabled={aberta === 0}
          aria-label="Página anterior"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
            <polyline points="15 6 9 12 15 18" />
          </svg>
        </button>
        <span
          aria-hidden="true"
          className="min-w-[220px] text-center font-cinzel text-[13px] font-bold tracking-[0.18em] text-[rgb(var(--tinta-rgb)/0.72)]"
        >
          {aberta === 0 ? 'CLIQUE PARA ABRIR O LIVRO' : 'CLIQUE PARA VIRAR A PÁGINA'}
        </span>
        <button
          type="button"
          className="livro-seta"
          onClick={avancar}
          aria-label={aberta === ULTIMA ? 'Fechar o livro' : 'Próxima página'}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
            <polyline points="9 6 15 12 9 18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
