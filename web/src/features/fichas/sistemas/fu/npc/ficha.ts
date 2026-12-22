import type { Remendo } from '../../../remendo'
import type { Afinidade, Atributo, DadosFu } from '../dados'
import { STATUS } from '../dados'
import { TIPOS_DE_DANO } from '../equipamento'
import {
  AFINIDADES_DE_NPC,
  atributosDoNpc,
  calcularNpc,
  npcVazio,
  type AfinidadeDeNpc,
  type DadosDoNpc,
  type NpcCalculado,
} from './modelo'

/**
 * A ficha de NPC simplificado (`kind` = `npc`, passo 18) vista como o modelo do NPC (`modelo.ts`) e de
 * volta. Funções puras: o motor (`regras.ts`) e os cards leem os números daqui.
 */

export const ehNpc = (d: Pick<DadosFu, 'kind'>) => d.kind === 'npc'

/** Os Pontos de Ultima de cada tipo de Villain (livro, p. 101). */
export const ULTIMA_DO_VILAO = { none: 0, minor: 5, major: 10, supreme: 15 } as const
export type NivelDeVilao = keyof typeof ULTIMA_DO_VILAO
export const NOME_DO_VILAO: Record<NivelDeVilao, string> = {
  none: 'NPC comum',
  minor: 'Vilão menor',
  major: 'Vilão maior',
  supreme: 'Vilão supremo',
}

/** A ficha como o modelo de NPC (nome só quando vier de fora). */
export function modeloDaFicha(d: DadosFu, nome = ''): DadosDoNpc {
  const n = d.npc
  return {
    ...npcVazio(nome),
    level: d.level,
    species: n.species,
    rank: n.rank,
    replaces: n.replaces,
    attributes: { ...d.attributes },
    raises: [...n.raises],
    affinities: Object.fromEntries(
      TIPOS_DE_DANO.flatMap((t) => {
        const a = d.affinities[t]
        return a && (AFINIDADES_DE_NPC as readonly string[]).includes(a) ? [[t, a]] : []
      }),
    ) as DadosDoNpc['affinities'],
    immunities: STATUS.filter((s) => d.statusImmunities[s]),
    attacks: n.attacks.map((a) => ({
      ...a,
      attributes: [...a.attributes] as [Atributo, Atributo],
    })),
    spells: n.spells.map((s) => ({ ...s })),
    specials: n.specials.map((s) => ({ ...s })),
    adjust: { ...n.adjust },
  }
}

/** Os números do NPC (PV, PM, Defense, Initiative, ataques). */
export const calculoDaFicha = (d: DadosFu): NpcCalculado => calcularNpc(modeloDaFicha(d))

/** O dado base de agora de um atributo do NPC (já com os aumentos dos níveis 20, 40 e 60). */
export const dadoBaseDoNpc = (d: DadosFu, a: Atributo) =>
  atributosDoNpc(d.attributes, d.npc.raises, d.level)[a]

/** De volta: o remendo da ficha para o que o editor do modelo mudou. */
export function remendoDoModelo(m: DadosDoNpc): Remendo<DadosFu> {
  const afinidades = Object.fromEntries(
    TIPOS_DE_DANO.map((t) => [t, (m.affinities[t] || null) as Afinidade | null]),
  )
  return {
    level: m.level,
    attributes: m.attributes,
    affinities: afinidades,
    statusImmunities: Object.fromEntries(
      STATUS.map((s) => [s, m.immunities.includes(s)]),
    ) as Record<(typeof STATUS)[number], boolean>,
    npc: {
      species: m.species,
      rank: m.rank,
      replaces: m.replaces,
      raises: m.raises,
      attacks: m.attacks,
      spells: m.spells,
      specials: m.specials,
      adjust: m.adjust,
    },
  } as Remendo<DadosFu>
}

/** O nome da afinidade do modelo no tipo da ficha. */
export const afinidadeDaFicha = (a: AfinidadeDeNpc | ''): Afinidade | null => (a ? a : null)

// ---------------------------------------------------------------- Villain

/** Os Pontos de Ultima atuais (null = cheios, o valor do tipo de Villain). */
export function ultimaAtual(d: DadosFu): number {
  const v = d.npc.villain
  if (v.sharedWith) return Math.max(0, v.sharedUltima - v.owed)
  const teto = ULTIMA_DO_VILAO[v.tier]
  return v.ultima == null ? teto : Math.max(0, Math.min(15, v.ultima))
}

export const ehVilao = (d: DadosFu) =>
  ehNpc(d) && (d.npc.villain.tier !== 'none' || !!d.npc.villain.sharedWith)

/**
 * Gasta os Pontos de Ultima de outro Vilão (Atlas Natural Fantasy, p. 174): evoca Traços e se Recupera,
 * mas não Foge. Os gastos ficam em `owed` até a ficha aberta descontar na do Vilão.
 */
export const compartilhaUltima = (d: DadosFu) => ehNpc(d) && !!d.npc.villain.sharedWith

/**
 * Com 0 Pontos de Ultima o Villain vira um NPC comum (p. 101) até o mestre escalonar: aqui,
 * "Villain de verdade" = o tipo definido e ainda com pontos.
 */
export const vilaoAtivo = (d: DadosFu) => ehVilao(d) && ultimaAtual(d) > 0

/** Gasta Pontos de Ultima (Fuga, Evocar Traço, Recuperação) e soma ao contador da sessão. */
export function gastarUltima(d: DadosFu, pontos = 1): Remendo<DadosFu> {
  const gasta = Math.min(pontos, ultimaAtual(d))
  if (d.npc.villain.sharedWith) return { npc: { villain: { owed: d.npc.villain.owed + gasta } } }
  return {
    npc: { villain: { ultima: ultimaAtual(d) - gasta, spent: d.npc.villain.spent + gasta } },
  }
}

/** O próximo tipo de Villain no Escalonamento (p. 102): menor → maior → supremo. */
export const proximoNivelDeVilao = (t: NivelDeVilao): NivelDeVilao | null =>
  t === 'minor' ? 'major' : t === 'major' ? 'supreme' : null

/** Escalona: sobe o tipo e os Pontos de Ultima voltam ao valor novo (p. 102). */
export function escalonar(d: DadosFu): Remendo<DadosFu> | null {
  const prox = proximoNivelDeVilao(d.npc.villain.tier)
  if (!prox) return null
  return { npc: { villain: { tier: prox, ultima: ULTIMA_DO_VILAO[prox] } } }
}

/**
 * Recuperação (p. 101): uma ação e 1 Ponto de Ultima; sai de todas as condições e recupera 50 PM
 * (as funções de HP/MP ficam em `regras.ts`; aqui só as condições).
 */
export const SEM_CONDICOES: Remendo<DadosFu> = {
  statuses: {
    slow: false,
    dazed: false,
    weak: false,
    shaken: false,
    enraged: false,
    poisoned: false,
  },
}
