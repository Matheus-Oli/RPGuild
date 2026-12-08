import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

/** Um alfinete do mapa: o personagem (ficha) num ponto da imagem. */
export interface Alfinete {
  id: string
  characterId: string
  characterName: string
  portraitUrl: string | null
  /** O dono da ficha; `diceColor` é a borda do alfinete (null: a cor padrão). */
  owner: { userId: string; name: string; nick: string; diceColor: string | null }
  /** A ficha é do mestre (NPC). */
  isNpc: boolean
  /** De 0 (esquerda) a 1 (direita) da imagem. */
  x: number
  /** De 0 (topo) a 1 (base) da imagem. */
  y: number
  /** Quem vê pode mover e remover (o dono da ficha ou o mestre). */
  canMove: boolean
}

/** `GET /api/campaigns/{id}/map`. Sem mapa criado ainda: desligado, sem imagem e sem alfinetes. */
export interface MapaDaCampanha {
  enabled: boolean
  imageUrl: string | null
  pins: Alfinete[]
}

/** Corpo do `PUT /api/campaigns/{id}/map` (só o mestre). */
export interface MudancaDoMapa {
  enabled: boolean
  /** Path de `POST /api/uploads/sign` com `map`. Trocar a imagem apaga todos os alfinetes. */
  imagePath: string | null
}

export const chaveDoMapa = (campanhaId: string) => [...chaveDaCampanha(campanhaId), 'mapa'] as const

/** O mapa não é tempo real: busca ao abrir a página e ao voltar o foco para a aba. */
export function useMapa(campanhaId: string) {
  return useQuery({
    queryKey: chaveDoMapa(campanhaId),
    queryFn: ({ signal }) => api<MapaDaCampanha>(`/api/campaigns/${campanhaId}/map`, { signal }),
    refetchOnWindowFocus: true,
  })
}

export function mudarMapa(campanhaId: string, mudanca: MudancaDoMapa): Promise<MapaDaCampanha> {
  return api<MapaDaCampanha>(`/api/campaigns/${campanhaId}/map`, { method: 'PUT', body: mudanca })
}

/** Coloca ou move o alfinete da ficha. */
export function colocarAlfinete(
  campanhaId: string,
  fichaId: string,
  x: number,
  y: number,
): Promise<Alfinete> {
  return api<Alfinete>(`/api/campaigns/${campanhaId}/map/pins/${fichaId}`, {
    method: 'PUT',
    body: { x, y },
  })
}

export function removerAlfinete(campanhaId: string, fichaId: string): Promise<void> {
  return api<void>(`/api/campaigns/${campanhaId}/map/pins/${fichaId}`, { method: 'DELETE' })
}
