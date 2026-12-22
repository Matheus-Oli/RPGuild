import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { chaveDaCampanha } from './campanhas'
import { api } from './client'

/** O card com o nome do mapa, que todo mapa novo traz. */
export const RAIZ = 'root'

export type TipoDeNo = 'card' | 'text' | 'shape' | 'drawing' | 'frame' | 'comment'

/** Um item do quadro. */
export interface NoDoMapaMental {
  id: string
  type: TipoDeNo
  /** O canto de cima à esquerda, no espaço do quadro. */
  x: number
  y: number
  /** Quem fica por cima (o maior). Fracionada. */
  order: number
  text: string
  /** Null: do tamanho do texto. */
  width: number | null
  /** A menor altura: o item cresce se o texto precisar. Null: do tamanho do texto. */
  height: number | null
  /** A chave da cor (ver `cores.ts`). Null: sem cor. */
  color: string | null
  note: string | null
  /** http(s), ou o caminho de uma ficha ou documento da campanha no site. */
  link: string | null
  image: ImagemDoMapaMental | null
  /** Só no `shape`: a chave da forma (ver `formas.ts`). */
  shape: string | null
  /** Da letra no `text` e do traço no `drawing`, de 0 a 3. */
  size: number | null
  /** Só no `drawing`: "x y x y ...", dentro da largura e da altura do item. */
  points: string | null
}

export interface ImagemDoMapaMental {
  /** A `publicUrl` do upload de tipo `mindmap`. */
  url: string
  /** O tamanho original. */
  width: number
  height: number
}

/** Uma linha entre dois itens quaisquer. */
export interface LigacaoDoMapaMental {
  id: string
  from: string
  to: string
  label: string
  /** Seta nas duas pontas. */
  bidirectional: boolean
  /** Sem seta nenhuma. */
  plain: boolean
  color: string | null
}

/** O cartão da lista (`GET /api/campaigns/{id}/mind-maps`). */
export interface MapaMentalNaLista {
  id: string
  name: string
  /** Travado pelo mestre: os jogadores só leem. */
  locked: boolean
  nodeCount: number
  /** Os textos dos primeiros itens. */
  branches: string[]
  updatedAt: string
}

export interface MapaMental {
  id: string
  campaignId: string
  name: string
  locked: boolean
  version: number
  nodes: NoDoMapaMental[]
  links: LigacaoDoMapaMental[]
}

/** O que uma mudança fez no mapa: vale a partir da versão anterior. */
export interface MudancaDoMapaMental {
  version: number
  nodes: NoDoMapaMental[]
  links: LigacaoDoMapaMental[]
  removed: string[]
}

export interface ComentarioDoMapaMental {
  id: string
  nodeId: string
  /** Null: o autor excluiu a conta. */
  userId: string | null
  authorName: string
  text: string
  createdAt: string
}

/** Como o mapa já esteve: `changedAt` é quando ele tinha ficado assim, e `authorName`, por quem. */
export interface VersaoDoMapaMental {
  id: string
  changedAt: string
  authorName: string | null
  nodeCount: number
}

export const NOME_MAXIMO = 80
export const TEXTO_MAXIMO = 500
export const NOTA_MAXIMA = 4000
export const LINK_MAXIMO = 2000
export const COMENTARIO_MAXIMO = 1000

const base = (campanhaId: string) => `/api/campaigns/${campanhaId}/mind-maps`

export const chaveDosMapasMentais = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'mapas-mentais'] as const

export const chaveDoMapaMental = (campanhaId: string, mapaId: string) =>
  [...chaveDosMapasMentais(campanhaId), mapaId] as const

/** Os mapas mentais da campanha, ao vivo. Use numa tela que abre a campanha no hub. */
export function useMapasMentais(campanhaId: string) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDosMapasMentais(campanhaId), exact: true })
  useEventoDaCampanha('MindMapChanged', ({ campaignId, action }) => {
    if (campaignId === campanhaId && action !== 'comments') recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDosMapasMentais(campanhaId),
    queryFn: ({ signal }) => api<MapaMentalNaLista[]>(base(campanhaId), { signal }),
  })
}

