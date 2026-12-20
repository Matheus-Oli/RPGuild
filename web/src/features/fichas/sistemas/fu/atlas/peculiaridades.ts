import type { TipoDeDano } from '@/lib/api/rolagens'
import type { LivroDoAtlas } from '../classes/tipos'
import type { Afinidade, Status } from '../dados'

/**
 * As Peculiaridades (Quirks) dos Atlas High (p. 114–123), Natural e Techno Fantasy (p. 120–129). Uma por PJ, e nenhuma se repete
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
  escolha?: 'cerne' | 'arboreo' | 'sobrevivente' | 'fera' | 'neo' | 'fantasma'
  /** Um contador na ficha (`quirk.counter`), com o limite e o que ele conta. */
  contador?: { rotulo: string; max: number; dica: string }
  /** Um uso por descanso ou sessão, com marca de usado (`quirk.used`). */
  usoUnico?: string
  /** Quando a marca de usado volta (padrão: ao descansar). */
  usoUnicoVolta?: string
  /** Afinidades e imunidades fixas (o motor soma). */
  fixo?: { afinidades: Partial<Record<TipoDeDano, Afinidade>>; imunidades: Status[] }
}

export const TIPOS_ELEMENTAIS: TipoDeDano[] = ['air', 'bolt', 'earth', 'fire', 'ice']

/** Os tipos que o Cognitive Ghost escolhe (Atlas Techno Fantasy, p. 123). */
export const TIPOS_DO_FANTASMA: TipoDeDano[] = [
  'air',
  'fire',
  'ice',
  'light',
  'bolt',
  'earth',
  'dark',
]

