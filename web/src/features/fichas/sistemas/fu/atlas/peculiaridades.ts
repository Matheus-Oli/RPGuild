import type { TipoDeDano } from '@/lib/api/rolagens'
import type { Afinidade, Status } from '../dados'

/**
 * As 15 Peculiaridades (Quirks) do Atlas High Fantasy (p. 114–123). Uma por PJ, e nenhuma se repete
 * no grupo (o livro pede; a ficha só avisa). Nomes em inglês incertos (glossário); resumos nossos.
 * O motor só lê as afinidades e imunidades de quatro delas (`efeito`); o resto é lembrete.
 */

export interface PeculiaridadeDoAtlas {
  id: string
  nome: string
  resumo: string
  /** A escolha que ela pede ao ser pega (vai em `quirk.option`). */
  escolha?: 'cerne' | 'arboreo'
  /** Afinidades e imunidades fixas (o motor soma). */
  fixo?: { afinidades: Partial<Record<TipoDeDano, Afinidade>>; imunidades: Status[] }
}

export const TIPOS_ELEMENTAIS: TipoDeDano[] = ['air', 'bolt', 'earth', 'fire', 'ice']

export const PECULIARIDADES: PeculiaridadeDoAtlas[] = [
  {
    id: 'entwined-souls',
    nome: 'Entwined Souls',
    resumo:
      'Sua alma habita o corpo de outro PJ (o hospedeiro), com Bond mútuo (admiração, afeto ou lealdade). Vocês se falam à distância e você entra e sai do corpo dele; no corpo dele você não age no mundo. Só descansa se ele descansar. Se ele se sacrifica, escolha Sobrevivência ou Última Despedida.',
  },
  {
    id: 'cursed',
    nome: 'Cursed',
    resumo:
      'Carrega uma maldição ligada a uma ameaça do mundo. Antes de um teste, pode abrir mão de rolar e sofrer Fumble automático, ganhando 2 Fabula Points (em vez de 1). Ao quebrar a maldição, ganha uma Heroic Skill à escolha.',
  },
  {
    id: 'arboreal',
    nome: 'Arboreal',
    escolha: 'arboreo',
    resumo:
      'Criatura botânica senciente. Escolha dazed, enraged ou shaken para ficar imune e um tipo entre air, bolt, earth, fire e ice para ser Vulnerable. Aprende um NPC Spell (menos Devastation), com Magic Check de INS + WLP, que custa 5 MP a menos sob o sol.',
  },
  {
    id: 'elemental-core',
    nome: 'Elemental Core',
    escolha: 'cerne',
    resumo:
      'Escolha um tipo entre air, bolt, earth, fire e ice: fica Resistant a ele, pode trocar o tipo do seu dano por ele e fica Vulnerable a outro dos cinco. Faz Rituals de Elementalism só do elemento escolhido.',
  },
  {
    id: 'from-a-distant-world',
    nome: 'From a Distant World',
    resumo:
      'Recebe 1 Fabula Point ao entrar em conflito e pode invocar um Trait para rolar de novo mesmo em Fumble (sem ganhar o Fabula Point do Fumble).',
  },
  {
    id: 'glorious-destiny',
    nome: 'Glorious Destiny',
    resumo:
      'Uma profecia fala de você. No fim de cada sessão, antes do XP, escolha: profecia cumprida (perde a Peculiaridade, recupera tudo e ganha uma Heroic Skill), agiu conforme (recupera HP, MP e status), nem a favor nem contra (nada), agiu contra (1 Fabula Point) ou nunca se cumprirá (perde a Peculiaridade, 6 Fabula Points e uma Heroic Skill).',
  },
  {
    id: 'shackles-of-the-heart',
    nome: 'Shackles of the Heart',
    resumo:
      'Só com o Theme Doubt. Tem um Bond fixo com uma pessoa ou instituição e três mandamentos dela. Na primeira quebra por cena: weak e shaken, perde metade do HP e MP atuais, mas ganha 2 Fabula Points. Na sétima quebra, perde a Peculiaridade, muda o Theme e ganha uma Heroic Skill.',
  },
  {
    id: 'inheritance',
    nome: 'Inheritance',
    resumo:
      'Ganha um Rare Item de até 1.200 zenit, ou dois de até 800 cada, que não podem ser tirados sem a sua permissão. Uma vez por sessão o mestre pode lhe oferecer 1 Fabula Point para causar uma complicação ligada ao item.',
  },
  {
    id: 'empty-hands',
    nome: 'Empty Hands',
    resumo:
      'Ataques desarmados causam 6 de dano a mais (10 no nível 30). Sem arma nem escudo equipados (fora o desarmado), +1 na Defense e na Magic Defense.',
  },
  {
    id: 'harbinger-of-ruin',
    nome: 'Harbinger of Ruin',
    resumo:
      'Você trará uma ruína ao mundo (que vira uma ameaça). Não pode se sacrificar. Pode deixar a ruína avançar para ignorar um custo de HP, MP ou Fabula Point. No fim da sessão rola 2d20: se for até o seu nível, a ruína avança. Na nona vez ela se concretiza (vilão supremo) e você ganha uma Heroic Skill.',
  },
  {
    id: 'rival-prodigies',
    nome: 'Rival Prodigies',
    resumo:
      'Escolha uma especialização (rituais, poderes ou feitiços) e um rival (vilão menor, 5 Ultima Points) com Bond de admiração ou inferioridade. Pode gastar 1 Fabula Point para ignorar um custo de HP ou MP da especialização, mas, com o rival na cena e com Ultima Points, toda falha sua é Fumble.',
  },
  {
    id: 'revenant',
    nome: 'Revenant',
    resumo:
      'Voltou da morte: não conta como ser vivo, é imune a poisoned, Immune a dark e poison e Vulnerable a light. Não precisa respirar, comer nem beber. Pode trocar o tipo do seu dano por dark, que ignora Immunities e Resistances.',
    fixo: {
      afinidades: { dark: 'immune', poison: 'immune', light: 'vulnerable' },
      imunidades: ['poisoned'],
    },
  },
  {
    id: 'robot',
    nome: 'Robot',
    resumo:
      'Corpo artificial: não conta como ser vivo, é imune a poisoned, Immune a poison e Resistant a earth. Não precisa respirar, comer nem beber. +2 nos testes para examinar ou usar máquinas, tecnologia e construtos (exceto Accuracy e Magic).',
    fixo: { afinidades: { poison: 'immune', earth: 'resistant' }, imunidades: ['poisoned'] },
  },
  {
    id: 'old-vehicle',
    nome: 'Old Vehicle',
    resumo:
      'Tem um transporte médio ou grande (ou uma nave) que cabe o grupo e uma dúzia de passageiros, mas não serve em combate. Uma vez por sessão o mestre pode lhe dar 2 Fabula Points por uma complicação ligada a ele. Ele não é destruído sem a sua permissão.',
  },
  {
    id: 'flight',
    nome: 'Flight',
    resumo:
      'Você voa: seus ataques corpo a corpo alcançam criaturas voadoras e você só é alvo de corpo a corpo de quem também voa. Em Crisis, sem espaço para voar, ou ao sofrer dano air, bolt ou ice, perde o benefício (até o próximo turno, no caso do dano).',
  },
]