/** O mapa inteiro. Sem cache entre visitas: quem abre parte sempre do que está na API. */
export function useMapaMental(campanhaId: string, mapaId: string) {
  return useQuery({
    queryKey: chaveDoMapaMental(campanhaId, mapaId),
    queryFn: ({ signal }) => api<MapaMental>(`${base(campanhaId)}/${mapaId}`, { signal }),
    gcTime: 0,
  })
}

export const criarMapaMental = (campanhaId: string, name: string) =>
  api<MapaMental>(base(campanhaId), { method: 'POST', body: { name } })

/** O nome, qualquer um muda; a trava, só o mestre. */
export const editarMapaMental = (
  campanhaId: string,
  mapaId: string,
  mudanca: { name?: string; locked?: boolean },
) => api<MapaMentalNaLista>(`${base(campanhaId)}/${mapaId}`, { method: 'PATCH', body: mudanca })

export const mudarMapaMental = (
  campanhaId: string,
  mapaId: string,
  mudanca: Omit<MudancaDoMapaMental, 'version'>,
) =>
  api<MudancaDoMapaMental>(`${base(campanhaId)}/${mapaId}/changes`, {
    method: 'POST',
    body: mudanca,
  })

/** Só o mestre. */
export const apagarMapaMental = (campanhaId: string, mapaId: string) =>
  api<void>(`${base(campanhaId)}/${mapaId}`, { method: 'DELETE' })

export const chaveDosComentarios = (campanhaId: string, mapaId: string) =>
  [...chaveDoMapaMental(campanhaId, mapaId), 'comentarios'] as const

/** Os comentários do mapa inteiro, do mais antigo para o mais novo. */
export function useComentarios(campanhaId: string, mapaId: string) {
  return useQuery({
    queryKey: chaveDosComentarios(campanhaId, mapaId),
    queryFn: ({ signal }) =>
      api<ComentarioDoMapaMental[]>(`${base(campanhaId)}/${mapaId}/comments`, { signal }),
  })
}

export const comentar = (campanhaId: string, mapaId: string, nodeId: string, text: string) =>
  api<ComentarioDoMapaMental>(`${base(campanhaId)}/${mapaId}/comments`, {
    method: 'POST',
    body: { nodeId, text },
  })

/** Só o autor ou o mestre. */
export const apagarComentario = (campanhaId: string, mapaId: string, id: string) =>
  api<void>(`${base(campanhaId)}/${mapaId}/comments/${id}`, { method: 'DELETE' })

const chaveDasVersoes = (campanhaId: string, mapaId: string) =>
  [...chaveDoMapaMental(campanhaId, mapaId), 'versoes'] as const

/** Da mais nova para a mais antiga. */
export function useVersoes(campanhaId: string, mapaId: string) {
  return useQuery({
    queryKey: chaveDasVersoes(campanhaId, mapaId),
    queryFn: ({ signal }) =>
      api<VersaoDoMapaMental[]>(`${base(campanhaId)}/${mapaId}/versions`, { signal }),
    staleTime: 0,
  })
}

/** O conteúdo de uma versão, que nunca muda. */
export function useVersao(campanhaId: string, mapaId: string, versaoId: string | null) {
  return useQuery({
    queryKey: [...chaveDasVersoes(campanhaId, mapaId), versaoId],
    queryFn: ({ signal }) =>
      api<Pick<MapaMental, 'nodes' | 'links'>>(
        `${base(campanhaId)}/${mapaId}/versions/${versaoId}`,
        { signal },
      ),
    enabled: versaoId !== null,
    staleTime: Infinity,
  })
}

/** Como o mapa está agora vira uma versão antes de voltar: nada se perde. */
export const voltarParaVersao = (campanhaId: string, mapaId: string, versaoId: string) =>
  api<MudancaDoMapaMental>(`${base(campanhaId)}/${mapaId}/versions/${versaoId}/restore`, {
    method: 'POST',
  })
