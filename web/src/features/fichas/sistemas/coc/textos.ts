import type { Caracteristica, CampoDosAntecedentes, Estado, GrupoDePericia, Pericia } from './dados'

/** Sigla e nome de cada característica (como na ficha do livro em português). */
export const NOME_DA_CARACTERISTICA: Record<Caracteristica, { sigla: string; nome: string }> = {
  str: { sigla: 'FOR', nome: 'Força' },
  con: { sigla: 'CON', nome: 'Constituição' },
  siz: { sigla: 'TAM', nome: 'Tamanho' },
  dex: { sigla: 'DES', nome: 'Destreza' },
  app: { sigla: 'APA', nome: 'Aparência' },
  int: { sigla: 'INT', nome: 'Inteligência' },
  pow: { sigla: 'POD', nome: 'Poder' },
  edu: { sigla: 'EDU', nome: 'Educação' },
}

export const NOME_DA_PERICIA: Record<Pericia, string> = {
  accounting: 'Contabilidade',
  anthropology: 'Antropologia',
  appraise: 'Avaliação',
  archaeology: 'Arqueologia',
  charm: 'Charme',
  climb: 'Escalar',
  computerUse: 'Usar Computadores',
  creditRating: 'Nível de Crédito',
  cthulhuMythos: 'Mythos de Cthulhu',
  disguise: 'Disfarce',
  dodge: 'Esquivar',
  driveAuto: 'Dirigir Automóveis',
  electricalRepair: 'Consertos Elétricos',
  electronics: 'Eletrônica',
  fastTalk: 'Lábia',
  fightingBrawl: 'Lutar (Briga)',
  firearmsHandgun: 'Armas de Fogo (Pistolas)',
  firearmsRifle: 'Armas de Fogo (Rifles/Espingardas)',
  firstAid: 'Primeiros Socorros',
  history: 'História',
  intimidate: 'Intimidação',
  jump: 'Saltar',
  languageOwn: 'Língua (Nativa)',
  law: 'Direito',
  libraryUse: 'Usar Bibliotecas',
  listen: 'Escutar',
  locksmith: 'Chaveiro',
  mechanicalRepair: 'Consertos Mecânicos',
  medicine: 'Medicina',
  naturalWorld: 'Mundo Natural',
  navigate: 'Navegação',
  occult: 'Ocultismo',
  operateHeavyMachinery: 'Operar Maquinário Pesado',
  persuade: 'Persuasão',
  psychoanalysis: 'Psicanálise',
  psychology: 'Psicologia',
  ride: 'Cavalgar',
  sleightOfHand: 'Prestidigitação',
  spotHidden: 'Encontrar',
  stealth: 'Furtividade',
  swim: 'Natação',
  throw: 'Arremessar',
  track: 'Rastrear',
}

/** Nome de cada grupo; o nome na ficha fica "Grupo (Especialização)". Incomum e livre: só o nome. */
export const NOME_DO_GRUPO: Record<GrupoDePericia, string> = {
  artCraft: 'Arte e Ofício',
  science: 'Ciência',
  fighting: 'Lutar',
  firearms: 'Armas de Fogo',
  pilot: 'Pilotar',
  language: 'Língua',
  survival: 'Sobrevivência',
  lore: 'Conhecimento',
  uncommon: 'Perícia incomum',
  custom: 'Outra perícia',
}

/** Nome mostrado de uma perícia de `otherSkills`. */
export function nomeDaOutraPericia(grupo: GrupoDePericia, nome: string): string {
  const n = nome.trim()
  if (grupo === 'uncommon' || grupo === 'custom') return n || NOME_DO_GRUPO[grupo]
  return n ? `${NOME_DO_GRUPO[grupo]} (${n})` : NOME_DO_GRUPO[grupo]
}

/** Uma sugestão do "Adicionar perícia": grupo, especialização e a base dela. */
export interface SugestaoDePericia {
  grupo: GrupoDePericia
  nome: string
  base: number
}

