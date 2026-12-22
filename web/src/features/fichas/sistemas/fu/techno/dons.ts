import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Aprendivel } from '../atlas/aprendidos'

/**
 * Os Dons Psíquicos do Esper (Atlas Techno Fantasy, p. 152–153) e o Relógio Mental. Nomes em inglês
 * incertos (glossário); resumos nossos, com os números calculados por `textoDoDom`. Dons só valem em
 * reação a um evento, por 5 MP × as seções preenchidas do Relógio Mental (mínimo 5).
 */

export interface DomPsiquico extends Aprendivel {
  /** O evento que dispara o dom, em palavras nossas. */
  evento: string
  /** O dom recupera ou tira PV ou PM (ganha +10 no nível 20 e +20 no 40). */
  escalaComNivel?: boolean
}

export const DONS: DomPsiquico[] = [
  {
    id: 'atmokinesis',
    nome: 'Atmocinese',
    evento: 'Quando você causa dano',
    resumo: 'O dano vira ar ou raio e a fonte causa dano a mais.',
  },
  {
    id: 'clairvoyance',
    nome: 'Clarividência',
    evento: 'Quando um NPC vira o seu foco ou você cria um Laço com um NPC',
    resumo:
      'Uma pergunta ao mestre sobre esse NPC, respondida com a verdade. Uma vez por NPC. Descreva a sensação que revelou a informação.',
  },
  {
    id: 'psychic-shield',
    nome: 'Escudo Psíquico',
    evento: 'Depois que um inimigo que você vê faz um teste de Precisão ou de Magia',
    resumo:
      'Para esse teste, sua Defesa e Defesa Mágica valem o seu dado atual de VON + 2 × as seções do Relógio Mental (se os valores atuais forem melhores, use-os).',
  },
  {
    id: 'photokinesis',
    nome: 'Fotocinese',
    evento: 'Quando você causa dano',
    resumo: 'O dano vira trevas ou luz e a fonte causa dano a mais.',
  },
  {
    id: 'gravitokinesis',
    nome: 'Gravitocinese',
    evento: 'Quando você causa dano',
    resumo:
      'O dano vira terra ou físico e a fonte causa dano a mais. Criaturas voadoras atingidas são forçadas a aterrissar na hora.',
  },
  {
    id: 'comforting-presence',
    nome: 'Presença Reconfortante',
    evento: 'Depois de dar cobertura a um aliado com a ação Guarda',
    escalaComNivel: true,
    resumo:
      'O aliado recupera PM. Se for o seu foco, também se livra de uma condição entre atordoado, enfurecido e abalado.',
  },
  {
    id: 'psychic-retaliation',
    nome: 'Retaliação Psíquica',
    evento: 'Depois que um inimigo vence um teste oposto contra você ou faz você perder PV',
    escalaComNivel: true,
    resumo: 'O inimigo perde PM e fica atordoado ou abalado, à sua escolha.',
  },
  {
    id: 'thermokinesis',
    nome: 'Termocinese',
    evento: 'Quando você causa dano',
    resumo: 'O dano vira fogo ou gelo e a fonte causa dano a mais.',
  },
  {
    id: 'life-transfer',
    nome: 'Transferência de Vida',
    evento: 'Quando você faz um ou mais inimigos perderem PV',
    escalaComNivel: true,
    resumo: 'Você ou um aliado que seja o seu foco, se estiver em crise, recupera PV.',
  },
]

/** O bônus de nível dos dons que recuperam ou tiram PV ou PM: +10 no nível 20, +20 no 40. */
export const bonusDeNivelDoDom = (nivel: number) => (nivel >= 40 ? 20 : nivel >= 20 ? 10 : 0)

/** O custo em MP de um dom com as seções de agora do Relógio Mental. */
export const custoDoDom = (secoes: number) => Math.max(5, 5 * secoes)

/** O efeito do dom com os números de agora (seções do Relógio e nível do personagem). */
export function textoDoDom(id: string, secoes: number, nivel: number): string {
  const nv = bonusDeNivelDoDom(nivel)
  switch (id) {
    case 'atmokinesis':
    case 'photokinesis':
    case 'gravitokinesis':
    case 'thermokinesis':
      return `+${2 + secoes} de dano (do tipo trocado, à sua escolha entre os dois).`
    case 'psychic-shield':
      return `Defesa e Defesa Mágica = dado atual de VON + ${2 * secoes} neste teste.`
    case 'comforting-presence':
      return `O aliado recupera ${10 + 5 * secoes + nv} PM.`
    case 'psychic-retaliation':
      return `O inimigo perde ${5 + 5 * secoes + nv} PM e fica atordoado ou abalado.`
    case 'life-transfer':
      return `Recupera ${5 + 5 * secoes + nv} PV (só em crise).`
    default:
      return ''
  }
}

/** Os dons de dano ("quando você causa dano") e os dois tipos que cada um permite. */
export const TIPOS_DO_DOM: Record<string, readonly [TipoDeDano, TipoDeDano]> = {
  atmokinesis: ['air', 'bolt'],
  photokinesis: ['dark', 'light'],
  gravitokinesis: ['earth', 'physical'],
  thermokinesis: ['fire', 'ice'],
}

/** O dano a mais de um dom de dano: 2 + as seções do Relógio Mental (no mínimo 1, como no texto). */
export const danoDoDom = (secoes: number) => 2 + Math.max(1, secoes)
