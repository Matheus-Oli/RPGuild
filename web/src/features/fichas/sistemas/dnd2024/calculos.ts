import {
  DADOS_DE_VIDA,
  type Atributo,
  type DadoDeVida,
  type DadosDnd2024,
  type Pericia,
} from './dados'
import { ATRIBUTO_DA_PERICIA } from './textos'

/**
 * As contas provisórias da ficha de D&D 2024 a partir das escolhas (`data` v2), sem o catálogo:
 * valem para a ficha sem `ref` e enquanto o catálogo carrega (o motor com o catálogo fica em
 * `motor/`). Funções puras: recebem o `data` lido e devolvem o número. Os ajustes manuais
 * (`adjustments`) somam por último.
 */

/** A cor do PV atual: azul com folga, âmbar na metade, laranja no quarto, vinho no 0. */
export const corDoPV = (atual: number, max: number) =>
  atual === 0
    ? 'var(--vinho)'
    : atual / max <= 0.25
      ? 'var(--terracota)'
      : atual / max <= 0.5
        ? 'rgb(var(--ouro-rgb))'
        : 'var(--azul)'

/** Modificador de um valor de atributo: (valor − 10) / 2, para baixo. */
export const modificador = (valor: number) => Math.floor((valor - 10) / 2)

/** Bônus de proficiência pelo nível: +2 no 1, +3 no 5, +4 no 9, +5 no 13, +6 no 17. */
export const proficiencia = (nivel: number) => 2 + Math.floor((Math.max(1, nivel) - 1) / 4)

/**
 * Soma dos ajustes de um alvo (`target` como o `Effect.target`). Ajuste com `key` só vale para
 * aquela chave (perícia, atributo); sem `key`, vale para todas.
 */
export const ajuste = (d: DadosDnd2024, alvo: string, chave?: string) =>
  d.adjustments
    .filter((a) => a.target === alvo && (!a.key || a.key === chave))
    .reduce((t, a) => t + a.value, 0)

/** Valor do atributo: base + aumentos daquele atributo + ajustes dele (teto 30). */
export const valorDoAtributo = (d: DadosDnd2024, a: Atributo) =>
  Math.min(
    30,
    d.abilities.base[a] +
      d.abilityIncreases.filter((x) => x.ability === a).reduce((t, x) => t + x.amount, 0) +
      d.adjustments
        .filter((x) => x.target === 'abilityScore' && x.key === a)
        .reduce((t, x) => t + x.value, 0),
  )

/** Penalidade da exaustão em todo teste de d20: −2 por nível (12.6). */
export const penalidadeDeExaustao = (d: DadosDnd2024) => 2 * d.exhaustion

export const modDoAtributo = (d: DadosDnd2024, a: Atributo) => modificador(valorDoAtributo(d, a))

/** Nível total: soma dos níveis das classes. */
export const nivelTotal = (d: DadosDnd2024) => d.identity.classes.reduce((t, c) => t + c.level, 0)

export const bonusDeProficiencia = (d: DadosDnd2024) => proficiencia(nivelTotal(d))

const temProficiencia = (d: DadosDnd2024, tipo: 'save' | 'skill' | 'expertise', chave: string) =>
  d.extraProficiencies.some((p) => p.type === tipo && p.key === chave)

export const proficienteNaSalvaguarda = (d: DadosDnd2024, a: Atributo) =>
  temProficiencia(d, 'save', a)

/** Nível na perícia: especialista, proficiente ou sem treino. */
export const nivelNaPericia = (d: DadosDnd2024, p: Pericia) =>
  temProficiencia(d, 'expertise', p)
    ? 'expert'
    : temProficiencia(d, 'skill', p)
      ? 'proficient'
      : 'none'

/** Salvaguarda: modificador do atributo + proficiência (se proficiente) + ajustes. */
export const salvaguarda = (d: DadosDnd2024, a: Atributo) =>
  modDoAtributo(d, a) +
  (proficienteNaSalvaguarda(d, a) ? bonusDeProficiencia(d) : 0) -
  penalidadeDeExaustao(d) +
  ajuste(d, 'savingThrow', a)

/** Teste de atributo: modificador − exaustão + ajustes. */
export const testeDoAtributo = (d: DadosDnd2024, a: Atributo) =>
  modDoAtributo(d, a) - penalidadeDeExaustao(d) + ajuste(d, 'abilityCheck', a)

