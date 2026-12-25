import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

/** Um item de `GET /api/campaigns/{id}/characters` (a lista nunca traz o conteúdo da ficha). */
export interface FichaDaLista {
  id: string
  name: string
  portraitUrl: string | null
  owner: { userId: string; name: string; nick: string }
  /** A ficha é do mestre (NPC). */
  isNpc: boolean
  /** "Personagem pronto": o mestre criou para um jogador usar (com o mestre ou já com um jogador). */
  isReady: boolean
  updatedAt: string
}

/** `GET /api/characters/{id}`. `data` e `notes` são JSON livre: quem lê é o sistema da campanha. */
export interface Ficha {
  id: string
  campaignId: string
  name: string
  portraitUrl: string | null
  owner: { userId: string; name: string; nick: string; avatarUrl: string | null }
  isNpc: boolean
  /** "Personagem pronto": com um jogador, o que veio pronto só o mestre muda. */
  isReady: boolean
  /** Só o dono edita (o mestre só vê as fichas dos jogadores). */
  canEdit: boolean
  data: Record<string, unknown>
  notes: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

/** Corpo do `PATCH` (JSON Merge Patch): só o que mudou. */
export interface RemendoDaFicha {
  name?: string
  /** Path do retrato (de `POST /api/uploads/sign` com `portrait`); `null` remove. */
  portraitPath?: string | null
  data?: Record<string, unknown>
  notes?: Record<string, unknown>
}

export const chaveDasFichas = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'fichas'] as const

export const chaveDaFicha = (id: string) => ['ficha', id] as const
export const chaveDoLayoutDaFicha = (id: string) => [...chaveDaFicha(id), 'layout'] as const

/** Mestre: todas as fichas da campanha; jogador: só as dele. */
export function useFichas(campanhaId: string) {
  return useQuery({
    queryKey: chaveDasFichas(campanhaId),
    queryFn: ({ signal }) =>
      api<FichaDaLista[]>(`/api/campaigns/${campanhaId}/characters`, { signal }),
    refetchOnWindowFocus: true,
  })
}

/** A consulta de `GET /api/characters/{id}` (a mesma do `useFicha`, para o `useQueries`). */
export const consultaDaFicha = (id: string) => ({
  queryKey: chaveDaFicha(id),
  queryFn: ({ signal }: { signal: AbortSignal }) => api<Ficha>(`/api/characters/${id}`, { signal }),
  enabled: !!id,
  refetchOnWindowFocus: false,
})

/**
 * A ficha inteira (id vazio: não busca). Sem busca ao voltar o foco: o salvamento automático cuida
 * do cache.
 */
export function useFicha(id: string) {
  return useQuery(consultaDaFicha(id))
}

/** `PATCH /api/characters/{id}` com `application/merge-patch+json`. */
export function remendarFicha(id: string, remendo: RemendoDaFicha): Promise<Ficha> {
  return api<Ficha>(`/api/characters/${id}`, {
    method: 'PATCH',
    body: remendo,
    contentType: 'application/merge-patch+json',
  })
}

/** O layout de quem está vendo (JSON livre; `null` se nunca salvou). */
export function useLayoutDaFicha(id: string) {
  return useQuery({
    queryKey: chaveDoLayoutDaFicha(id),
    queryFn: ({ signal }) =>
      api<{ layout: unknown }>(`/api/characters/${id}/layout`, { signal }).then((r) => r.layout),
    refetchOnWindowFocus: false,
  })
}

export function salvarLayoutDaFicha(id: string, layout: unknown): Promise<void> {
  return api<void>(`/api/characters/${id}/layout`, { method: 'PUT', body: { layout } })
}

export function apagarLayoutDaFicha(id: string): Promise<void> {
  return api<void>(`/api/characters/${id}/layout`, { method: 'DELETE' })
}

/** `POST /api/campaigns/{id}/characters`: quem cria é o dono (a do mestre é NPC). */
export function criarFicha(
  campanhaId: string,
  dados: {
    name: string
    portraitPath?: string
    data: Record<string, unknown>
    notes?: Record<string, unknown>
    /** Personagem pronto (só o mestre). */
    isReady?: boolean
  },
): Promise<Ficha> {
  return api<Ficha>(`/api/campaigns/${campanhaId}/characters`, { method: 'POST', body: dados })
}

/** `DELETE /api/characters/{id}` com o nome exato e a frase "desejo excluir a ficha". */
export function excluirFicha(id: string, confirmName: string, confirmPhrase: string) {
  return api<void>(`/api/characters/${id}`, {
    method: 'DELETE',
    body: { confirmName, confirmPhrase },
  })
}

/** Um aliado que pode receber o benefício de uma Atividade de Acampamento (Fabula Ultima). */
export interface AliadoDeAcampamento {
  fichaId: string
  nome: string
  donoNome: string
}

/** `GET /api/campaigns/{id}/camp-allies`: as fichas de jogadores de outras pessoas, só ids e nomes. */
export function useAliadosDeAcampamento(campanhaId: string, ligado: boolean) {
  return useQuery({
    queryKey: [...chaveDasFichas(campanhaId), 'aliados'] as const,
    queryFn: ({ signal }) =>
      api<AliadoDeAcampamento[]>(`/api/campaigns/${campanhaId}/camp-allies`, { signal }),
    enabled: ligado && !!campanhaId,
    refetchOnWindowFocus: false,
  })
}

/** `GET /api/campaigns/{id}/study-targets`: os NPCs que o mestre deixou em cena para Estudar. */
export interface AlvoDeEstudo {
  id: string
  name: string
  portraitUrl: string | null
  /** Sobe quando o NPC escalona ou muda de ficha: Estudar vale de novo. */
  epoch: number
}

