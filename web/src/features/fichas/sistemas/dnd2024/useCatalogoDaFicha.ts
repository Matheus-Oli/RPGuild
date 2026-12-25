import { keepPreviousData, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import {
  carregarRegistros,
  chaveDoConteudo,
  textoDaRef,
  type RegistroDoConteudo,
} from '@/lib/api/conteudo'
import type { DadosDnd2024 } from './dados'
import { usarProprios } from './homebrew'
import { refsDaFicha, temRef, type Catalogo } from './motor'

const SISTEMA = 'dnd2024'

/** Quantas voltas a carga dá no máximo (ficha → classes → características → nomes). */
const VOLTAS = 6

/**
 * O catálogo que a ficha usa: busca em lote só as refs dela e as que os registros citam,
 * repetindo até não faltar nada. Cada registro fica no cache da sessão (TanStack Query).
 */
async function carregarCatalogo(
  queryClient: QueryClient,
  d: DadosDnd2024,
  signal: AbortSignal,
): Promise<Catalogo> {
  usarProprios(d.homebrew)
  const cat = new Map<string, RegistroDoConteudo | null>()
  for (let i = 0; i < VOLTAS; i++) {
    const faltam = refsDaFicha(d, cat).filter((r) => !cat.has(textoDaRef(r)))
    if (!faltam.length) break
    const achados = await carregarRegistros(queryClient, SISTEMA, faltam, signal)
    achados.forEach((r, chave) => cat.set(chave, r))
  }
  return cat
}

/** O que muda as refs que a ficha precisa (a carga só refaz quando isto muda). */
const assinatura = (d: DadosDnd2024) =>
  JSON.stringify([
    d.identity.speciesRef,
    d.identity.subspeciesRef,
    d.identity.backgroundRef,
    d.identity.classes.map((c) => [c.ref, c.subclassRef, c.level]),
    d.feats.map((f) => f.ref),
    [...d.inventory.equipment, ...d.inventory.backpack].map((i) => [i.ref, i.baseRef]),
    [...d.spellcasting.spells, ...d.features, ...d.companions].map((x) => x.ref),
    d.choices,
    d.conditions,
  ])

/**
 * O catálogo da ficha (undefined: ficha sem `ref` ou ainda carregando). Ao mudar uma ref, o
 * catálogo anterior fica até o novo chegar (a ficha não pisca).
 */
export function useCatalogoDaFicha(d: DadosDnd2024 | undefined): Catalogo | undefined {
  const queryClient = useQueryClient()
  const ativa = !!d && temRef(d)
  const chave = useMemo(() => {
    if (!d || !ativa) return ''
    usarProprios(d.homebrew)
    return assinatura(d)
  }, [d, ativa])
  const consulta = useQuery({
    queryKey: [...chaveDoConteudo(SISTEMA), 'ficha', chave],
    queryFn: ({ signal }) => carregarCatalogo(queryClient, d!, signal),
    enabled: ativa,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  })
  return ativa ? consulta.data : undefined
}
