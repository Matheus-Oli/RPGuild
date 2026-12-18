import type { Atributo, Emocao, Status } from './dados'

/** Os atributos: a sigla e o nome do livro (em inglês, pelo glossário). */
export const NOME_DO_ATRIBUTO: Record<Atributo, { sigla: string; nome: string }> = {
  dex: { sigla: 'DEX', nome: 'Dexterity' },
  ins: { sigla: 'INS', nome: 'Insight' },
  mig: { sigla: 'MIG', nome: 'Might' },
  wlp: { sigla: 'WLP', nome: 'Willpower' },
}

/** Os status: o nome do livro e, na dica, o que ele baixa. */
export const NOME_DO_STATUS: Record<Status, { nome: string; dica: string }> = {
  slow: { nome: 'Slow', dica: 'Baixa DEX um tamanho de dado.' },
  dazed: { nome: 'Dazed', dica: 'Baixa INS um tamanho de dado.' },
  weak: { nome: 'Weak', dica: 'Baixa MIG um tamanho de dado.' },
  shaken: { nome: 'Shaken', dica: 'Baixa WLP um tamanho de dado.' },
  enraged: { nome: 'Enraged', dica: 'Baixa DEX e INS um tamanho de dado.' },
  poisoned: { nome: 'Poisoned', dica: 'Baixa MIG e WLP um tamanho de dado.' },
}

/** As emoções dos Bonds (termos do livro, em inglês). */
export const NOME_DA_EMOCAO: Record<Emocao, string> = {
  admiration: 'Admiration',
  inferiority: 'Inferiority',
  loyalty: 'Loyalty',
  mistrust: 'Mistrust',
  affection: 'Affection',
  hatred: 'Hatred',
}

/** Os três Traits: rótulo e exemplo do campo. */
export const TRAITS = [
  ['identity', 'Identity', 'Ex.: Cavaleiro sem rainha'],
  ['theme', 'Theme', 'Ex.: Vingança, Dever, Esperança'],
  ['origin', 'Origin', 'Ex.: Reino de Valdor'],
] as const

/** Pronomes (texto livre, fora dos Traits que se invocam). */
export const PRONOMES = { rotulo: 'Pronomes', exemplo: 'Ex.: ela/dela', maximo: 40 } as const
