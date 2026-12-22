import type { BatalhaDoVeiculo, VeiculoDeGrupo } from '@/lib/api/veiculos'
import { calcularNpc, normalizarNpc, PERFIL_DO_VEICULO, type DadosDoNpc } from './modelo'

/** A ficha do Veículo de Grupo lida como NPC. */
export const npcDoVeiculo = (v: VeiculoDeGrupo): DadosDoNpc => ({
  ...normalizarNpc(v.data),
  species: 'construct',
  rank: 'soldier',
})

export const tripulacaoDoVeiculo = (v: VeiculoDeGrupo) => Object.keys(v.battle.crew ?? {})

export interface EstadoDoVeiculo {
  npc: DadosDoNpc
  /** PV da ficha (por tripulante). */
  hpDaFicha: number
  tripulantes: number
  hpMax: number
  hp: number
  crise: number
  emCrise: boolean
  mpMax: number
  mp: number
  rendido: boolean
  ativo: boolean
}

/**
 * O veículo na batalha (livro, p. 67): PV máximo = PV da ficha × tripulantes, Crisis na metade, PV e PM
 * cheios ao entrar, sem condições; com 0 PV ele se rende.
 */
export function estadoDoVeiculo(v: VeiculoDeGrupo): EstadoDoVeiculo {
  const npc = npcDoVeiculo(v)
  const c = calcularNpc(npc, PERFIL_DO_VEICULO)
  const b: Partial<BatalhaDoVeiculo> = v.battle
  const tripulantes = Math.max(1, tripulacaoDoVeiculo(v).length)
  const hpMax = c.hpMax * tripulantes
  const hp = Math.max(0, Math.min(hpMax, b.hp ?? hpMax))
  const mp = Math.max(0, Math.min(c.mpMax, b.mp ?? c.mpMax))
  return {
    npc,
    hpDaFicha: c.hpMax,
    tripulantes,
    hpMax,
    hp,
    crise: Math.floor(hpMax / 2),
    emCrise: hp > 0 && hp <= Math.floor(hpMax / 2),
    mpMax: c.mpMax,
    mp,
    rendido: !!b.surrendered || hp <= 0,
    ativo: !!b.active,
  }
}