/** Os atributos que o Neo-Human escolhe (Atlas Techno Fantasy, p. 125). */
export const ATRIBUTOS_DO_NEO = ['dex', 'ins', 'mig', 'wlp'] as const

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
  // ---- Atlas Techno Fantasy (p. 120–129). Transporte Roubado é a Old Vehicle, e Robot, Survivor,
  // Talking Beast, Cursed e From a Distant World já estão acima (mesmas regras).
  {
    id: 'agitator',
    livro: 'techno-fantasy',
    nome: 'Agitator',
    resumo:
      'Ao descansar dentro ou perto de um assentamento, escolha: descobrir do que os moradores têm medo ou raiva; ou criar um contato que mora e age na área (nome e especialidade; o mestre diz o que ele pede em troca).',
  },
  {
    id: 'planet-augur',
    livro: 'techno-fantasy',
    nome: 'Planet Augur',
    resumo:
      'Quando você faz aliados recuperarem HP e/ou MP, cada um recupera 5 a mais (10 a partir do nível 30) e você escolhe uma condição (dazed, enraged, poisoned, shaken, slow ou weak) da qual todos eles se livram. Também faz Rituals de Spiritism.',
  },
  {
    id: 'diabolist',
    livro: 'techno-fantasy',
    nome: 'Diabolist',
    resumo:
      'Cria com o grupo um familiar: NPC demônio de nível 5, sem Initiative, com no máximo dois ataques básicos, +3 nos Accuracy e Magic Checks e HP máximo de 5 × o dado base de MIG dele + metade do seu nível. Ganha um poder extra nos níveis 20 e 40. O familiar age por você, uma vez por turno, ao custo de uma ação sua. Não combina com Faithful Companion. A ficha do familiar chega com os NPCs (passo 18): por enquanto, descreva nas Anotações.',
  },
  {
    id: 'fugitive-experiment',
    livro: 'techno-fantasy',
    nome: 'Fugitive Experiment',
    contador: {
      rotulo: 'Pontos de Instabilidade',
      max: 10,
      dica: 'Quando uma regra pedir 100 ou menos de HP, MP ou IP, você pode ganhar 1d8 de Instabilidade para ignorar o custo. No fim de cada sessão, perde 1d6. Com 10 ou mais, o HP vai a 0 e você se rende (perde todos os pontos).',
    },
    resumo:
      'Quando uma regra ou habilidade pedir 100 ou menos de HP, MP ou IP, você pode ganhar 1d8 Pontos de Instabilidade para ignorar o custo. No fim de cada sessão (cerca de quatro horas) perde 1d6. Com 10 ou mais, o HP cai a 0 e você se rende, com consequências ligadas à perda de controle das suas técnicas; depois, perde todos os pontos.',
  },
  {
    id: 'cognitive-ghost',
    livro: 'techno-fantasy',
    nome: 'Cognitive Ghost',
    escolha: 'fantasma',
    resumo:
      'Escolha dois tipos entre air, fire, ice, light, bolt, earth e dark para ser Resistant e um terceiro para ser Vulnerable. Faz Rituals de Ritualism, inclusive para levar criaturas para dentro e fora da rede de almas, achar informações e rastrear entidades nela.',
  },
  {
    id: 'prodigy-inventor',
    livro: 'techno-fantasy',
    nome: 'Prodigy Inventor',
    usoUnico: 'Custo de IP ignorado',
    usoUnicoVolta: 'volta a cada cena de conflito',
    resumo:
      'Uma vez por cena de conflito, ao precisar gastar IP, você pode ignorar o custo. Pode começar Projects; se um precisar de material ou ingrediente especial, gaste 1 Fabula Point para declarar que o tem, mas a invenção ganha um defeito terrível.',
  },
  {
    id: 'thousand-faces',
    livro: 'techno-fantasy',
    nome: 'Thousand Faces',
    resumo:
      'Longe de olhares curiosos, a ação Skill e 1 Fabula Point o disfarçam como outro humanoide (com voz e trejeitos, se o conhece). Engana qualquer Soldier; Elite e Champion enxergam o disfarce se você falhar num Check ou usar uma Opportunity. Um vilão na cena pode gastar 1 Ultima Point para revelar quem você é.',
  },
  {
    id: 'neo-human',
    livro: 'techno-fantasy',
    nome: 'Neo-Human',
    escolha: 'neo',
    resumo:
      'Escolha DEX, INS, MIG ou WLP. Ao entrar numa cena de conflito, escolha: o dado atual desse atributo sobe um tamanho (até d12); ou, se o dado base já é d12, ele vale d20 (só em Checks, ignorando status). Dura até o fim da cena. Ao escolher, o mestre pode usar uma Opportunity para mostrar os efeitos colaterais.',
  },
  {
    id: 'repentant-officer',
    livro: 'techno-fantasy',
    nome: 'Repentant Officer',
    contador: {
      rotulo: 'Pontos de Subversão',
      max: 99,
      dica: 'No fim de cada sessão, se você atrapalhou uma estratégia da organização ou remediou um mal dela, ganhe 1 ponto. Ao gastar Fabula Points, pode gastar 1 Ponto de Subversão (qualquer quantidade de Fabula Points).',
    },
    resumo:
      'Só com o Theme Doubt ou Guilt, e o Theme não muda enquanto a tiver. Descreva a organização em que trabalhou, dê nome ao vilão que a lidera e liste as três estratégias dela (uma ameaça ao mundo). Você roubou um Rare Item de até 1.000 zenit. Ganha 1 Ponto de Subversão no fim da sessão em que atrapalhou uma estratégia dela ou remediou um mal; ao gastar Fabula Points, pode gastar 1 Ponto de Subversão no lugar de qualquer quantidade. Quando o vilão for derrotado e se render, perde a Peculiaridade, +10 no HP e no MP máximos e muda o Theme para Belonging, Duty ou Justice.',
  },
  {
    id: 'enigmatic-relic',
    livro: 'techno-fantasy',
    nome: 'Enigmatic Relic',
    contador: {
      rotulo: 'Pontos de Paradoxo',
      max: 10,
      dica: 'Depois que a relíquia manifesta um poder nas mãos de um PJ, ela gera 1d6 Pontos de Paradoxo. Com 10 ou mais, todos se perdem e role 1d6: 1–4 a relíquia fica inerte até uma condição; 5–6 libera uma força terrível (o mestre decide).',
    },
    resumo:
      'Você tem uma relíquia: arma personalizada rara de até 1.200 zenit, criada com o grupo (artefato: só se destrói com o sacrifício de um PJ e só se perde por rendição). Quem a tiver equipada (PJ ou vilão) pode usar a ação Skill para um poder: uma pergunta sincera ao mestre (só PJs); rituais de uma disciplina pela metade do MP até o fim da cena (cumulativo); ou +5 de dano nos ataques, dano que ignora Absorção, Imunidades e Resistências e um ataque livre. Nas mãos de um PJ, gera 1d6 Pontos de Paradoxo por uso. Use a Arma Personalizada abaixo para criá-la.',
  },
  {
    id: 'xiphosymbiosis',
    livro: 'techno-fantasy',
    nome: 'Xiphosymbiosis',
    resumo:
      'Seu corpo físico está ligado a uma arma (o núcleo: arma personalizada rara de até 1.200 zenit, nunca marcial, que só o seu portador usa) empunhada por outro personagem, com quem você cria um Bond (admiration, mistrust, inferiority ou loyalty). Quem empunha o núcleo muda os atributos dos Accuracy Checks para qualquer par com a ação Skill. Seu HP nunca cai de 1: o dano a mais vai para o portador. Se o portador se rende, você some no núcleo; se ele se sacrifica, escolha Awaken (Bonds somando 8 ou mais), Legacy ou Shatter. Com Bonds somando 10 ou mais, pode despertar ao subir de nível.',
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
  // Cognitive Ghost: dois tipos Resistant e um terceiro Vulnerable ("fire,ice,dark").
  if (p?.escolha === 'fantasma') {
    const c = partes(option)[2]
    const afinidades: Partial<Record<TipoDeDano, Afinidade>> = {}
    if (a) afinidades[a as TipoDeDano] = 'resistant'
    if (b) afinidades[b as TipoDeDano] = 'resistant'
    if (c) afinidades[c as TipoDeDano] = 'vulnerable'
    return { afinidades, imunidades: [] }
  }
  return { afinidades: {}, imunidades: [] }
}
