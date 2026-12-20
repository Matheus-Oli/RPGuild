import { avancarClock, criarClock } from '@/lib/api/clocks'
import { criarFicha, type Ficha } from '@/lib/api/fichas'
import { dadosIniciais } from '../dados'
import type { NivelDeVilao } from '../npc/ficha'
import { criarDadosDoModelo, type GrupoDeNpc, type ModeloDeNpc } from './modelo'

/**
 * Um antagonista ambiental (Atlas Natural Fantasy, p. 174): ficha de NPC Vilão em branco, marcada como
 * ambiental. O livro não traz números: o mestre monta a encarnação ou o cerne dele na ficha.
 */
export function criarAntagonistaAmbiental(campanhaId: string, tier: NivelDeVilao): Promise<Ficha> {
  const base = dadosIniciais()
  return criarFicha(campanhaId, {
    name: 'Antagonista ambiental',
    data: {
      ...base,
      kind: 'npc',
      npc: {
        ...base.npc,
        environmental: true,
        villain: { ...base.npc.villain, tier, ultima: null },
      },
      system: 'fu',
    },
  })
}

/** A cópia do modelo vira uma ficha de NPC comum (sem ligação com o bestiário). */
export function criarCriatura(
  campanhaId: string,
  modelo: ModeloDeNpc,
  nome?: string,
): Promise<Ficha> {
  return criarFicha(campanhaId, {
    name: (nome ?? modelo.nome).slice(0, 80),
    data: { ...criarDadosDoModelo(modelo), system: 'fu' },
  })
}

export interface GrupoCriado {
  fichas: Ficha[]
  /** A ficha que carrega o tipo de vilão (ou a primeira). */
  principal: Ficha
  clocks: number
  /** As notas dos relógios que o Clock não comporta como no livro (mais de 12 seções). */
  notas: string[]
}

/** Cria todas as fichas do grupo (e os Clocks) na campanha. */
export async function criarGrupo(campanhaId: string, grupo: GrupoDeNpc): Promise<GrupoCriado> {
  const fichas: Ficha[] = []
  let principal: Ficha | null = null
  for (const membro of grupo.membros) {
    const n = membro.quantidade ?? 1
    for (let i = 1; i <= n; i++) {
      const nome = n > 1 ? `${membro.modelo.nome} ${i}` : membro.modelo.nome
      const ficha = await criarCriatura(campanhaId, membro.modelo, nome)
      fichas.push(ficha)
      if (!principal && membro.modelo.vilao) principal = ficha
    }
  }
  for (const r of grupo.relogios ?? []) {
    const clock = await criarClock(campanhaId, {
      name: r.nome,
      type: r.tipo,
      sections: r.secoes,
      visibleToPlayers: r.visivel,
    })
    if (r.iniciais) await avancarClock(campanhaId, clock.id, r.iniciais)
  }
  return {
    fichas,
    principal: principal ?? fichas[0],
    clocks: grupo.relogios?.length ?? 0,
    notas: (grupo.relogios ?? []).flatMap((r) => (r.nota ? [`${r.nome}: ${r.nota}`] : [])),
  }
}
