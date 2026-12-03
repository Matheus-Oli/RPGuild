import type { Atributo, DadosDnd2024, Pericia } from './dados'
import { ATRIBUTO_DA_PERICIA } from './textos'

/**
 * As contas simples da ficha de D&D 2024 (sem o conteúdo do livro). Funções puras: recebem o
 * `data` lido e devolvem o número. CA, PV máximo, acerto e dano dos ataques continuam digitados.
 */

/** Modificador de um valor de atributo: (valor − 10) / 2, para baixo. */
export const modificador = (valor: number) => Math.floor((valor - 10) / 2)

/** Bônus de proficiência pelo nível: +2 no 1, +3 no 5, +4 no 9, +5 no 13, +6 no 17. */
export const proficiencia = (nivel: number) => 2 + Math.floor((nivel - 1) / 4)

export const modDoAtributo = (d: DadosDnd2024, a: Atributo) => modificador(d.abilities[a])

export const bonusDeProficiencia = (d: DadosDnd2024) => proficiencia(d.identity.level)

/** Salvaguarda: modificador do atributo + proficiência (se proficiente). */
export const salvaguarda = (d: DadosDnd2024, a: Atributo) =>
  modDoAtributo(d, a) + (d.saves[a] === 'proficient' ? bonusDeProficiencia(d) : 0)

/** Perícia: modificador do atributo + proficiência (proficiente) ou o dobro (especialista). */
export function pericia(d: DadosDnd2024, p: Pericia) {
  const nivel = d.skills[p]
  const vezes = nivel === 'expert' ? 2 : nivel === 'proficient' ? 1 : 0
  return modDoAtributo(d, ATRIBUTO_DA_PERICIA[p]) + vezes * bonusDeProficiencia(d)
}

/** Iniciativa: modificador de Destreza + bônus extra digitado. */
export const iniciativa = (d: DadosDnd2024) => modDoAtributo(d, 'dex') + d.combat.initiativeBonus

/** Passiva (Percepção, Investigação, Intuição): 10 + o valor da perícia. */
export const passiva = (d: DadosDnd2024, p: Pericia) => 10 + pericia(d, p)

/** Carga: soma de quantidade × peso de tudo no inventário, em kg. */
export const carga = (d: DadosDnd2024) =>
  [...d.inventory.equipment, ...d.inventory.backpack].reduce((t, i) => t + i.qty * i.weight, 0)

/** CD de magia: 8 + proficiência + modificador do atributo de conjuração. */
export const cdDeMagia = (d: DadosDnd2024) =>
  8 + bonusDeProficiencia(d) + modDoAtributo(d, d.spellcasting.ability)

/** Ataque de magia: proficiência + modificador do atributo de conjuração. */
export const ataqueDeMagia = (d: DadosDnd2024) =>
  bonusDeProficiencia(d) + modDoAtributo(d, d.spellcasting.ability)

/** "+3", "−1", "+0" (com o sinal de menos tipográfico). */
export const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

/** Peso em kg com vírgula e até uma casa ("12,5"). */
export const pesoEmKg = (kg: number) => String(Math.round(kg * 10) / 10).replace('.', ',')

export const calculos = {
  modificador,
  proficiencia,
  modDoAtributo,
  bonusDeProficiencia,
  salvaguarda,
  pericia,
  iniciativa,
  passiva,
  carga,
  cdDeMagia,
  ataqueDeMagia,
  comSinal,
  pesoEmKg,
}
