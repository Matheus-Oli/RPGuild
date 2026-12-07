import type { Atributo, Condicao, Pericia, Tamanho } from './dados'

/** Nomes em português do que fica em inglês no `data`. */

export const NOME_DO_ATRIBUTO: Record<Atributo, { sigla: string; nome: string }> = {
  str: { sigla: 'FOR', nome: 'Força' },
  dex: { sigla: 'DES', nome: 'Destreza' },
  con: { sigla: 'CON', nome: 'Constituição' },
  int: { sigla: 'INT', nome: 'Inteligência' },
  wis: { sigla: 'SAB', nome: 'Sabedoria' },
  cha: { sigla: 'CAR', nome: 'Carisma' },
}

export const NOME_DA_PERICIA: Record<Pericia, string> = {
  acrobatics: 'Acrobacia',
  animalHandling: 'Adestrar Animais',
  arcana: 'Arcanismo',
  athletics: 'Atletismo',
  deception: 'Enganação',
  history: 'História',
  insight: 'Intuição',
  intimidation: 'Intimidação',
  investigation: 'Investigação',
  medicine: 'Medicina',
  nature: 'Natureza',
  perception: 'Percepção',
  performance: 'Atuação',
  persuasion: 'Persuasão',
  religion: 'Religião',
  sleightOfHand: 'Prestidigitação',
  stealth: 'Furtividade',
  survival: 'Sobrevivência',
}

export const ATRIBUTO_DA_PERICIA: Record<Pericia, Atributo> = {
  acrobatics: 'dex',
  animalHandling: 'wis',
  arcana: 'int',
  athletics: 'str',
  deception: 'cha',
  history: 'int',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'int',
  medicine: 'wis',
  nature: 'int',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'int',
  sleightOfHand: 'dex',
  stealth: 'dex',
  survival: 'wis',
}

/** As condições, com o que cada uma faz (só para ler: a ficha não aplica nada sozinha). */
export const CONDICAO: Record<Condicao, { nome: string; desc: string }> = {
  grappled: {
    nome: 'Agarrado',
    desc: 'Deslocamento 0. Desvantagem em ataques contra quem não for quem agarra.',
  },
  frightened: {
    nome: 'Amedrontado',
    desc: 'Desvantagem em testes de atributo e ataques enquanto vê a fonte do medo. Não pode se aproximar dela.',
  },
  stunned: {
    nome: 'Atordoado',
    desc: 'Incapacitado. Falha em salvaguardas de Força e Destreza. Ataques contra você têm vantagem.',
  },
  prone: {
    nome: 'Caído',
    desc: 'Só rasteja. Desvantagem nos seus ataques. Ataques corpo a corpo a até 1,5 m têm vantagem contra você; à distância, desvantagem.',
  },
  blinded: {
    nome: 'Cego',
    desc: 'Não enxerga e falha em testes que dependem da visão. Seus ataques têm desvantagem; ataques contra você, vantagem.',
  },
  charmed: {
    nome: 'Enfeitiçado',
    desc: 'Não pode atacar quem o enfeitiçou, que tem vantagem nos testes sociais com você.',
  },
  poisoned: { nome: 'Envenenado', desc: 'Desvantagem em jogadas de ataque e testes de atributo.' },
  restrained: {
    nome: 'Impedido',
    desc: 'Deslocamento 0. Desvantagem nos seus ataques e em salvaguardas de Destreza. Ataques contra você têm vantagem.',
  },
  incapacitated: {
    nome: 'Incapacitado',
    desc: 'Não pode realizar ações, ações bônus nem reações. Perde a concentração e não pode falar.',
  },
  unconscious: {
    nome: 'Inconsciente',
    desc: 'Incapacitado e Caído. Solta o que segura, falha em salvaguardas de For e Des, e acertos a até 1,5 m são críticos.',
  },
  invisible: {
    nome: 'Invisível',
    desc: 'Vantagem na iniciativa. Seus ataques têm vantagem e os ataques contra você, desvantagem, se não for visto.',
  },
  paralyzed: {
    nome: 'Paralisado',
    desc: 'Incapacitado e com deslocamento 0. Falha em salvaguardas de For e Des; acertos a até 1,5 m são críticos.',
  },
  petrified: {
    nome: 'Petrificado',
    desc: 'Vira pedra: incapacitado, deslocamento 0, resistência a todo dano e imune a veneno.',
  },
  deafened: { nome: 'Surdo', desc: 'Não ouve e falha em testes que dependem da audição.' },
}

