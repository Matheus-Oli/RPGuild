import type { Remendo } from '../../../remendo'
import { SABORES, STATUS, type DadosFu, type Sabor, type Status } from '../dados'
import { recuperar } from '../regras'
import { nomeDoCodigo, deDano } from '../textos'

/**
 * Ingredientes, sabores e iguarias do Gourmet (Atlas Natural Fantasy, p. 150–153). Resumos nossos;
 * nomes em inglês incertos (glossário). Funções puras: os sorteios (d6 do sabor, d12 do efeito) são
 * feitos no servidor pela ficha, e aqui só entram os resultados.
 */

export const NOME_DO_SABOR: Record<Sabor, string> = {
  bitter: 'Amargo',
  salty: 'Salgado',
  sour: 'Azedo',
  sweet: 'Doce',
  umami: 'Umami',
}

/** O d6 do sabor de um ingrediente novo (p. 150): 1 a 5 são os sabores, 6 é à escolha. */
export const SABOR_DO_D6: (Sabor | null)[] = [
  null,
  'bitter',
  'salty',
  'sour',
  'sweet',
  'umami',
  null,
]

/** O sabor do d6 (1 a 5), ou null no 6 (à escolha do jogador). */
export const saborDoD6 = (valor: number): Sabor | null => SABOR_DO_D6[valor] ?? null

/** O d12 do efeito de uma combinação (p. 152): o limite dos efeitos que só valem em conflito. */
export const PRIMEIRO_EFEITO_DE_CONFLITO = 5

export type EscolhaDoEfeito =
  | 'condicao-de-recuperacao'
  | 'condicao'
  | 'dano'
  | 'tipo-extra'
  | 'resistencia'
  | 'atributo'
  | 'dano-causado'

export interface EfeitoDeIguaria {
  /** O número do d12. */
  id: number
  /** O que a combinação pede para escolher ao ser descoberta (null = nada). */
  escolha: EscolhaDoEfeito | null
  /** Só vale em conflito (efeitos 5 a 12). */
  soEmConflito: boolean
  /** O efeito em texto nosso, com a escolha e os números do nível. */
  texto: (opcao: string, nivel: number) => string
}

/** As condições do livro (status) que o Gourmet escolhe. */
export const CONDICOES_DA_IGUARIA = ['dazed', 'enraged', 'poisoned', 'shaken', 'slow', 'weak']
/** Os tipos de dano das iguarias. */
export const TIPOS_DA_IGUARIA = ['fire', 'ice', 'bolt', 'earth', 'poison']
export const ATRIBUTOS_DA_IGUARIA = ['dex', 'ins', 'mig', 'wlp']

const p = (id: number, escolha: EscolhaDoEfeito | null, texto: EfeitoDeIguaria['texto']) => ({
  id,
  escolha,
  soEmConflito: id >= PRIMEIRO_EFEITO_DE_CONFLITO,
  texto,
})

export const EFEITOS_DE_IGUARIA: EfeitoDeIguaria[] = [
  p(
    1,
    'condicao-de-recuperacao',
    (o) => `Cada alvo se livra da condição ${nomeDoCodigo(o) || '(escolher)'}.`,
  ),
  p(2, 'condicao', (o) => `Cada alvo fica ${nomeDoCodigo(o) || '(escolher)'}.`),
  p(3, null, (_, n) => `Cada alvo recupera ${n >= 30 ? 50 : 40} PV.`),
  p(4, null, (_, n) => `Cada alvo recupera ${n >= 30 ? 50 : 40} PM.`),
  p(
    5,
    'dano',
    (o, n) =>
      `A iguaria causa ${n >= 30 ? 30 : 20} de dano ${deDano(o) || '(escolher)'} a cada alvo.`,
  ),
  p(
    6,
    'tipo-extra',
    (o) =>
      `Até o fim do seu próximo turno, cada fonte de dano ${deDano(o) || '(escolher)'} causa 5 a mais em cada alvo.`,
  ),
  p(7, null, () => 'Cada alvo não pode fazer a ação Guarda no próximo turno dele.'),
  p(8, null, () => 'Cada alvo não pode fazer a ação Feitiço no próximo turno dele.'),
  p(9, null, () => 'Cada alvo não pode fazer a ação Poder no próximo turno dele.'),
  p(
    10,
    'resistencia',
    (o) =>
      `Até o fim do seu próximo turno, cada alvo fica Resistente a dano ${deDano(o) || '(escolher)'}.`,
  ),
  p(
    11,
    'atributo',
    (o) =>
      `Cada alvo trata o dado de ${o ? nomeDoCodigo(o) : '(escolher atributo)'} como um tamanho maior (até d12) até o fim do próximo turno dele.`,
  ),
  p(
    12,
    'dano-causado',
    (o) =>
      `No próximo turno de cada alvo, todo o dano que ele causa vira ${nomeDoCodigo(o) || '(escolher)'} (não muda).`,
  ),
]

