import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Status } from '../dados'

/**
 * Os Poderes Zero do Atlas High Fantasy (p. 124–131): um estopim (trigger) e um efeito por PJ, e o
 * Relógio Zero de 6 seções. Nomes em inglês incertos (glossário); resumos nossos. "NP" é o nível.
 */

export interface EstopimZero {
  id: string
  nome: string
  /** Quantas seções do Relógio Zero ele preenche ("varia" na Sinergia). */
  secoes: string
  resumo: string
}

export const ESTOPINS: EstopimZero[] = [
  {
    id: 'love',
    nome: 'Amor',
    secoes: '1',
    resumo:
      'Ligado a outro PJ que você ama: dispara quando ele perde PV (menos por conta própria) ou se rende, e você o vê. Se ele se sacrificar na sua frente, o Relógio enche e, no fim da cena, você escolhe outro estopim.',
  },
  {
    id: 'compassion',
    nome: 'Compaixão',
    secoes: '1',
    resumo:
      'Dispara quando você restaura PV e/ou PM de aliados (só efeitos que restauram de origem).',
  },
  {
    id: 'challenge',
    nome: 'Desafio',
    secoes: '1',
    resumo:
      'Dispara no começo do seu turno, se houver na cena um vilão ou inimigo de patente campeão.',
  },
  {
    id: 'strategy',
    nome: 'Estratégia',
    secoes: '1',
    resumo:
      'Dispara no fim do seu turno, se algum inimigo da cena sofre duas ou mais condições diferentes no total.',
  },
  {
    id: 'sequence',
    nome: 'Sequência',
    secoes: '2',
    resumo: 'Dispara quando você vê um aliado usar o efeito zero dele.',
  },
  {
    id: 'synergy',
    nome: 'Sinergia',
    secoes: 'varia',
    resumo:
      'Dispara quando você causa dano: 1 seção por criatura atingida que seja Vulnerável ao tipo do dano.',
  },
  {
    id: 'vengeance',
    nome: 'Vingança',
    secoes: '3',
    resumo: 'Dispara na primeira vez que você fica em crise na cena.',
  },
]

/** O que um efeito pede além do id. */
export type EscolhaDoEfeito = 'elementos' | 'flagelo' | null

export interface EfeitoZero {
  id: string
  nome: string
  escolha: EscolhaDoEfeito
  resumo: string
}

export const EFEITOS_ZERO: EfeitoZero[] = [
  {
    id: 'gamble',
    nome: 'Aposta Zero',
    escolha: null,
    resumo:
      'Escolha par ou ímpar e role 3d6, contando os dados iguais ao palpite; use o efeito dessa contagem ou o anterior. Nenhum: enche 3 seções do seu Relógio e 1 de cada PJ que vê, e ação extra. Um: ataque livre com dano a mais igual ao total dos dados. Dois: 30 + metade do nível + total dos dados de dano sem tipo a uma criatura. Três: você e os aliados se livram de todas as condições e recuperam seu valor de crise + total dos dados em PV e PM. Três dados iguais: ação extra.',
  },
  {
    id: 'cost',
    nome: 'Custo Zero',
    escolha: null,
    resumo: 'Até o fim da cena, custos de PI caem pela metade e a ação Inventário não gasta ação.',
  },
  {
    id: 'elements',
    nome: 'Elementos Zero',
    escolha: 'elementos',
    resumo:
      'Escolha dois tipos de dano ao pegar o Poder. Até o fim da cena, todo o seu dano vira de um deles (ignora Absorção, Imunidade e Resistência) e causa 5 a mais. Ação extra neste turno.',
  },
  {
    id: 'barrage',
    nome: 'Enxurrada Zero',
    escolha: null,
    resumo:
      'Um ataque livre com cada arma equipada: com uma só arma, +20 de dano; com mais de uma, +5 em cada teste de Precisão.',
  },
  {
    id: 'shield',
    nome: 'Escudo Zero',
    escolha: null,
    resumo:
      'Até o começo do seu próximo turno, todo o dano sofrido por você e por cada aliado na cena cai pela metade (antes das afinidades).',
  },
  {
    id: 'spell',
    nome: 'Feitiço Zero',
    escolha: null,
    resumo:
      'Lança um feitiço que você conhece sem gastar ação e com custo total 0 de PM; ele causa 10 de dano a mais e, se ofensivo, ganha +5 no teste de Magia.',
  },
  {
    id: 'scourge',
    nome: 'Flagelo Zero',
    escolha: 'flagelo',
    resumo:
      'Escolha um tipo de dano e duas condições (abalado, atordoado, fraco, lento) ao pegar o Poder. Qualquer número de criaturas que você vê sofre 30 + metade do nível de dano do tipo e as duas condições.',
  },
  {
    id: 'limits',
    nome: 'Limites Zero',
    escolha: null,
    resumo:
      'Até o fim da cena, todos os seus atributos contam como um tamanho de dado maior (até d12). Ação extra neste turno.',
  },
  {
    id: 'objective',
    nome: 'Objetivo Zero',
    escolha: null,
    resumo: 'Escolha: enche 3 seções ou apaga 3 seções de um relógio ligado à cena.',
  },
  {
    id: 'tonic',
    nome: 'Tônico Zero',
    escolha: null,
    resumo:
      'Você e qualquer número de aliados que vê recuperam 40 + metade do nível em PV e se livram de todas as condições.',
  },
  {
    id: 'triangle',
    nome: 'Triângulo Zero',
    escolha: null,
    resumo:
      'Você e até dois aliados que vê fazem um ataque livre (ataque básico, se NPC), cada um com +5 no teste de Precisão.',
  },
]

