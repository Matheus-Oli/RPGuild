import type { Remendo } from '../../remendo'
import {
  ATRIBUTOS,
  PARES_DE_EMOCAO,
  type Atributo,
  type Bond,
  type Dado,
  type DadosFu,
  type Status,
} from './dados'

/**
 * As contas da ficha de Fabula Ultima (funções puras). Páginas do livro básico: atributos e status
 * p. 36, 94 e 162; HP, MP, Crisis e IP p. 37, 84–90, 104 e 163; Defense e Initiative p. 164; Bonds
 * p. 56–57; XP e níveis p. 226–228.
 */

/** Bônus que classes, Skills e equipamento somam nos números (vazios até os passos 5 e 6). */
export interface Bonus {
  hp?: number
  mp?: number
  ip?: number
  defense?: number
  magicDefense?: number
  initiative?: number
}

/** Que atributos cada status baixa (um tamanho de dado cada). */
export const ATRIBUTOS_DO_STATUS: Record<Status, Atributo[]> = {
  slow: ['dex'],
  dazed: ['ins'],
  weak: ['mig'],
  shaken: ['wlp'],
  enraged: ['dex', 'ins'],
  poisoned: ['mig', 'wlp'],
}

/** Os status ligados que baixam este atributo. */
export const statusQueBaixam = (d: DadosFu, atributo: Atributo): Status[] =>
  (Object.keys(ATRIBUTOS_DO_STATUS) as Status[]).filter(
    (s) => d.statuses[s] && ATRIBUTOS_DO_STATUS[s].includes(atributo),
  )

/** O dado atual: o base menos um tamanho por status (status diferentes somam), nunca abaixo de d6. */
export const dadoAtual = (d: DadosFu, atributo: Atributo): Dado =>
  Math.max(6, d.attributes[atributo] - 2 * statusQueBaixam(d, atributo).length) as Dado

export const dadosAtuais = (d: DadosFu): Record<Atributo, Dado> =>
  Object.fromEntries(ATRIBUTOS.map((a) => [a, dadoAtual(d, a)])) as Record<Atributo, Dado>

// ---------------------------------------------------------------- HP, MP, IP

/** HP máximo: nível + 5 × o dado base de MIG + bônus. Status não mudam. */
export const hpMaximo = (d: DadosFu, bonus: Bonus = {}) =>
  d.level + 5 * d.attributes.mig + (bonus.hp ?? 0)

/** MP máximo: nível + 5 × o dado base de WLP + bônus. */
export const mpMaximo = (d: DadosFu, bonus: Bonus = {}) =>
  d.level + 5 * d.attributes.wlp + (bonus.mp ?? 0)

/** IP máximo: 6 + bônus. */
export const ipMaximo = (_d: DadosFu, bonus: Bonus = {}) => 6 + (bonus.ip ?? 0)

/** Crisis: metade do HP máximo, para baixo. */
export const limiteDaCrisis = (d: DadosFu, bonus: Bonus = {}) => Math.floor(hpMaximo(d, bonus) / 2)

export type Medida = 'hp' | 'mp' | 'ip'

export const maximoDa = (d: DadosFu, m: Medida, bonus: Bonus = {}) =>
  m === 'hp' ? hpMaximo(d, bonus) : m === 'mp' ? mpMaximo(d, bonus) : ipMaximo(d, bonus)

/** O valor atual (null na ficha = cheio), entre 0 e o máximo. */
export const atualDa = (d: DadosFu, m: Medida, bonus: Bonus = {}) => {
  const max = maximoDa(d, m, bonus)
  const atual = d[m].current
  return atual == null ? max : Math.max(0, Math.min(max, atual))
}

/** HP atual maior que zero e igual ou menor que a Crisis. */
export const emCrisis = (d: DadosFu, bonus: Bonus = {}) => {
  const hp = atualDa(d, 'hp', bonus)
  return hp > 0 && hp <= limiteDaCrisis(d, bonus)
}

/** Grava o novo valor (cheio volta a null, para acompanhar o máximo). */
const gravar = (d: DadosFu, m: Medida, valor: number, bonus: Bonus): Remendo<DadosFu> => {
  const max = maximoDa(d, m, bonus)
  const novo = Math.max(0, Math.min(max, valor))
  return { [m]: { current: novo >= max ? null : novo } }
}

/** Muda o atual direto (o número digitado no campo). */
export const definir = (d: DadosFu, m: Medida, valor: number, bonus: Bonus = {}) =>
  gravar(d, m, valor, bonus)

/** Perde pontos (dano no HP, gastar MP ou IP), sem ficar abaixo de 0. */
export const perder = (d: DadosFu, m: Medida, pontos: number, bonus: Bonus = {}) =>
  gravar(d, m, atualDa(d, m, bonus) - Math.max(0, pontos), bonus)

/** Recupera pontos (cura, MP, IP), sem passar do máximo. */
export const recuperar = (d: DadosFu, m: Medida, pontos: number, bonus: Bonus = {}) =>
  gravar(d, m, atualDa(d, m, bonus) + Math.max(0, pontos), bonus)

// ---------------------------------------------------------------- defesas

/** Defense: o tamanho do dado atual de DEX (+ armadura e escudo, no passo 6). */
export const defense = (d: DadosFu, bonus: Bonus = {}) => dadoAtual(d, 'dex') + (bonus.defense ?? 0)

/** Magic Defense: o tamanho do dado atual de INS (+ armadura e escudo, no passo 6). */
export const magicDefense = (d: DadosFu, bonus: Bonus = {}) =>
  dadoAtual(d, 'ins') + (bonus.magicDefense ?? 0)

/** Modificador de Initiative: 0, mudado por armadura, escudo e Skills. */
export const initiative = (_d: DadosFu, bonus: Bonus = {}) => bonus.initiative ?? 0

// ---------------------------------------------------------------- Bonds

/** Força do Bond: quantas emoções ele tem (0 a 3). */
export const forcaDoBond = (b: Bond) =>
  PARES_DE_EMOCAO.reduce((n, [a, c]) => n + (b[a] || b[c] ? 1 : 0), 0)

// ---------------------------------------------------------------- nível e XP

export const XP_POR_NIVEL = 10
export const NIVEL_MAXIMO = 50

/** Dá para subir de nível: 10 XP ou mais e abaixo do nível 50. */
export const podeSubirDeNivel = (d: DadosFu) => d.exp >= XP_POR_NIVEL && d.level < NIVEL_MAXIMO

/**
 * Sobe um nível gastando 10 XP (só nível e XP; classes e os atributos dos níveis 20 e 40 chegam no
 * passo 5). HP e MP atuais ficam como estão; o máximo sobe 1 pelo nível.
 */
export const subirDeNivel = (d: DadosFu): Remendo<DadosFu> =>
  podeSubirDeNivel(d) ? { level: d.level + 1, exp: d.exp - XP_POR_NIVEL } : {}

// ---------------------------------------------------------------- cores

/** A cor da barra (a mesma régua do CoC e do D&D). */
export const corDaBarra = (atual: number, maximo: number) =>
  atual <= 0
    ? 'var(--vinho)'
    : maximo > 0 && atual / maximo <= 0.25
      ? 'var(--terracota)'
      : maximo > 0 && atual / maximo <= 0.5
        ? 'rgb(var(--ouro-rgb))'
        : 'var(--azul)'
