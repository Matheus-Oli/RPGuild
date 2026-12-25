import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

/** O que toda lista da administração tem: carregar, falhar, estar vazia e mostrar mais. */
export function Lista({
  consulta,
  vazia,
  children,
}: {
  consulta: {
    isPending: boolean
    isError: boolean
    refetch: () => unknown
    hasNextPage?: boolean
    isFetchingNextPage?: boolean
    fetchNextPage?: () => unknown
  }
  /** O texto quando não há nada; null quando há. */
  vazia: string | null
  children: ReactNode
}) {
  if (consulta.isPending) return <p className="m-0 text-muted-foreground">Carregando…</p>
  if (consulta.isError)
    return (
      <p className="m-0 text-muted-foreground">
        Não foi possível carregar.{' '}
        <button type="button" className="bj-link" onClick={() => void consulta.refetch()}>
          Tentar de novo
        </button>
      </p>
    )
  if (vazia) return <p className="m-0 text-muted-foreground">{vazia}</p>
  return (
    <>
      <ul className="ad-lista">{children}</ul>
      {consulta.hasNextPage && (
        <Button
          type="button"
          className="self-center"
          disabled={consulta.isFetchingNextPage}
          onClick={() => void consulta.fetchNextPage?.()}
        >
          {consulta.isFetchingNextPage ? 'CARREGANDO…' : 'MOSTRAR MAIS'}
        </Button>
      )}
    </>
  )
}

/** Uma linha que abre os detalhes. */
export function LinhaQueAbre({
  antes,
  nome,
  detalhe,
  lado,
  aoAbrir,
}: {
  /** Antes do nome (o avatar). */
  antes?: ReactNode
  nome: string
  detalhe: string
  /** À direita (embaixo, no celular). */
  lado: string
  aoAbrir: () => void
}) {
  return (
    <li>
      <button type="button" className="ad-linha" aria-haspopup="dialog" onClick={aoAbrir}>
        {antes}
        <span className="ad-texto">
          <strong>{nome}</strong>
          <span>{detalhe}</span>
        </span>
        {lado && <span className="ad-lado">{lado}</span>}
        <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} className="flex-none" />
      </button>
    </li>
  )
}
