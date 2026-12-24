import type { Remendo } from '../../remendo'
import { efeitoDoArcano } from './arcanos'
import { efeitoPassivoDoJardim } from './natural/jardim'
import { PV_A_MAIS_DA_ANFIBIA } from './techno/terioformas'
import { calculoDaFicha, dadoBaseDoNpc } from './npc/ficha'
import {
  bonusDaFicha,
  dadoMaiorPorTecnologia,
  defesaDaPlacophora,
  defesaFixaDaArmadura,
  defesaMagicaFixaDoVeiculo,
  imuneAoStatus,
  parcelasDaFicha,
  temHeroica,
  type Bonus,
} from './motor'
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
 *
 * O `bonus` de cada conta, quando não vem, é o das classes, Skills e Heroic Skills da ficha
 * (`bonusDaFicha`, em `motor.ts`); o equipamento soma a partir do passo 6.
 */

export type { Bonus } from './motor'

/** Que atributos cada status baixa (um tamanho de dado cada). */
export const ATRIBUTOS_DO_STATUS: Record<Status, Atributo[]> = {
  slow: ['dex'],
  dazed: ['ins'],
  weak: ['mig'],
  shaken: ['wlp'],
  enraged: ['dex', 'ins'],
  poisoned: ['mig', 'wlp'],
}

/**
 * Os status ligados que baixam este atributo. Status a que o personagem é imune não conta (p. 94:
 * quem fica imune a um status que já tem se recupera na hora).
 */
export const statusQueBaixam = (d: DadosFu, atributo: Atributo): Status[] =>
  (Object.keys(ATRIBUTOS_DO_STATUS) as Status[]).filter(
    (s) => d.statuses[s] && ATRIBUTOS_DO_STATUS[s].includes(atributo) && !imuneAoStatus(d, s),
  )

/**
 * O dado atual: o base menos um tamanho por status (status diferentes somam), nunca abaixo de d6. Com o
 * Arcano do Grimório invocado, o dado de INS conta como um tamanho maior (até d12) antes dos status.
 */
export const dadoAtual = (d: DadosFu, atributo: Atributo): Dado => {
  const maior =
    (atributo === 'ins' && efeitoDoArcano(d).insMaior) ||
    efeitoPassivoDoJardim(d)?.dadosMaiores.includes(atributo) ||
    dadoMaiorPorTecnologia(d, atributo) ||
    d.invoker.boost === atributo ||
    // Efeitos que duram (passo E): Encorajar.
    d.temporaryEffects.some((t) => t.kind === 'sizeUp' && t.attribute === atributo)
  const basico = baseDoAtributo(d, atributo)
  const base = maior ? Math.min(12, basico + 2) : basico
  return Math.max(6, base - 2 * statusQueBaixam(d, atributo).length) as Dado
}

export const dadosAtuais = (d: DadosFu): Record<Atributo, Dado> =>
  Object.fromEntries(ATRIBUTOS.map((a) => [a, dadoAtual(d, a)])) as Record<Atributo, Dado>

// ---------------------------------------------------------------- HP, MP, IP

/** O dado base do atributo: o escolhido (no NPC, já com os aumentos dos níveis 20, 40 e 60). */
export const baseDoAtributo = (d: DadosFu, atributo: Atributo): Dado =>
  d.kind === 'npc' ? dadoBaseDoNpc(d, atributo) : d.attributes[atributo]

/**
 * HP máximo: nível + 5 × o dado base de MIG + bônus. Status não mudam. O NPC simplificado usa a
 * conta dele (2 × nível + 5 × MIG; elite em dobro, campeão × soldados; p. 295 e 303).
 */
export const hpMaximo = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) =>
  d.kind === 'npc'
    ? calculoDaFicha(d).hpMax + (bonus.hp ?? 0)
    : d.level + 5 * d.attributes.mig + (bonus.hp ?? 0)

/** MP máximo: nível + 5 × o dado base de WLP + bônus (NPC: campeão em dobro). */
export const mpMaximo = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) =>
  d.kind === 'npc'
    ? calculoDaFicha(d).mpMax + (bonus.mp ?? 0)
    : d.level + 5 * d.attributes.wlp + (bonus.mp ?? 0)

/** IP máximo: 6 + bônus. */
export const ipMaximo = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) => 6 + (bonus.ip ?? 0)

/**
 * A conta do máximo com os números da ficha: "5 (nível) + 30 (5 × d6 de Vigor) + 5 (Tecnosferas)". Só
 * para o personagem: o NPC simplificado tem outra conta.
 */
export function contaDoMaximo(d: DadosFu, m: Medida): string {
  const base =
    m === 'ip'
      ? '6 (de todo personagem)'
      : `${d.level} (nível) + ${
          m === 'hp'
            ? `${5 * d.attributes.mig} (5 × d${d.attributes.mig} de Vigor)`
            : `${5 * d.attributes.wlp} (5 × d${d.attributes.wlp} de Vontade)`
        }`
  const parcelas = parcelasDaFicha(d)[m]
  return parcelas
    .filter((p) => p.valor)
    .reduce((s, p) => `${s} ${p.valor > 0 ? '+' : '−'} ${Math.abs(p.valor)} (${p.origem})`, base)
}

/** Crisis: metade do HP máximo, para baixo. */
export const limiteDaCrisis = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) =>
  Math.floor(hpMaximo(d, bonus) / 2)

export type Medida = 'hp' | 'mp' | 'ip'

export const maximoDa = (d: DadosFu, m: Medida, bonus: Bonus = bonusDaFicha(d)) =>
  m === 'hp' ? hpMaximo(d, bonus) : m === 'mp' ? mpMaximo(d, bonus) : ipMaximo(d, bonus)

