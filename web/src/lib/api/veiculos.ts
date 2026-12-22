import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEventoDaCampanha, useReconexaoDaCampanha } from '@/lib/tempo-real/campanha'
import { api } from './client'
import { chaveDaCampanha } from './campanhas'

export type PapelNoVeiculo = 'crew' | 'solo'

/** O estado do Veículo de Grupo na batalha (`battle`). `hp` e `mp` null = cheios. */
export interface BatalhaDoVeiculo {
  active: boolean
  /** Id da ficha → papel. */
  crew: Record<string, PapelNoVeiculo>
  hp: number | null
  mp: number | null
  statuses: Record<string, boolean>
  surrendered: boolean
}

/** Um Veículo de Grupo da campanha (`GET /api/campaigns/{id}/vehicles`). */
export interface VeiculoDeGrupo {
  id: string
  name: string
  /** A ficha de NPC simplificada (`fu/npc/modelo.ts`); a API só lê o `level`. */
  data: Record<string, unknown>
  battle: Partial<BatalhaDoVeiculo>
  updatedAt: string
}

export const MAXIMO_DE_VEICULOS = 5

export const chaveDosVeiculos = (campanhaId: string) =>
  [...chaveDaCampanha(campanhaId), 'vehicles'] as const

/** Os Veículos de Grupo da campanha, ao vivo (`VehiclesChanged`). */
export function useVeiculos(campanhaId: string, ligado = true) {
  const queryClient = useQueryClient()
  const recarregar = () =>
    void queryClient.invalidateQueries({ queryKey: chaveDosVeiculos(campanhaId) })
  useEventoDaCampanha('VehiclesChanged', ({ campaignId }) => {
    if (campaignId === campanhaId) recarregar()
  })
  useReconexaoDaCampanha(recarregar)
  return useQuery({
    queryKey: chaveDosVeiculos(campanhaId),
    queryFn: ({ signal }) =>
      api<VeiculoDeGrupo[]>(`/api/campaigns/${campanhaId}/vehicles`, { signal }),
    enabled: ligado,
  })
}

const base = (campanhaId: string) => `/api/campaigns/${campanhaId}/vehicles`

export const criarVeiculo = (campanhaId: string, name: string, data: unknown) =>
  api<VeiculoDeGrupo>(base(campanhaId), { method: 'POST', body: { name, data } })

export const editarVeiculo = (campanhaId: string, id: string, name: string, data: unknown) =>
  api<VeiculoDeGrupo>(`${base(campanhaId)}/${id}`, { method: 'PUT', body: { name, data } })

/** "Atualizar no porto": o nível vira o maior do grupo (só o mestre). */
export const atualizarNoPorto = (campanhaId: string, id: string) =>
  api<VeiculoDeGrupo>(`${base(campanhaId)}/${id}/dock`, { method: 'POST' })

export const apagarVeiculo = (campanhaId: string, id: string) =>
  api<void>(`${base(campanhaId)}/${id}`, { method: 'DELETE' })

/** Liga ou desliga o modo veículo (só o mestre; ligar zera o estado da batalha). */
export const mudarModoDoVeiculo = (campanhaId: string, id: string, active: boolean) =>
  api<VeiculoDeGrupo>(`${base(campanhaId)}/${id}/battle/mode`, { method: 'PUT', body: { active } })

/** Declara o papel de uma ficha (`null` tira da tripulação). */
export const declararPapelNoVeiculo = (
  campanhaId: string,
  id: string,
  characterId: string,
  role: PapelNoVeiculo | null,
) =>
  api<VeiculoDeGrupo>(`${base(campanhaId)}/${id}/battle/crew`, {
    method: 'PUT',
    body: { characterId, role },
  })

/** Muda `hp`, `mp`, `statuses` ou `surrendered` do veículo na batalha (qualquer membro). */
export const mudarEstadoDoVeiculo = (
  campanhaId: string,
  id: string,
  state: Partial<BatalhaDoVeiculo>,
) =>
  api<VeiculoDeGrupo>(`${base(campanhaId)}/${id}/battle/state`, { method: 'PUT', body: { state } })
