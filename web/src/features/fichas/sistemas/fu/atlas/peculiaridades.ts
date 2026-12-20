import type { TipoDeDano } from '@/lib/api/rolagens'
import type { LivroDoAtlas } from '../classes/tipos'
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
  /** O livro de onde vem (padrão: Atlas High Fantasy). */
  livro?: LivroDoAtlas
  /** A escolha que ela pede ao ser pega (vai em `quirk.option`). */
  escolha?: 'cerne' | 'arboreo' | 'sobrevivente' | 'fera'
  /** Um contador na ficha (`quirk.counter`), com o limite e o que ele conta. */
  contador?: { rotulo: string; max: number; dica: string }
  /** Um uso por descanso ou sessão, com marca de usado (`quirk.used`). */
  usoUnico?: string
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
  {
    id: 'ancient-weapon',
    livro: 'natural-fantasy',
    nome: 'Ancient Weapon',
    resumo:
      'Com o grupo, crie uma arma personalizada rara de até 1.200 zenit, de aparência incomum e tecnológica (de preferência uma arma de fogo). Uma vez por sessão o mestre pode lhe dar 1 Fabula Point para causar uma complicação ligada à arma, que não pode ser destruída, danificada, perdida ou roubada sem a sua permissão.',
  },
  {
    id: 'awakened',
    livro: 'natural-fantasy',
    nome: 'Awakened',
    contador: {
      rotulo: 'Perguntas respondidas',
      max: 6,
      dica: 'Ao encontrar um dispositivo ou criatura ligados à tecnologia antiga, faça uma pergunta ao mestre (objetivo, como ativar ou como desativar). Na sexta, você lembra por que ficou dormente e o mestre dá uma pista essencial sobre uma ameaça.',
    },
    usoUnico: 'Custo ignorado',
    resumo:
      'Quando uma regra ou habilidade pedir até 100 PV, PM ou PI em conflito, você pode ignorar o custo; se fizer isso, não ignora outro até o fim do próximo descanso. Ao achar um dispositivo ou criatura ligado à tecnologia antiga, pergunta ao mestre o objetivo, como ativar ou como desativar. Na sexta resposta, lembra por que ficou dormente (pista essencial) e segue com todos os benefícios.',
  },
  {
    id: 'talking-beast',
    livro: 'natural-fantasy',
    nome: 'Talking Beast',
    escolha: 'fera',
    resumo:
      'Não pode usar itens, exceto acessórios e módulos de arma e armadura. Com o espaço de armadura vazio, +2 na Defense e na Magic Defense. Escolha dois benefícios: equipar armas personalizadas; aprender um feitiço de NPC (menos Devastation; Magic Check com VIG + WLP); ou +6 de dano nos ataques desarmados (+10 no nível 30).',
  },
  {
    id: 'mysterious-grimoire',
    livro: 'natural-fantasy',
    nome: 'Mysterious Grimoire',
    contador: {
      rotulo: 'Perguntas respondidas',
      max: 10,
      dica: 'Quando o grupo esbarrar num perigo ou descoberta após um teste de Viagem, faça uma pergunta ao mestre. Na décima, escolha Consciência Desperta ou Magia Oculta.',
    },
    resumo:
      'Seu grimório é indestrutível e só se perde por rendição. Quando o grupo esbarra num perigo ou descoberta após um teste de Viagem, você pergunta ao mestre e ele responde com a verdade. Na décima pergunta, escolha: Consciência Desperta (perde a Peculiaridade; o grimório vira um NPC que lança 2 feitiços à sua escolha, uma vez por conflito) ou Magia Oculta (perde a Peculiaridade e ganha Comet, Hope, Extra Spells ou Volcano). Depois o mestre dá uma informação crucial sobre uma ameaça.',
  },
  {
    id: 'reluctant-heir',
    livro: 'natural-fantasy',
    nome: 'Reluctant Heir',
    contador: {
      rotulo: 'Pontos de Exaustão dos guarda-costas',
      max: 10,
      dica: 'Ao usar um benefício, os guarda-costas sofrem 1d6 Pontos de Exaustão; com 10 ou mais, não ajudam. No fim de cada sessão recuperam até 1d6.',
    },
    resumo:
      'Ao escolher na criação, +1.000 zenit de dinheiro inicial. Dois guarda-costas leais (sem ficha): Cuidado! (reduz o dano sofrido à metade), Segue a informação que o senhor solicitou (uma pergunta ao mestre num descanso) e Esconda-se, eu cuido disso! (fragmento elemental com dano extra de 5 + metade do nível). Cada uso dá 1d6 de Exaustão; com 10 ou mais, não ajudam. No fim da sessão recuperam até 1d6.',
  },
  {
    id: 'big-bro',
    livro: 'natural-fantasy',
    nome: 'Big Bro',
    resumo:
      'Você tem acesso a três Atividades de Acampamento em vez de duas (se a mesa já usa a regra, ganha uma a mais). Num descanso, escolha: duas atividades diferentes, sem aplicar os efeitos à mesma criatura; ou a mesma atividade duas vezes, em duas criaturas diferentes.',
  },
  {
    id: 'traveling-workshop',
    livro: 'natural-fantasy',
    nome: 'Traveling Workshop',
    resumo:
      'Só com Gourmet ou Tinkerer. Você tem um veículo terrestre grande o bastante para o grupo e dois ou três convidados, mas sem uso em combate. Se um projeto pedir ingrediente ou material especial, gaste 1 Fabula Point para achar algo parecido na oficina; a invenção ganha um defeito terrível.',
  },
  {
    id: 'fey-outcast',
    livro: 'natural-fantasy',
    nome: 'Fey Outcast',
    resumo:
      'Fala com qualquer criatura elemental, fera ou planta. Aprende um feitiço de elementalista, entropista ou espiritualista e pode fazer rituais de Ritualism, inclusive para levar criaturas ao Reino das Fadas e trazê-las de volta. Tem uma fraqueza típica de fadas, definida com o grupo; uma vez por sessão o mestre pode lhe dar 1 Fabula Point por uma complicação ou fazer você falhar um teste.',
  },
  {
    id: 'survivor',
    livro: 'natural-fantasy',
    nome: 'Survivor',
    escolha: 'sobrevivente',
    resumo:
      'PV e PM máximos +5. Escolha uma opção: equipar armas corpo a corpo e à distância, armaduras e escudos marciais; aprender qualquer feitiço de elementalista ou espiritualista; ou +2 nos PI máximos.',
  },
  {
    id: 'a-long-dream',
    livro: 'natural-fantasy',
    nome: 'A Long Dream',
    contador: {
      rotulo: 'Últimos Adeuses',
      max: 10,
      dica: 'No fim da sessão, antes do XP, role 2d20: se um dos dados for igual ou menor que o seu nível, o último adeus se aproxima. Ignorar um custo de PV, PM ou Fabula Point também aproxima.',
    },
    resumo:
      'No fim de cada sessão, antes do XP, role 2d20: se o resultado for igual ou menor que o seu nível, seu último adeus se aproxima. Você pode ignorar um custo de PV, PM ou Fabula Point, e isso também aproxima o adeus. Com 10 adeuses, no fim da cena você volta à forma original e o personagem sai da campanha; todos ganham 1 Fabula Point a mais por sessão.',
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