export const efeitoDeIguaria = (id: number) => EFEITOS_DE_IGUARIA.find((e) => e.id === id)

/** As opções de cada tipo de escolha. */
export const OPCOES_DA_ESCOLHA: Record<EscolhaDoEfeito, string[]> = {
  'condicao-de-recuperacao': CONDICOES_DA_IGUARIA,
  condicao: CONDICOES_DA_IGUARIA,
  dano: TIPOS_DA_IGUARIA,
  'tipo-extra': TIPOS_DA_IGUARIA,
  resistencia: TIPOS_DA_IGUARIA,
  atributo: ATRIBUTOS_DA_IGUARIA,
  'dano-causado': TIPOS_DA_IGUARIA,
}

// ---------------------------------------------------------------- combinações

/** A chave de uma combinação de dois sabores, sempre na mesma ordem ("bitter+salty"). */
export function chaveDaCombinacao(a: Sabor, b: Sabor): string {
  const [x, y] = [a, b].sort((m, n) => SABORES.indexOf(m) - SABORES.indexOf(n))
  return `${x}+${y}`
}

/** As 15 combinações possíveis (dois sabores, o mesmo sabor duas vezes vale), na ordem dos sabores. */
export const COMBINACOES: string[] = SABORES.flatMap((a, i) =>
  SABORES.slice(i).map((b) => chaveDaCombinacao(a, b)),
)

/** "Amargo + Salgado". */
export const nomeDaCombinacao = (chave: string) =>
  chave
    .split('+')
    .map((s) => NOME_DO_SABOR[s as Sabor] ?? s)
    .join(' + ')

/**
 * As combinações diferentes dos sabores dos ingredientes (cada par de ingredientes é uma combinação;
 * pares repetidos contam uma vez só). Dois ingredientes dão uma, três dão até três, quatro até seis.
 */
export function combinacoesDe(sabores: Sabor[]): string[] {
  const chaves = new Set<string>()
  for (let i = 0; i < sabores.length; i++)
    for (let j = i + 1; j < sabores.length; j++)
      chaves.add(chaveDaCombinacao(sabores[i], sabores[j]))
  return [...chaves]
}

export type ComboDaFicha = DadosFu['recipes']['combos'][number]

/** A combinação já descoberta na ficha (ou undefined). */
export const comboDaFicha = (d: DadosFu, chave: string) =>
  d.recipes.combos.find((c) => c.key === chave)

/** Dois efeitos são idênticos (mesmo número e mesma escolha). */
const iguais = (
  a: Pick<ComboDaFicha, 'effect' | 'option'>,
  b: Pick<ComboDaFicha, 'effect' | 'option'>,
) => a.effect === b.effect && a.option === b.option

/** Já existe outra combinação com este exato efeito (a regra do livro pede um efeito diferente em cada uma). */
export const efeitoRepetido = (d: DadosFu, chave: string, efeito: number, opcao: string) =>
  d.recipes.combos.some((c) => c.key !== chave && iguais(c, { effect: efeito, option: opcao }))

/** Falta escolher a opção do efeito (condição, tipo, atributo)? */
export function faltaEscolher(efeito: number, opcao: string) {
  const e = efeitoDeIguaria(efeito)
  return !!e?.escolha && !opcao
}

export interface EfeitoDaPreparacao {
  chave: string
  combo: ComboDaFicha
  texto: string
  soEmConflito: boolean
}

/**
 * Os efeitos de uma iguaria (p. 153): um por combinação já descoberta; só um do tipo 5 (dano) e só um do
 * tipo 12 (muda o tipo do dano), então os outros repetidos ficam de fora (`excedentes`).
 */