const POR_ESTOPIM = new Map(ESTOPINS.map((e) => [e.id, e]))
const POR_EFEITO = new Map(EFEITOS_ZERO.map((e) => [e.id, e]))
export const estopimDoCatalogo = (id: string) => POR_ESTOPIM.get(id)
export const efeitoZeroDoCatalogo = (id: string) => POR_EFEITO.get(id)

export const TIPOS_DO_ZERO: TipoDeDano[] = [
  'air',
  'fire',
  'ice',
  'light',
  'bolt',
  'earth',
  'dark',
  'poison',
]
export const STATUS_DO_FLAGELO: Status[] = ['shaken', 'dazed', 'weak', 'slow']

/** Rola 3d6 e conta quantos saíram iguais ao palpite (par ou ímpar), para o Gamble Zero. */
export function rolarAposta(
  palpite: 'even' | 'odd',
  rolar: () => number = () => 1 + Math.floor(Math.random() * 6),
) {
  const dados = [rolar(), rolar(), rolar()]
  const certos = dados.filter((n) => (n % 2 === 0) === (palpite === 'even')).length
  return {
    dados,
    total: dados.reduce((s, n) => s + n, 0),
    certos,
    tresIguais: new Set(dados).size === 1,
  }
}

// ---------------------------------------------------------------- nome do poder (p. 128–129)

const ACAO = {
  ofensivo: [
    'Investida',
    'Lâmina',
    'Sopro',
    'Bala',
    'Corrente',
    'Garra',
    'Dança',
    'Explosão',
    'Presa',
    'Saraivada',
    'Lampejo',
    'Impacto',
    'Choque',
    'Turbilhão',
    'Soco',
    'Corte',
    'Lança',
    'Ferroada',
    'Tempestade',
    'Enxame',
  ],
  defensivo: [
    'Barreira',
    'Bastião',
    'Manto',
    'Círculo',
    'Diagrama',
    'Abrigo',
    'Formação',
    'Fortaleza',
    'Guardião',
    'Mão',
    'Invocação',
    'Névoa',
    'Rede',
    'Reflexo',
    'Muralha',
    'Escudo',
    'Sigilo',
    'Canção',
    'Espiral',
    'Véu',
  ],
  suporte: [
    'Aura',
    'Despertar',
    'Bênção',
    'Desabrochar',
    'Sopro',
    'Manto',
    'Graça',
    'Instinto',
    'Beijo',
    'Libertação',
    'Meditação',
    'Milagre',
    'Trilha',
    'Oração',
    'Segredo',
    'Crônica',
    'Toque',
    'Visão',
    'Votos',
    'Ciclo',
  ],
}
const ORIGEM = [
  [
    'Ágil',
    'Explosivo',
    'de Ferro',
    'Égide',
    'Pó',
    'do Senhor da Guerra',
    'Legião',
    'do Veterano',
    'Real',
    'Soberano',
  ],
  [
    'Corvo',
    'Dragão',
    'Libélula',
    'Águia',
    'Raposa',
    'Primata',
    'Fênix',
    'Serpente',
    'Titã',
    'Lobo',
  ],
  [
    'Eletroestático',
    'Gelado',
    'Carvão Ardente',
    'Orvalho',
    'Chuvoso',
    'Arco-íris',
    'Sísmico',
    'Espiralado',
    'Retumbante',
    'Zéfiro',
  ],
  [
    'dos Ancestrais',
    'Final',
    'Gentil',
    'Solitário',
    'do Coração Partido',
    'das Memórias',
    'do Andarilho',
    'Turbulento',
    'Espiritual',
    'Supersônico',
  ],
  [
    'Angelical',
    'Consagrado',
    'Demoníaco',
    'Divino',
    'Eterno',
    'Sepultura',
    'Infernal',
    'Destruidor',
    'Reluzente',
    'Espectral',
  ],
  [
    'da Fortuna',
    'do Caos',
    'Cósmico',
    'do Sonho',
    'Etéreo',
    'Oculto',
    'Lunar',
    'Suave',
    'Prismático',
    'Escarlate',
  ],
]

/** Sorteia um nome para o Poder Zero com as tabelas do livro: Ação (d20) + Origem (d10). */
export function sortearNomeDoPoder(rnd: () => number = Math.random): string {
  const colunas = Object.values(ACAO)
  const acao = colunas[Math.floor(rnd() * colunas.length)]
  const origem = ORIGEM[Math.floor(rnd() * ORIGEM.length)]
  return `${acao[Math.floor(rnd() * acao.length)]} ${origem[Math.floor(rnd() * origem.length)]}`
}