/**
 * O valor atual (null na ficha = cheio), entre 0 e o máximo. HP e MP podem estar acima do máximo (até
 * 150%) por uma cura com Dosagem Precisa; o fim da cena traz de volta ao máximo.
 */
export const atualDa = (d: DadosFu, m: Medida, bonus: Bonus = bonusDaFicha(d)) => {
  const max = maximoDa(d, m, bonus)
  const atual = d[m].current
  return atual == null ? max : Math.max(0, Math.min(m === 'ip' ? max : tetoDaDosagem(max), atual))
}

/**
 * Dosagem Precisa (Atlas Natural Fantasy, p. 163): as poções e iguarias que a criatura cria e os feitiços
 * que lança fazem os alvos recuperarem HP e MP além do máximo, até 150%.
 */
export const tetoDaDosagem = (max: number) => Math.floor(max * 1.5)

/** A ficha tem a Dosagem Precisa (as curas que ela causa passam do máximo). */
export const temDosagemPrecisa = (d: DadosFu) => temHeroica(d, 'precise-dosage') > 0

/** HP atual maior que zero e igual ou menor que a Crisis. */
export const emCrisis = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) => {
  const hp = atualDa(d, 'hp', bonus)
  return hp > 0 && hp <= limiteDaCrisis(d, bonus)
}

/**
 * Grava o novo valor (cheio volta a null, para acompanhar o máximo). `acima` = cura com Dosagem Precisa:
 * pode passar do máximo, até 150%. Sem ela, nada sobe acima do máximo, mas o que já estava acima fica.
 */
const gravar = (
  d: DadosFu,
  m: Medida,
  valor: number,
  bonus: Bonus,
  acima = false,
): Remendo<DadosFu> => {
  const max = maximoDa(d, m, bonus)
  const teto = m === 'ip' ? max : acima ? tetoDaDosagem(max) : Math.max(max, atualDa(d, m, bonus))
  const novo = Math.max(0, Math.min(teto, valor))
  return { [m]: { current: novo === max ? null : novo } }
}

/** Muda o atual direto (o número digitado no campo; HP e MP aceitam até 150%, para a Dosagem Precisa). */
export const definir = (d: DadosFu, m: Medida, valor: number, bonus: Bonus = bonusDaFicha(d)) =>
  gravar(d, m, valor, bonus, true)

/** Perde pontos (dano no HP, gastar MP ou IP), sem ficar abaixo de 0. */
export const perder = (d: DadosFu, m: Medida, pontos: number, bonus: Bonus = bonusDaFicha(d)) =>
  gravar(d, m, atualDa(d, m, bonus) - Math.max(0, pontos), bonus)

/**
 * Recupera pontos (cura, MP, IP), sem passar do máximo; com `acima` (cura de quem tem Dosagem Precisa),
 * até 150% no HP e no MP. Com a terioforma Anfíbia manifestada, toda recuperação de PV soma 5.
 */
export const recuperar = (
  d: DadosFu,
  m: Medida,
  pontos: number,
  bonus: Bonus = bonusDaFicha(d),
  acima = false,
) =>
  gravar(
    d,
    m,
    atualDa(d, m, bonus) +
      Math.max(0, pontos) +
      (m === 'hp' && pontos > 0 && d.mutant.active.includes('amphibian')
        ? PV_A_MAIS_DA_ANFIBIA
        : 0),
    bonus,
    acima,
  )

// ---------------------------------------------------------------- defesas

/**
 * Defense: o tamanho do dado atual de DEX, ou a Defense fixa da armadura marcial (p. 127), + os
 * bônus (armadura leve, escudo, acessório, Skills).
 */
export const defense = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) =>
  Math.max(
    defesaFixaDaArmadura(d)?.valor ?? dadoAtual(d, 'dex'),
    // Placophora (Mutant): a Defense vale 13 + metade do SL, se for melhor que a atual.
    defesaDaPlacophora(d)?.valor ?? 0,
  ) +
  (bonus.defense ?? 0) +
  (d.kind === 'npc' ? d.npc.adjust.defense : 0)

/** Magic Defense: o tamanho do dado atual de INS + armadura, escudo, acessório e Skills. */
export const magicDefense = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) =>
  (defesaMagicaFixaDoVeiculo(d)?.valor ?? dadoAtual(d, 'ins')) +
  (bonus.magicDefense ?? 0) +
  (d.kind === 'npc' ? d.npc.adjust.magicDefense : 0)

/** Modificador de Initiative: 0, mudado por armadura, escudo e Skills. */
export const initiative = (d: DadosFu, bonus: Bonus = bonusDaFicha(d)) =>
  (d.kind === 'npc' ? (calculoDaFicha(d).iniciativa ?? 0) : 0) + (bonus.initiative ?? 0)

// ---------------------------------------------------------------- Bonds

/** Força do Bond: quantas emoções ele tem (0 a 3). */
export const forcaDoBond = (b: Bond) =>
  PARES_DE_EMOCAO.reduce((n, [a, c]) => n + (b[a] || b[c] ? 1 : 0), 0)

// ---------------------------------------------------------------- nível e XP

export const XP_POR_NIVEL = 10
export const NIVEL_MAXIMO = 50

/** Dá para subir de nível: 10 XP ou mais e abaixo do nível 50 (o subir em si: `niveis.ts`). */
/**
 * Tem XP para subir. Com classes inatas (Tecnosferas, Atlas Techno Fantasy p. 134), no nível 50 ainda dá
 * para gastar XP e investir o nível numa classe inata ou mnemosfera, sem subir o nível do personagem.
 */
export const podeSubirDeNivel = (d: DadosFu, inatas = false) =>
  d.exp >= XP_POR_NIVEL && (d.level < NIVEL_MAXIMO || inatas)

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