/** Perícia: modificador + proficiência (proficiente) ou o dobro (especialista) + ajustes. */
export function pericia(d: DadosDnd2024, p: Pericia) {
  const nivel = nivelNaPericia(d, p)
  const vezes = nivel === 'expert' ? 2 : nivel === 'proficient' ? 1 : 0
  return (
    modDoAtributo(d, ATRIBUTO_DA_PERICIA[p]) +
    vezes * bonusDeProficiencia(d) -
    penalidadeDeExaustao(d) +
    ajuste(d, 'abilityCheck', p)
  )
}

/** Iniciativa: modificador de Destreza + ajustes. */
export const iniciativa = (d: DadosDnd2024) =>
  modDoAtributo(d, 'dex') - penalidadeDeExaustao(d) + ajuste(d, 'initiative')

/** Passiva (Percepção, Investigação, Intuição): 10 + o valor da perícia + ajustes. */
export const passiva = (d: DadosDnd2024, p: Pericia) =>
  10 + pericia(d, p) + penalidadeDeExaustao(d) + ajuste(d, 'passive', p)

/** CA sem armadura: 10 + modificador de Destreza + ajustes (a armadura vem com o motor). */
export const classeDeArmadura = (d: DadosDnd2024) => 10 + modDoAtributo(d, 'dex') + ajuste(d, 'ac')

/** PV máximo: PV de todos os níveis + mod. de CON × nível total + ajustes (mínimo 1). */
export const pvMaximo = (d: DadosDnd2024) =>
  Math.max(
    1,
    d.identity.classes.reduce((t, c) => t + c.hpByLevel.reduce((s, pv) => s + pv, 0), 0) +
      modDoAtributo(d, 'con') * nivelTotal(d) +
      ajuste(d, 'hpMax'),
  )

/** Deslocamento a pé, em metros: o manual + ajustes. */
export const deslocamento = (d: DadosDnd2024) =>
  Math.max(0, d.manual.speedMeters.walk - 1.5 * d.exhaustion + ajuste(d, 'speed'))

/** Dados de vida por dado: total = níveis das classes com aquele dado; gastos em `hitDice.used`. */
export const dadosDeVida = (d: DadosDnd2024) =>
  DADOS_DE_VIDA.map((dado: DadoDeVida) => {
    const total = d.identity.classes
      .filter((c) => c.hitDie === dado)
      .reduce((t, c) => t + c.level, 0)
    return { dado, total, usados: Math.min(total, d.hitDice.used[dado]) }
  }).filter((x) => x.total > 0)

/** Carga: soma de quantidade × peso de tudo no inventário, em kg. */
export const carga = (d: DadosDnd2024) =>
  [...d.inventory.equipment, ...d.inventory.backpack].reduce((t, i) => t + i.qty * i.weight, 0)

/** Itens sintonizados (no máximo 3). */
export const sintonizados = (d: DadosDnd2024) =>
  [...d.inventory.equipment, ...d.inventory.backpack].filter((i) => i.attuned).length

export const MAXIMO_DE_SINTONIZADOS = 3

/** CD de magia: 8 + proficiência + modificador do atributo de conjuração + ajustes. */
export const cdDeMagia = (d: DadosDnd2024) =>
  8 +
  bonusDeProficiencia(d) +
  modDoAtributo(d, d.manual.spellcastingAbility) +
  ajuste(d, 'spellSaveDc')

/** Ataque de magia: proficiência + modificador do atributo de conjuração + ajustes. */
export const ataqueDeMagia = (d: DadosDnd2024) =>
  bonusDeProficiencia(d) +
  modDoAtributo(d, d.manual.spellcastingAbility) -
  penalidadeDeExaustao(d) +
  ajuste(d, 'spellAttack')

/** "+3", "−1", "+0" (com o sinal de menos tipográfico). */
export const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

/** Peso em kg com vírgula e até uma casa ("12,5"). */
export const pesoEmKg = (kg: number) => String(Math.round(kg * 10) / 10).replace('.', ',')

export const calculos = {
  modificador,
  proficiencia,
  ajuste,
  valorDoAtributo,
  modDoAtributo,
  nivelTotal,
  bonusDeProficiencia,
  proficienteNaSalvaguarda,
  nivelNaPericia,
  salvaguarda,
  testeDoAtributo,
  pericia,
  iniciativa,
  passiva,
  classeDeArmadura,
  pvMaximo,
  deslocamento,
  dadosDeVida,
  carga,
  sintonizados,
  cdDeMagia,
  ataqueDeMagia,
  comSinal,
  pesoEmKg,
}
