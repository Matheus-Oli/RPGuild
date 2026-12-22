import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Atributo, Emocao, Status } from './dados'

/** Os atributos: a sigla e o nome do livro (edição brasileira). */
export const NOME_DO_ATRIBUTO: Record<Atributo, { sigla: string; nome: string }> = {
  dex: { sigla: 'DES', nome: 'Destreza' },
  ins: { sigla: 'AST', nome: 'Astúcia' },
  mig: { sigla: 'VIG', nome: 'Vigor' },
  wlp: { sigla: 'VON', nome: 'Vontade' },
}

/** Os status: o nome do livro e, na dica, o que ele baixa. */
export const NOME_DO_STATUS: Record<Status, { nome: string; dica: string }> = {
  slow: { nome: 'Lento', dica: 'Baixa DES um tamanho de dado.' },
  dazed: { nome: 'Atordoado', dica: 'Baixa AST um tamanho de dado.' },
  weak: { nome: 'Fraco', dica: 'Baixa VIG um tamanho de dado.' },
  shaken: { nome: 'Abalado', dica: 'Baixa VON um tamanho de dado.' },
  enraged: { nome: 'Enfurecido', dica: 'Baixa DES e AST um tamanho de dado.' },
  poisoned: { nome: 'Envenenado', dica: 'Baixa VIG e VON um tamanho de dado.' },
}

/** As emoções dos Bonds (termos do livro). */
export const NOME_DA_EMOCAO: Record<Emocao, string> = {
  admiration: 'Admiração',
  inferiority: 'Inferioridade',
  loyalty: 'Lealdade',
  mistrust: 'Desconfiança',
  affection: 'Afeto',
  hatred: 'Ódio',
}

/** Os tipos de dano, como o livro escreve. */
export const NOME_DO_DANO: Record<TipoDeDano, string> = {
  physical: 'físico',
  air: 'ar',
  bolt: 'raio',
  dark: 'trevas',
  earth: 'terra',
  fire: 'fogo',
  ice: 'gelo',
  light: 'luz',
  poison: 'veneno',
}

const NOMES: Record<string, string> = {
  ...NOME_DO_DANO,
  ...Object.fromEntries(Object.entries(NOME_DO_STATUS).map(([s, n]) => [s, n.nome.toLowerCase()])),
  ...Object.fromEntries(Object.entries(NOME_DO_ATRIBUTO).map(([a, n]) => [a, n.sigla])),
}

/** O nome na tela de um código do `data` (tipo de dano, condição ou atributo); sem nome, o próprio texto. */
export const nomeDoCodigo = (codigo: string) => NOMES[codigo] ?? codigo

/** O que vem depois de "dano": "físico", "de fogo". */
export const deDano = (tipo: string) =>
  tipo === 'physical' || !(tipo in NOME_DO_DANO) ? nomeDoCodigo(tipo) : `de ${nomeDoCodigo(tipo)}`

/** Os três Traits: rótulo e exemplo do campo. */
export const TRAITS = [
  ['identity', 'Identidade', 'Ex.: Cavaleiro sem rainha'],
  ['theme', 'Tema', 'Ex.: Vingança, Dever, Esperança'],
  ['origin', 'Origem', 'Ex.: Reino de Valdor'],
] as const

/** Pronomes (texto livre, fora dos Traits que se invocam). */
export const PRONOMES = { rotulo: 'Pronomes', exemplo: 'Ex.: ela/dela', maximo: 40 } as const