export function efeitosDaIguaria(d: DadosFu, chaves: string[], nivel: number) {
  const todos: EfeitoDaPreparacao[] = chaves.flatMap((chave) => {
    const combo = comboDaFicha(d, chave)
    const e = combo && efeitoDeIguaria(combo.effect)
    return combo && e
      ? [{ chave, combo, texto: e.texto(combo.option, nivel), soEmConflito: e.soEmConflito }]
      : []
  })
  const vistos = new Set<number>()
  const efeitos: EfeitoDaPreparacao[] = []
  const excedentes: EfeitoDaPreparacao[] = []
  for (const e of todos) {
    const unico = e.combo.effect === 5 || e.combo.effect === 12
    if (unico && vistos.has(e.combo.effect)) excedentes.push(e)
    else {
      efeitos.push(e)
      if (unico) vistos.add(e.combo.effect)
    }
  }
  return { efeitos, excedentes, faltam: chaves.filter((c) => !comboDaFicha(d, c)) }
}

/** Um efeito de iguaria como vai para a ficha (o número do d12 e a escolha). */
export interface EfeitoAplicado {
  effect: number
  option: string
}

const ehStatus = (s: string): s is Status => (STATUS as readonly string[]).includes(s)

/**
 * Aplica numa ficha os efeitos da iguaria que mexem nela (p. 152): 1 tira o status, 2 põe o status, 3
 * e 4 recuperam HP e MP (40, ou 50 do nível 30 de quem preparou). `acima` = quem preparou tem Dosagem
 * Precisa. Os outros efeitos valem só no conflito e ficam no texto.
 */
export function aplicarIguaria(
  d: DadosFu,
  efeitos: EfeitoAplicado[],
  nivel: number,
  acima: boolean,
): Remendo<DadosFu> {
  const cura = nivel >= 30 ? 50 : 40
  const tem = (n: number) => efeitos.some((e) => e.effect === n)
  const statuses: Partial<Record<Status, boolean>> = {}
  for (const e of efeitos) {
    if ((e.effect === 1 || e.effect === 2) && ehStatus(e.option))
      statuses[e.option] = e.effect === 2
  }
  return {
    ...(tem(3) ? recuperar(d, 'hp', cura, undefined, acima) : {}),
    ...(tem(4) ? recuperar(d, 'mp', cura, undefined, acima) : {}),
    ...(Object.keys(statuses).length ? { statuses } : {}),
  }
}

// ---------------------------------------------------------------- Especialidade da Casa (p. 164)

/** Os 9 efeitos que a Especialidade da Casa oferece (escolhe três ao pegar o poder). */
export interface EfeitoDaCasa {
  id: string
  escolha?: 'luz-ou-trevas'
  texto: (opcao: string, nivel: number) => string
}

export const EFEITOS_DA_CASA: EfeitoDaCasa[] = [
  {
    id: 'damage',
    escolha: 'luz-ou-trevas',
    texto: (o, n) =>
      `Causa ${n >= 30 ? 30 : 20} de dano ${deDano(o) || 'luz ou trevas'} a todos os alvos.`,
  },
  {
    id: 'type',
    escolha: 'luz-ou-trevas',
    texto: (o) =>
      `No próximo turno de cada alvo, todo o dano que ele causa vira ${nomeDoCodigo(o) || 'luz ou trevas'} (não muda).`,
  },
  {
    id: 'dispel',
    texto: () => 'Cada alvo perde os efeitos de feitiços com duração Cena que o afetam.',
  },
  {
    id: 'taunt',
    texto: () =>
      'Escolha você ou um aliado que vê: na próxima vez que cada alvo atacar ou lançar feitiço ofensivo nesta cena, a criatura escolhida deve estar entre os alvos, se possível.',
  },
  { id: 'enraged', texto: () => 'Cada alvo fica enfurecido.' },
  { id: 'poisoned', texto: () => 'Cada alvo fica envenenado.' },
  {
    id: 'restore',
    texto: (_, n) => `Cada alvo recupera ${n >= 40 ? 40 : 30} PV e ${n >= 40 ? 40 : 30} PM.`,
  },
  { id: 'cure-one', texto: () => 'Cada alvo se livra de uma condição à escolha.' },
  {
    id: 'cure-three-a',
    texto: () => 'Cada alvo se livra de atordoado, enfurecido e abalado.',
  },
  {
    id: 'cure-three-b',
    texto: () => 'Cada alvo se livra de envenenado, lento e fraco.',
  },
]

export const efeitoDaCasa = (id: string) => EFEITOS_DA_CASA.find((e) => e.id === id)

/** Os ingredientes sorteados ao receber: quantos a Skill Cooking permite carregar (10 + NP × 5). */
export const limiteDeIngredientes = (slDeCooking: number) => 10 + slDeCooking * 5
