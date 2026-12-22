import type { Afinidade, DadosFu, Status } from '../dados'
import { TIPOS_DE_DANO } from '../equipamento'
import type { EspecieDeNpc } from './modelo'

/**
 * As regras de cada espécie de NPC (livro, p. 304–305), em funções puras. A escolha de tipos de dano
 * (Demônio: dois Resistentes; Elemental: um Imune a mais; Planta: um Vulnerável) fica em
 * `npc.choices`, na ordem em que o livro pede.
 */

export interface RegraDaEspecie {
  /** Afinidades fixas. */
  afinidades: Partial<Record<(typeof TIPOS_DE_DANO)[number], Afinidade>>
  /** Condições a que a espécie é imune. */
  imunidades: Status[]
  /** A escolha de tipos de dano: quantos, a afinidade que dão e os tipos permitidos. */
  escolha: null | { quantos: number; afinidade: Afinidade; entre: readonly string[] }
  /** O texto da regra, com palavras nossas. */
  texto: string
}

const todos: readonly string[] = TIPOS_DE_DANO

export const REGRAS_DA_ESPECIE: Record<EspecieDeNpc, RegraDaEspecie> = {
  construct: {
    afinidades: { poison: 'immune', earth: 'resistant' },
    imunidades: ['poisoned'],
    escolha: null,
    texto: 'Imune a dano de veneno, Resistente a dano de terra e não pode ser envenenado.',
  },
  demon: {
    afinidades: {},
    imunidades: [],
    escolha: { quantos: 2, afinidade: 'resistant', entre: todos },
    texto: 'Resistente a dois tipos de dano à escolha do mestre.',
  },
  elemental: {
    afinidades: { poison: 'immune' },
    imunidades: ['poisoned'],
    escolha: { quantos: 1, afinidade: 'immune', entre: todos },
    texto: 'Imune a dano de veneno e a um segundo tipo à escolha; não pode ser envenenado.',
  },
  beast: {
    afinidades: {},
    imunidades: [],
    escolha: null,
    texto: 'Não pode adquirir o poder Usar Equipamento.',
  },
  humanoid: {
    afinidades: {},
    imunidades: [],
    escolha: null,
    texto:
      'Tem o poder Usar Equipamento de graça. No Atlas Techno Fantasy (p. 64), NPCs não usam equipamento nem tecnosferas e o humanoide ganha um poder a mais no lugar.',
  },
  monster: {
    afinidades: {},
    imunidades: [],
    escolha: null,
    texto: 'Sem regras especiais.',
  },
  undead: {
    afinidades: { dark: 'immune', poison: 'immune', light: 'vulnerable' },
    imunidades: ['poisoned'],
    escolha: null,
    texto:
      'Imune a dano de trevas e de veneno, Vulnerável a luz e não pode ser envenenado. Se um efeito (Arcano, poção, feitiço) o curaria, quem gerou o efeito pode, em vez disso, tirar PV iguais à metade do que ele recuperaria.',
  },
  plant: {
    afinidades: {},
    imunidades: ['shaken', 'dazed', 'enraged'],
    escolha: { quantos: 1, afinidade: 'vulnerable', entre: ['air', 'fire', 'ice', 'bolt'] },
    texto:
      'Não pode ficar abalada, atordoada nem enfurecida e é Vulnerável a ar, fogo, gelo ou raio (um à escolha).',
  },
}

/** As afinidades que a espécie dá, com as escolhas já aplicadas. */
export function afinidadesDaEspecie(
  especie: EspecieDeNpc,
  escolhas: string[],
): { tipo: (typeof TIPOS_DE_DANO)[number]; afinidade: Afinidade }[] {
  const regra = REGRAS_DA_ESPECIE[especie]
  const r = Object.entries(regra.afinidades).map(([tipo, afinidade]) => ({
    tipo: tipo as (typeof TIPOS_DE_DANO)[number],
    afinidade: afinidade as Afinidade,
  }))
  if (regra.escolha)
    for (const t of escolhas.slice(0, regra.escolha.quantos))
      if (regra.escolha.entre.includes(t))
        r.push({ tipo: t as (typeof TIPOS_DE_DANO)[number], afinidade: regra.escolha.afinidade })
  return r
}

export const imunidadesDaEspecie = (especie: EspecieDeNpc): Status[] =>
  REGRAS_DA_ESPECIE[especie].imunidades

/** A espécie da ficha, só quando é NPC simplificado. */
export const especieDaFicha = (d: Pick<DadosFu, 'kind' | 'npc'>) =>
  d.kind === 'npc' ? d.npc.species : null