/** As especializações e as perícias incomuns do livro, com a base de cada uma. */
export const SUGESTOES_DE_PERICIA: SugestaoDePericia[] = [
  ...['Atuação', 'Belas Artes', 'Falsificação', 'Fotografia'].map((nome) => ({
    grupo: 'artCraft' as const,
    nome,
    base: 5,
  })),
  ...[
    'Astronomia',
    'Biologia',
    'Botânica',
    'Ciência Forense',
    'Criptografia',
    'Engenharia',
    'Farmácia',
    'Física',
    'Geologia',
    'Matemática',
    'Meteorologia',
    'Química',
    'Zoologia',
  ].map((nome) => ({ grupo: 'science' as const, nome, base: 1 })),
  { grupo: 'fighting', nome: 'Chicotes', base: 5 },
  { grupo: 'fighting', nome: 'Espadas', base: 20 },
  { grupo: 'fighting', nome: 'Garrote', base: 15 },
  { grupo: 'fighting', nome: 'Lanças', base: 20 },
  { grupo: 'fighting', nome: 'Machados', base: 15 },
  { grupo: 'fighting', nome: 'Manguais', base: 10 },
  { grupo: 'fighting', nome: 'Motosserras', base: 10 },
  { grupo: 'firearms', nome: 'Arcos', base: 15 },
  { grupo: 'firearms', nome: 'Armas Pesadas', base: 10 },
  { grupo: 'firearms', nome: 'Lança-Chamas', base: 10 },
  { grupo: 'firearms', nome: 'Metralhadoras', base: 10 },
  { grupo: 'firearms', nome: 'Submetralhadoras', base: 15 },
  ...['Aeronave', 'Barco'].map((nome) => ({ grupo: 'pilot' as const, nome, base: 1 })),
  { grupo: 'language', nome: '', base: 1 },
  ...['Ártico', 'Deserto', 'Mar', 'Floresta'].map((nome) => ({
    grupo: 'survival' as const,
    nome,
    base: 10,
  })),
  { grupo: 'lore', nome: '', base: 1 },
  { grupo: 'uncommon', nome: 'Artilharia', base: 1 },
  { grupo: 'uncommon', nome: 'Demolições', base: 1 },
  { grupo: 'uncommon', nome: 'Hipnose', base: 1 },
  { grupo: 'uncommon', nome: 'Leitura Labial', base: 1 },
  { grupo: 'uncommon', nome: 'Mergulho', base: 1 },
  { grupo: 'uncommon', nome: 'Treinar Animais', base: 5 },
]

export const NOME_DO_ESTADO: Record<Estado, { nome: string; dica: string }> = {
  majorWound: {
    nome: 'Ferimento grave',
    dica: 'Sofreu de uma vez dano igual ou maior que metade do PV máximo. Precisa de cuidados para se recuperar e corre risco de desmaiar.',
  },
  unconscious: { nome: 'Inconsciente', dica: 'Desmaiado: não age até acordar.' },
  dying: {
    nome: 'Morrendo',
    dica: 'Com ferimento grave e PV em 0. Sem Primeiros Socorros a tempo, morre.',
  },
  dead: {
    nome: 'Morto',
    dica: 'Dano maior que o PV máximo de uma vez, ou falhou no teste de CON morrendo.',
  },
  temporaryInsanity: {
    nome: 'Insanidade temporária',
    dica: 'Perdeu 5 ou mais de Sanidade de uma vez e passou no teste de INT (entendeu o que viu). Dura 1D10 horas.',
  },
  indefiniteInsanity: {
    nome: 'Insanidade indefinida',
    dica: 'Perdeu um quinto (ou mais) da Sanidade atual num mesmo dia. Dura meses, até o tratamento.',
  },
  permanentInsanity: {
    nome: 'Insanidade permanente',
    dica: 'Sanidade em 0: o investigador não volta mais a ser jogável.',
  },
}

export const CAMPO_DOS_ANTECEDENTES: Record<CampoDosAntecedentes, string> = {
  description: 'Descrição pessoal',
  ideology: 'Ideologia e crenças',
  people: 'Pessoas significativas',
  locations: 'Locais importantes',
  possessions: 'Pertences queridos',
  traits: 'Características',
  injuries: 'Ferimentos e cicatrizes',
  phobias: 'Fobias e manias',
  tomes: 'Tomos arcanos, feitiços e artefatos',
  encounters: 'Encontros com entidades estranhas',
}