export function useAlvosDeEstudo(campanhaId: string, ligado: boolean) {
  return useQuery({
    queryKey: [...chaveDasFichas(campanhaId), 'estudo'] as const,
    queryFn: ({ signal }) =>
      api<AlvoDeEstudo[]>(`/api/campaigns/${campanhaId}/study-targets`, { signal }),
    enabled: ligado && !!campanhaId,
    refetchInterval: 20_000,
  })
}

/** `POST /api/campaigns/{id}/villain-enters`: +1 Ponto de Fabula em cada ficha de jogador (só o mestre). */
export function vilaoEntraEmCena(campanhaId: string, quantos = 1) {
  return api<{ characters: number }>(`/api/campaigns/${campanhaId}/villain-enters`, {
    method: 'POST',
    body: { count: quantos },
  })
}

/** `POST /api/characters/{id}/camp-benefits`: o aliado recebe o benefício ativo na ficha dele. */
export function darBeneficioDeAcampamento(
  fichaId: string,
  corpo: { activity: string; from: string; note?: string },
) {
  return api<void>(`/api/characters/${fichaId}/camp-benefits`, { method: 'POST', body: corpo })
}

/** `POST /api/characters/{id}/delicacies`: a iguaria do Gourmet vai para a ficha do aliado. */
export function darIguaria(
  fichaId: string,
  corpo: {
    from: string
    level: number
    overMax: boolean
    effects: { effect: number; option: string }[]
  },
) {
  return api<void>(`/api/characters/${fichaId}/delicacies`, { method: 'POST', body: corpo })
}

/** Um efeito para a ficha de outra criatura (Fabula Ultima, efeitos automáticos). */
export interface EfeitoParaMandar {
  from: string
  label: string
  /** Negativo: perde (dano, com `damageType`); positivo: recupera. */
  hp: number
  mp: number
  damageType: string | null
  ignoreResistance: boolean
  statuses: string[]
  clear: string[]
  note: string
  temporary: { kind: string; attribute: string | null; value: number; until: string } | null
}

/** `POST /api/characters/{id}/effects`: o efeito entra na caixa de entrada da ficha; o dono aplica. */
export function mandarEfeito(fichaId: string, corpo: EfeitoParaMandar) {
  return api<void>(`/api/characters/${fichaId}/effects`, { method: 'POST', body: corpo })
}

/** Um parceiro de Poder Zero Combinado (Fabula Ultima, Atlas High Fantasy p. 131), com o Relógio Zero dele. */
export interface ParceiroZero {
  fichaId: string
  nome: string
  donoNome: string
  relogio: number
}

/** `GET /api/campaigns/{id}/zero-partners`: as fichas de jogadores de outras pessoas e os Relógios Zero. */
export function useParceirosZero(campanhaId: string, ligado: boolean) {
  return useQuery({
    queryKey: [...chaveDasFichas(campanhaId), 'parceiros-zero'] as const,
    queryFn: ({ signal }) =>
      api<ParceiroZero[]>(`/api/campaigns/${campanhaId}/zero-partners`, { signal }),
    enabled: ligado && !!campanhaId,
    refetchInterval: 15_000,
  })
}

/** `POST /api/characters/{id}/zero-combined`: o efeito de dupla (os dois Relógios Zero cheios são apagados). */
export function usarPoderZeroCombinado(fichaId: string, partnerId: string) {
  return api<void>(`/api/characters/${fichaId}/zero-combined`, {
    method: 'POST',
    body: { partnerId },
  })
}

/** Um item de `GET /api/campaigns/{id}/ready-characters`: os personagens prontos que a pessoa vê. */
export interface PersonagemPronto {
  id: string
  name: string
  portraitUrl: string | null
  /** Só a parte do `data` que a linha de resumo do sistema lê. */
  summary: Record<string, unknown>
  available: boolean
  /** Só para o mestre: quem vê; `null` é a mesa toda. */
  viewerIds: string[] | null
  takenBy: { userId: string; name: string; nick: string; avatarUrl: string | null } | null
  updatedAt: string
}

/** Dentro da chave das fichas: o que recarrega a lista de fichas recarrega esta também. */
export const chaveDosProntos = (campanhaId: string) =>
  [...chaveDasFichas(campanhaId), 'prontos'] as const

/** Mestre: todos; jogador: os disponíveis para ele e o que está com ele. */
export function useProntos(campanhaId: string) {
  return useQuery({
    queryKey: chaveDosProntos(campanhaId),
    queryFn: ({ signal }) =>
      api<PersonagemPronto[]>(`/api/campaigns/${campanhaId}/ready-characters`, { signal }),
    refetchOnWindowFocus: true,
  })
}

/** `PUT /api/characters/{id}/ready`: marca como personagem pronto (ou NPC), liga e diz quem vê. */
export function disponibilizarFicha(
  id: string,
  dados: { isReady: boolean; available: boolean; viewerIds: string[] | null },
) {
  return api<void>(`/api/characters/${id}/ready`, { method: 'PUT', body: dados })
}

/** O mestre liga ou desliga vários de uma vez; quem vê cada um não muda. */
export const ligarProntos = (campanhaId: string, characters: string[], available: boolean) =>
  api<void>(`/api/campaigns/${campanhaId}/ready-characters`, {
    method: 'PUT',
    body: { characters, available },
  })

/** O jogador escolhe o personagem pronto: a própria ficha passa a ser dele. */
export const escolherPronto = (id: string) =>
  api<void>(`/api/characters/${id}/take`, { method: 'POST' })

/** O jogador devolve, ou o mestre pega de volta. */
export const devolverPronto = (id: string) =>
  api<void>(`/api/characters/${id}/return`, { method: 'POST' })
