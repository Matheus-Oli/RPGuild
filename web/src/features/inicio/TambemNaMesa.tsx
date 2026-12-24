import { lazy, Suspense, useMemo, useState } from 'react'
import { reduzMovimento } from '@/lib/movimento'
import { useTema } from '@/lib/tema'
import { usePerto } from './usePerto'

// A galeria e os prints só são baixados quando chegam perto da tela.
const CircularGallery = lazy(() => import('@/components/reactbits/CircularGallery'))

interface Funcao {
  /** Print em `/img/inicio/telas/tela-<id>.webp`. */
  id: string
  titulo: string
  texto: string
  /** O print é o mesmo nos dois temas (sem o arquivo `-escuro`). */
  unico?: boolean
}

const FUNCOES: Funcao[] = [
  {
    id: 'mapa',
    titulo: 'Mapa com alfinetes',
    texto: 'Suba o mapa e marque onde cada um está.',
    unico: true,
  },
  {
    id: 'mental',
    titulo: 'Mapa mental',
    texto: 'Um quadro livre que a mesa inteira edita ao mesmo tempo.',
  },
  {
    id: 'escondida',
    titulo: 'Rolagem escondida',
    texto: 'Só você e o mestre veem o resultado. Dá para revelar depois.',
  },
  {
    id: 'itens',
    titulo: 'Itens do mestre',
    texto: 'O mestre deixa o item disponível e cada um pega para a própria ficha.',
  },
  { id: 'ficha', titulo: 'Baixar a ficha', texto: 'Em PDF, Word ou Markdown.' },
  {
    id: 'perfil',
    titulo: 'Suas estatísticas',
    texto: 'Quantos críticos você já tirou, por sistema.',
  },
  { id: 'avisos', titulo: 'Avisos', texto: 'Mensagens e sessões no sininho e no aparelho.' },
  {
    id: 'sessao',
    titulo: 'Modo escuro',
    texto: 'Para a sessão que passa da meia-noite.',
    unico: true,
  },
]

/** Fecha a Início: o que não ganhou seção própria, em prints das telas de verdade. */
export function TambemNaMesa() {
  const escuro = useTema((t) => t.tema) === 'escuro'
  const [ref, perto] = usePerto<HTMLDivElement>()
  const [celular] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767.98px)').matches,
  )
  const itens = useMemo(
    () =>
      FUNCOES.map(({ id, titulo, texto, unico }) => ({
        image: `/img/inicio/telas/tela-${id}${escuro && !unico ? '-escuro' : ''}.webp`,
        text: titulo,
        description: texto,
      })),
    [escuro],
  )
  // Para buscadores e leitores de tela enquanto a galeria não carrega.
  const lista = (
    <ul className="sr-only">
      {FUNCOES.map(({ id, titulo, texto }) => (
        <li key={id}>
          {titulo}: {texto}
        </li>
      ))}
    </ul>
  )

  return (
    <section
      className="secao-sep is-in relative mx-auto max-w-[1200px] pt-14 md:pt-24"
      aria-labelledby="tambem-titulo"
    >
      <h2
        id="tambem-titulo"
        className="m-0 px-5 text-center font-cinzel text-[26px] font-bold md:text-[34px]"
      >
        E ainda tem
      </h2>
      <p className="mx-auto mt-3 mb-0 max-w-[560px] px-5 text-center text-[19px] text-[rgb(var(--tinta-rgb)/0.75)]">
        Arraste para o lado e clique numa tela para ver de perto.
      </p>
      <div ref={ref} className="galeria-da-inicio">
        {perto ? (
          <Suspense fallback={lista}>
            <CircularGallery
              items={itens}
              itemAspect={4 / 3}
              itemSize={celular ? 0.9 : 0.86}
              bend={celular ? 1.2 : 2.4}
              gap={0.16}
              wave={0.5}
              borderRadius={0.04}
              shadow={0.3}
              font={`700 ${celular ? 19 : 26}px "EB Garamond"`}
              textColor={escuro ? '#ece3d6' : '#121212'}
              autoScroll={reduzMovimento() ? 0 : 0.25}
            />
          </Suspense>
        ) : (
          lista
        )}
      </div>
    </section>
  )
}