const POR_ID = new Map(PECULIARIDADES.map((p) => [p.id, p]))

export const peculiaridadeDoCatalogo = (id: string | null) => (id ? POR_ID.get(id) : undefined)

/** As escolhas gravadas em `option`: "fire,ice" (Cerne: resistente, vulnerável) ou "dazed,fire". */
const partes = (option: string) => option.split(',').map((x) => x.trim())

/**
 * As afinidades e imunidades que a Peculiaridade dá (o motor soma): as fixas (Revenant, Robot) e as
 * das escolhas (Elemental Core, Arboreal). Vazio se a escolha ainda não foi feita.
 */
export function efeitoDaPeculiaridade(
  id: string | null,
  option: string,
): { afinidades: Partial<Record<TipoDeDano, Afinidade>>; imunidades: Status[] } {
  const p = peculiaridadeDoCatalogo(id)
  const [a, b] = partes(option)
  if (p?.fixo) return p.fixo
  if (p?.escolha === 'cerne' && a && b)
    return { afinidades: { [a]: 'resistant', [b]: 'vulnerable' }, imunidades: [] }
  if (p?.escolha === 'arboreo' && a && b)
    return { afinidades: { [b]: 'vulnerable' }, imunidades: [a as Status] }
  return { afinidades: {}, imunidades: [] }
}
