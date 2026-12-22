/**
 * O catálogo de NPC do livro básico (p. 306–311): os poderes de NPC (resumos nossos, com os nomes do
 * livro) e os Feitiços de NPC (nomes, PM, alvo, duração e efeito como no livro). O mestre pode usar
 * qualquer um como ponto de partida e ajustar. Os poderes e feitiços dos Atlas são texto próprio e
 * ficam no criador livre (os antagonistas dos Atlas são o passo 19).
 */

export interface PoderDeNpc {
  id: string
  nome: string
  limitado: boolean
  texto: string
}

export const PODERES_DE_NPC: PoderDeNpc[] = [
  {
    id: 'damage-absorption',
    nome: 'Absorção de Dano',
    limitado: false,
    texto:
      'Um tipo de dano a que o NPC já é Resistente ou Imune passa a ser Absorvido. Combine com uma ou duas Vulnerabilidades que os PJs possam explorar.',
  },
  {
    id: 'single-action',
    nome: 'Ação Única',
    limitado: false,
    texto:
      'O NPC pode usar a ação Poder para gerar um efeito único: dano extra no próximo ataque, trocar de postura (afinidades) ou chamar reforços fracos.',
  },
  {
    id: 'final-act',
    nome: 'Ato Final',
    limitado: true,
    texto:
      'Ao chegar a 0 PV, o NPC faz de imediato uma ação ou ataque especial. Se causar dano, deve ser fraco.',
  },
  {
    id: 'caster',
    nome: 'Conjurador',
    limitado: false,
    texto:
      'Escolha: aprender um feitiço e ganhar +10 de PM máximos, ou aprender dois feitiços. Feitiços ofensivos de NPC usam (VIG + VON) ou (AST + VON) no teste de Magia.',
  },
  {
    id: 'crisis-effect',
    nome: 'Efeito em Crise',
    limitado: false,
    texto:
      'Em crise, o NPC ganha um benefício ou habilidade especial: afinidades trocadas, dano que ignora Resistências ou ataques com multi (2).',
  },
  {
    id: 'specialized',
    nome: 'Especializado',
    limitado: false,
    texto:
      'Escolha: +3 em testes de Precisão, +3 em testes de Magia ou +3 em testes opostos de um contexto. Até três vezes, nunca no mesmo tipo de teste.',
  },
  {
    id: 'special-strike',
    nome: 'Golpe Especial',
    limitado: false,
    texto:
      'Um ataque do NPC ganha um efeito especial (multi (2), mira a Defesa Mágica, causa condição, prende o alvo, cura o NPC com metade do dano, e assim por diante).',
  },
  {
    id: 'status-immunity',
    nome: 'Imunidade a Condições',
    limitado: false,
    texto: 'O NPC fica imune a duas condições à escolha.',
  },
  {
    id: 'more-damage',
    nome: 'Mais Dano',
    limitado: false,
    texto:
      'Um ataque ou feitiço do NPC causa +5 de dano. Se repetir o poder, aplique a outra fonte de dano.',
  },
  {
    id: 'more-defense',
    nome: 'Mais Defesa',
    limitado: false,
    texto:
      'Escolha: +2 em Defesa e +1 em Defesa Mágica, ou +1 em Defesa e +2 em Defesa Mágica. No máximo duas vezes.',
  },
  {
    id: 'more-initiative',
    nome: 'Mais Iniciativa',
    limitado: true,
    texto: 'O NPC recebe +4 de Iniciativa.',
  },
  {
    id: 'more-hp',
    nome: 'Mais Pontos de Vida',
    limitado: false,
    texto: 'Os PV máximos do NPC aumentam em +10.',
  },
  {
    id: 'reaction',
    nome: 'Reação',
    limitado: false,
    texto:
      'O NPC reage a um evento específico (evitar um ataque, ser atingido por um feitiço ofensivo, sofrer dano) com um ataque, dano fraco, PM ou troca de afinidades.',
  },
  {
    id: 'damage-resistance',
    nome: 'Resistência a Dano',
    limitado: false,
    texto:
      'O NPC fica Resistente a dois tipos de dano. Escolher um tipo a que era Vulnerável (pela espécie) só remove a Vulnerabilidade.',
  },
  {
    id: 'use-equipment',
    nome: 'Usar Equipamento',
    limitado: true,
    texto:
      'Um espaço de acessório, um de armadura, um de mão dominante e um de mão secundária. Soldados só com itens básicos; elites e campeões podem ter itens raros.',
  },
  {
    id: 'flight',
    nome: 'Voo',
    limitado: true,
    texto:
      'O NPC voa ou levita: ataques corpo a corpo dele atingem voadores e só voadores o atingem em corpo a corpo. Dano de um tipo a que é Vulnerável o força a pousar até o fim da rodada; em crise perde o Voo.',
  },
]

export interface FeiticoDoCatalogo {
  id: string
  nome: string
  /** O custo base em PM. */
  pm: number
  /** "10 × A": o custo vezes o número de alvos. */
  porAlvo: boolean
  alvo: string
  duracao: string
  /** O "n" do dano (RA + n); null = sem dano de RA. */
  dano: number | null
  texto: string
}

