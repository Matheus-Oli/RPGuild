import type { TipoDoConteudo } from '@/lib/api/conteudo'

/** Os filtros do modal do catálogo, por tipo (os mesmos da API: `api/README.md`, Catálogo). */

export interface OpcaoDoFiltro {
  valor: string
  rotulo: string
}

export interface FiltroDoCatalogo {
  /** O nome do filtro na query da API (`level`, `school`, `class`…). */
  chave: string
  rotulo: string
  /** As opções fixas, ou `classes`: as classes do catálogo (o valor é o slug). */
  opcoes: OpcaoDoFiltro[] | 'classes'
}

/** O nome de cada tipo que dá para adicionar do catálogo. */
export const NOME_DO_TIPO: Partial<Record<TipoDoConteudo, string>> = {
  equipment: 'Equipamento',
  magicItem: 'Item mágico',
  spell: 'Magia',
  feature: 'Característica',
  feat: 'Talento',
  monster: 'Criatura',
}

const opcoes = (mapa: Record<string, string>): OpcaoDoFiltro[] =>
  Object.entries(mapa).map(([valor, rotulo]) => ({ valor, rotulo }))

export const NOME_DA_ESCOLA: Record<string, string> = {
  abjuration: 'Abjuração',
  conjuration: 'Conjuração',
  divination: 'Adivinhação',
  enchantment: 'Encantamento',
  evocation: 'Evocação',
  illusion: 'Ilusão',
  necromancy: 'Necromancia',
  transmutation: 'Transmutação',
}

export const NOME_DO_KIND: Record<string, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  shield: 'Escudo',
  gear: 'Equipamento de aventura',
  ammunition: 'Munição',
  focus: 'Foco',
  tool: 'Ferramenta',
  pack: 'Pacote',
  mount: 'Montaria',
  tack: 'Arreio',
  vehicle: 'Veículo',
  poison: 'Veneno',
  service: 'Serviço',
  lifestyle: 'Estilo de vida',
}

export const NOME_DA_RARIDADE: Record<string, string> = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  veryRare: 'Muito Raro',
  legendary: 'Lendário',
  artifact: 'Artefato',
  varies: 'Variável',
}

export const NOME_DO_TIPO_DE_CRIATURA: Record<string, string> = {
  aberration: 'Aberração',
  beast: 'Fera',
  celestial: 'Celestial',
  construct: 'Constructo',
  dragon: 'Dragão',
  elemental: 'Elemental',
  fey: 'Fada',
  fiend: 'Ínfero',
  giant: 'Gigante',
  humanoid: 'Humanoide',
  monstrosity: 'Monstruosidade',
  ooze: 'Limo',
  plant: 'Planta',
  undead: 'Morto-Vivo',
}

export const NOME_DA_CATEGORIA_DE_TALENTO: Record<string, string> = {
  origin: 'Origem',
  general: 'Geral',
  fightingStyle: 'Estilo de Luta',
  epicBoon: 'Dádiva Épica',
}

const NIVEIS_DE_MAGIA: OpcaoDoFiltro[] = Array.from({ length: 10 }, (_, n) => ({
  valor: String(n),
  rotulo: n === 0 ? 'Truque' : `Nível ${n}`,
}))

const NDS: OpcaoDoFiltro[] = [
  '0',
  '1/8',
  '1/4',
  '1/2',
  ...Array.from({ length: 30 }, (_, i) => String(i + 1)),
].map((valor) => ({ valor, rotulo: `ND ${valor}` }))

export const FILTROS: Partial<Record<TipoDoConteudo, FiltroDoCatalogo[]>> = {
  spell: [
    { chave: 'level', rotulo: 'Nível', opcoes: NIVEIS_DE_MAGIA },
    { chave: 'school', rotulo: 'Escola', opcoes: opcoes(NOME_DA_ESCOLA) },
    { chave: 'class', rotulo: 'Classe', opcoes: 'classes' },
  ],
  equipment: [{ chave: 'kind', rotulo: 'Tipo', opcoes: opcoes(NOME_DO_KIND) }],
  magicItem: [{ chave: 'rarity', rotulo: 'Raridade', opcoes: opcoes(NOME_DA_RARIDADE) }],
  monster: [
    { chave: 'cr', rotulo: 'ND', opcoes: NDS },
    { chave: 'creatureType', rotulo: 'Tipo de criatura', opcoes: opcoes(NOME_DO_TIPO_DE_CRIATURA) },
  ],
  feature: [{ chave: 'class', rotulo: 'Classe', opcoes: 'classes' }],
  feat: [{ chave: 'category', rotulo: 'Categoria', opcoes: opcoes(NOME_DA_CATEGORIA_DE_TALENTO) }],
}