/** Os grupos de defesa, na ordem do card. */
export const GRUPO_DE_DEFESA = {
  resistance: { nome: 'Resistências', um: 'Resistência' },
  immunity: { nome: 'Imunidades', um: 'Imunidade' },
  vulnerability: { nome: 'Vulnerabilidades', um: 'Vulnerabilidade' },
  advantage: { nome: 'Vantagens', um: 'Vantagem' },
} as const

export const TIPOS_DE_DANO = [
  'Ácido',
  'Concussão',
  'Cortante',
  'Elétrico',
  'Energético',
  'Fogo',
  'Frio',
  'Necrótico',
  'Perfurante',
  'Psíquico',
  'Radiante',
  'Trovejante',
  'Veneno',
]

/** O nome de cada sentido do conteúdo. */
export const NOME_DO_SENTIDO = {
  darkvision: 'Visão no escuro',
  blindsight: 'Percepção às cegas',
  tremorsense: 'Sentido sísmico',
  truesight: 'Visão verdadeira',
} as const

/** O nome de cada tipo de dano pela chave do conteúdo (`damageType.key`). */
export const NOME_DO_TIPO_DE_DANO: Record<string, string> = {
  acid: 'Ácido',
  bludgeoning: 'Concussão',
  cold: 'Frio',
  fire: 'Fogo',
  force: 'Energético',
  lightning: 'Elétrico',
  necrotic: 'Necrótico',
  piercing: 'Perfurante',
  poison: 'Veneno',
  psychic: 'Psíquico',
  radiant: 'Radiante',
  slashing: 'Cortante',
  thunder: 'Trovejante',
}

export const GRUPO_DE_PROFICIENCIA = {
  armor: { nome: 'Armaduras', um: 'Armadura' },
  weapon: { nome: 'Armas', um: 'Arma' },
  tool: { nome: 'Ferramentas', um: 'Ferramenta' },
  language: { nome: 'Idiomas', um: 'Idioma' },
  other: { nome: 'Outras', um: 'Outra' },
} as const

export const TIPO_DE_COMPANHEIRO = {
  companion: 'Companheiro',
  mount: 'Montaria',
  familiar: 'Familiar',
  other: 'Outro',
} as const

export const NOME_DO_TAMANHO: Record<Tamanho, string> = {
  tiny: 'Minúsculo',
  small: 'Pequeno',
  medium: 'Médio',
  large: 'Grande',
  huge: 'Enorme',
  gargantuan: 'Imenso',
}

export const NIVEL_DE_PERICIA = {
  none: 'Sem treino',
  proficient: 'Proficiente',
  expert: 'Especialista',
} as const

export const NIVEL_DE_SALVAGUARDA = { none: 'Sem treino', proficient: 'Proficiente' } as const

export const nomeDoNivelDeMagia = (nivel: number) => (nivel === 0 ? 'Truque' : `Nível ${nivel}`)

/** Sugestões do "Editar personagem" (dá para digitar qualquer outro). */
export const SUGESTOES = {
  especies: [
    'Aasimar',
    'Anão',
    'Draconato',
    'Elfo',
    'Gnomo',
    'Golias',
    'Humano',
    'Orc',
    'Pequenino',
    'Tiferino',
  ],
  classes: [
    'Bárbaro',
    'Bardo',
    'Bruxo',
    'Clérigo',
    'Druida',
    'Feiticeiro',
    'Guerreiro',
    'Ladino',
    'Mago',
    'Monge',
    'Paladino',
    'Patrulheiro',
  ],
  antecedentes: [
    'Acólito',
    'Andarilho',
    'Artesão',
    'Charlatão',
    'Criminoso',
    'Eremita',
    'Escriba',
    'Fazendeiro',
    'Guarda',
    'Guia',
    'Marinheiro',
    'Mercador',
    'Nobre',
    'Sábio',
    'Soldado',
  ],
}