export const FEITICOS_DE_NPC: FeiticoDoCatalogo[] = [
  {
    id: 'accelerate',
    nome: 'Acelerar',
    pm: 20,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: null,
    texto:
      'O alvo pode imediatamente fazer um ataque livre usando uma arma equipada (ou um ataque básico se o alvo for um NPC).',
  },
  {
    id: 'war-cry',
    nome: 'Brado de Guerra',
    pm: 10,
    porAlvo: true,
    alvo: 'Até três criaturas',
    duracao: 'Cena',
    dano: null,
    texto: 'Enquanto este feitiço durar, cada alvo recebe +1 em testes de Precisão.',
  },
  {
    id: 'shell',
    nome: 'Concha',
    pm: 10,
    porAlvo: false,
    alvo: 'Pessoal',
    duracao: 'Cena',
    dano: null,
    texto: 'Enquanto este feitiço durar, você torna-se Resistente a dano físico.',
  },
  {
    id: 'area-condition',
    nome: 'Condição em Área',
    pm: 20,
    porAlvo: false,
    alvo: 'Especial',
    duracao: 'Instantânea',
    dano: null,
    texto:
      'Todos os inimigos que você possa ver ficam abalados, atordoados, fracos ou lentos (escolha um).',
  },
  {
    id: 'devastation',
    nome: 'Devastação',
    pm: 30,
    porAlvo: false,
    alvo: 'Especial',
    duracao: 'Instantânea',
    dano: null,
    texto:
      'Você causa 30 pontos de dano de um tipo à sua escolha a cada inimigo que possa ver. Só para campeões ou elites de nível 30 ou superior, e só no último turno da rodada.',
  },
  {
    id: 'weaken',
    nome: 'Enfraquecer',
    pm: 10,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Cena',
    dano: null,
    texto:
      'Enquanto este feitiço durar, todas as fontes que causarem dano de um tipo à sua escolha causam 5 pontos de dano adicional ao alvo.',
  },
  {
    id: 'poison',
    nome: 'Envenenar',
    pm: 10,
    porAlvo: true,
    alvo: 'Até três criaturas',
    duracao: 'Instantânea',
    dano: null,
    texto: 'Todos os alvos atingidos pelo feitiço ficam envenenados.',
  },
  {
    id: 'fury',
    nome: 'Fúria',
    pm: 10,
    porAlvo: true,
    alvo: 'Até três criaturas',
    duracao: 'Instantânea',
    dano: null,
    texto: 'Todos os alvos atingidos pelo feitiço ficam enfurecidos.',
  },
  {
    id: 'lick-wounds',
    nome: 'Lamber Feridas',
    pm: 5,
    porAlvo: false,
    alvo: 'Pessoal',
    duracao: 'Instantânea',
    dano: null,
    texto:
      'Você recupera 20 PV. No 20º nível ou acima, 30 PV; no 40º ou acima, 40 PV; no 60º ou acima, 50 PV.',
  },
  {
    id: 'curse',
    nome: 'Maldição',
    pm: 5,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: null,
    texto: 'Escolha uma opção: o alvo fica abalado, atordoado, fraco ou lento.',
  },
  {
    id: 'mana-theft',
    nome: 'Roubo de Mana',
    pm: 10,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: 15,
    texto:
      'Você causa (RA + 15) pontos de dano de um tipo à sua escolha ao alvo. Em seguida, recupere PM igual à metade dos PV que ele perdeu.',
  },
  {
    id: 'life-theft',
    nome: 'Roubo de Vida',
    pm: 10,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: 15,
    texto:
      'Você causa (RA + 15) pontos de dano de um tipo à sua escolha ao alvo. Em seguida, recupere PV igual à metade dos PV que ele perdeu.',
  },
  {
    id: 'breath',
    nome: 'Sopro',
    pm: 5,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: 10,
    texto: 'Você causa (RA + 10) pontos de dano de um tipo à sua escolha ao alvo.',
  },
  {
    id: 'cursed-breath',
    nome: 'Sopro Amaldiçoado',
    pm: 10,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: 15,
    texto:
      'Você causa (RA + 15) pontos de dano de um tipo à sua escolha ao alvo, que também fica abalado, atordoado, fraco ou lento (escolha um).',
  },
  {
    id: 'ultracurse',
    nome: 'Ultramaldição',
    pm: 10,
    porAlvo: false,
    alvo: 'Uma criatura',
    duracao: 'Instantânea',
    dano: null,
    texto: 'Escolha duas opções: o alvo fica abalado, atordoado, fraco ou lento.',
  },
]

/** Os Feitiços de NPC ofensivos (o raio do livro, pp. 310–311): pedem Magic Check. */
export const FEITICOS_DE_NPC_OFENSIVOS = new Set([
  'weaken',
  'poison',
  'fury',
  'curse',
  'mana-theft',
  'life-theft',
  'breath',
  'cursed-breath',
  'ultracurse',
])

export const feiticoDeNpcDoCatalogo = (id: string) => FEITICOS_DE_NPC.find((f) => f.id === id)
