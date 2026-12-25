import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import {
  chaveDoRegistro,
  origemDoSlug,
  registroProprio,
  textoDaRef,
  useListagemDoConteudo,
  useRegistrosEmLote,
  type FiltrosDaListagem,
  type Ref,
  type RegistroDoConteudo,
  type TipoDoConteudo,
} from '@/lib/api/conteudo'

/** O catálogo do assistente: listagem leve + registros completos em lote, tudo no cache da sessão. */

export const SISTEMA = 'dnd2024'

const semFiltro: FiltrosDaListagem = {}

/**
 * Os registros completos de um tipo, na ordem da listagem (nome). `prefixo` restringe aos slugs
 * que começam com ele antes do lote (as características de uma classe).
 */
export function useRegistrosDoTipo<T extends TipoDoConteudo>(
  tipo: T,
  filtros: FiltrosDaListagem = semFiltro,
  { habilitado = true, prefixo }: { habilitado?: boolean; prefixo?: string } = {},
) {
  const lista = useListagemDoConteudo(SISTEMA, tipo, filtros, habilitado)
  const refs = useMemo(
    () =>
      (lista.data ?? [])
        .filter((i) => !prefixo || i.slug.startsWith(prefixo))
        .map((i): Ref => ({ type: i.type, slug: i.slug, origin: i.origin })),
    [lista.data, prefixo],
  )
  const lote = useRegistrosEmLote(SISTEMA, refs)
  const registros = useMemo(() => {
    if (!lista.data) return undefined
    if (!refs.length) return []
    if (!lote.data) return undefined
    return refs
      .map((r) => lote.data.get(textoDaRef(r)))
      .filter((r): r is RegistroDoConteudo<T> => !!r)
  }, [lista.data, lote.data, refs])
  return { registros, erro: lista.isError || lote.isError }
}

const MAPA_VAZIO: ReadonlyMap<string, RegistroDoConteudo | null> = new Map()

/** Os registros de uma lista de refs (mapa `textoDaRef` → registro; undefined carregando). */
export function useRegistros(refs: Ref[]) {
  const lote = useRegistrosEmLote(SISTEMA, refs)
  return { mapa: refs.length ? lote.data : MAPA_VAZIO, erro: lote.isError }
}

/** Um registro de uma ref no mapa (o que não existe na origem cai no 2024). */
export function doMapa<T extends TipoDoConteudo>(
  mapa: ReadonlyMap<string, RegistroDoConteudo | null> | undefined,
  ref: Ref,
): RegistroDoConteudo<T> | null {
  if (!mapa) return null
  const achado =
    mapa.get(textoDaRef(ref)) ??
    (ref.origin !== '2024' ? mapa.get(textoDaRef({ ...ref, origin: '2024' })) : null)
  return (achado ?? null) as RegistroDoConteudo<T> | null
}

export type Obter = <T extends TipoDoConteudo>(
  tipo: T,
  slug: string,
  origem?: Ref['origin'],
) => RegistroDoConteudo<T> | null

/** Lê um registro já carregado do cache da sessão (os passos carregam o que usam). */
export function obterDoCache(queryClient: QueryClient): Obter {
  return (tipo, slug, origem = origemDoSlug(slug)) => {
    const ler = (o: Ref['origin']) =>
      o === 'homebrew'
        ? registroProprio({ type: tipo, slug, origin: o })
        : queryClient.getQueryData<RegistroDoConteudo | null>(
            chaveDoRegistro(SISTEMA, { type: tipo, slug, origin: o }),
          )
    const achado = ler(origem) ?? (origem !== '2024' ? ler('2024') : null)
    return (achado ?? null) as never
  }
}

export function useObter(): Obter {
  const queryClient = useQueryClient()
  return useMemo(() => obterDoCache(queryClient), [queryClient])
}
