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
    nome: 'Atmokinesis',
    evento: 'Quando você causa dano',
    resumo: 'O dano vira air ou bolt e a fonte causa dano a mais.',
  },
  {
    id: 'clairvoyance',
    nome: 'Clairvoyance',
    evento: 'Quando um NPC vira o seu foco ou você cria um Bond com um NPC',
    resumo:
      'Uma pergunta ao mestre sobre esse NPC, respondida com a verdade. Uma vez por NPC. Descreva a sensação que revelou a informação.',
  },
  {
    id: 'psychic-shield',
    nome: 'Psychic Shield',
    evento: 'Depois que um inimigo que você vê faz um Accuracy ou Magic Check',
    resumo:
      'Para esse teste, sua Defense e Magic Defense valem o seu dado atual de WLP + 2 × as seções do Relógio Mental (se os valores atuais forem melhores, use-os).',
  },
  {
    id: 'photokinesis',
    nome: 'Photokinesis',
    evento: 'Quando você causa dano',
    resumo: 'O dano vira dark ou light e a fonte causa dano a mais.',
  },
  {
    id: 'gravitokinesis',
    nome: 'Gravitokinesis',
    evento: 'Quando você causa dano',
    resumo:
      'O dano vira earth ou physical e a fonte causa dano a mais. Criaturas voadoras atingidas são forçadas a aterrissar na hora.',
  },
  {
    id: 'comforting-presence',
    nome: 'Comforting Presence',
    evento: 'Depois de dar cobertura a um aliado com a ação Guard',
    escalaComNivel: true,
    resumo:
      'O aliado recupera MP. Se for o seu foco, também se livra de uma condição entre dazed, enraged e shaken.',
  },
  {
    id: 'psychic-retaliation',
    nome: 'Psychic Retaliation',
    evento: 'Depois que um inimigo vence um Opposed Check contra você ou faz você perder HP',
    escalaComNivel: true,
    resumo: 'O inimigo perde MP e fica dazed ou shaken, à sua escolha.',
  },
  {
    id: 'thermokinesis',
    nome: 'Thermokinesis',
    evento: 'Quando você causa dano',
    resumo: 'O dano vira fire ou ice e a fonte causa dano a mais.',
  },
  {
    id: 'life-transfer',
    nome: 'Life Transfer',
    evento: 'Quando você faz um ou mais inimigos perderem HP',
    escalaComNivel: true,
    resumo: 'Você ou um aliado que seja o seu foco, se estiver em Crisis, recupera HP.',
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
      return `Defense e Magic Defense = dado atual de WLP + ${2 * secoes} neste teste.`
    case 'comforting-presence':
      return `O aliado recupera ${10 + 5 * secoes + nv} MP.`
    case 'psychic-retaliation':
      return `O inimigo perde ${5 + 5 * secoes + nv} MP e fica dazed ou shaken.`
    case 'life-transfer':
      return `Recupera ${5 + 5 * secoes + nv} HP (só em Crisis).`
    default:
      return ''
  }
}
