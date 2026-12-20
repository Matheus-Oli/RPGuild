import type { Atributo, Dado } from '../dados'
import type { Espaco } from '../inventario'
import type { EspecDaForma } from '../atlas/armasPersonalizadas'
import type { TipoAprendido } from '../dados'
import type { LivroDoAtlas } from '../classes'
import { CLASSICOS_DO_ATLAS } from './classicosAtlas'
import { CLASSICOS_DO_NATURAL } from './classicosNatural'
import { CLASSICOS_DO_TECHNO } from './classicosTechno'
import type { Estrutura } from '../techno/veiculo'

/**
 * Os Personagens Clássicos do livro básico (p. 172–175): arquétipos de nível 5 que servem de ponto
 * de partida no assistente. Nomes como na edição brasileira (são só rótulos, não termos de regra).
 * O zenit que o livro mostra já soma a média do dinheiro inicial (70); aqui o que sobra dos 500 sai
 * das compras e o dinheiro inicial é rolado, como para todos.
 *
 * Mago Monstruoso: o livro dá ao Chimerist 3 níveis com duas Skills e ao Wayfarer 1 nível com
 * Faithful Companion SL 2; ficou Chimerist 2 e Wayfarer 2 (decisão do Matheus, passo 11).
 */
export interface ClassicoFu {
  id: string
  nome: string
  atributos: Record<Atributo, Dado>
  /** Cada classe com as Skills e o SL de cada uma (o nível da classe é a soma). */
  classes: { classe: string; skills: [string, number][] }[]
  feiticos: string[]
  arcanos: string[]
  /** Os itens comprados; com `espaco`, já equipados. */
  itens: { id: string; espaco?: Espaco }[]
  /** Os degraus de Gadgets do Tinkerer (1 básico, 2 avançado, 3 superior). */
  gadgets?: Partial<Record<'alchemy' | 'infusions' | 'magitech', number>>
  /** O que vai para as Anotações (o que a ficha ainda não guarda). */
  anotacoes?: string
  /** Uma escolha que o livro deixa em aberto. */
  falta?: string
  /** De qual livro vem (o do Atlas High Fantasy aparece com o rótulo). */
  livro?: LivroDoAtlas
  /** Danças, Símbolos, escalas e tons já aprendidos (Atlas High Fantasy). */
  aprendidos?: { kind: TipoAprendido; catalog: string }[]
  /** As magissementes que o Floralist já conhece (Atlas Natural Fantasy). */
  jardim?: string[]
  /** Uma arma personalizada (Atlas High Fantasy), equipada na mão principal; `formas` = as outras (Shifting). */
  armaPersonalizada?: { nome: string; spec: EspecDaForma; formas?: EspecDaForma[] }
  /** O Veículo Pessoal do Pilot (Atlas Techno Fantasy): a estrutura e os ids dos módulos (todos ativos). */
  veiculo?: { estrutura: Estrutura; modulos: string[] }
  /** As mnemosferas iniciais (Tecnosferas, Atlas Techno Fantasy): a classe e as Skills com o SL. */
  mnemosferas?: { nome: string; classe: string; skills: [string, number][] }[]
}

const atr = (dex: Dado, mig: Dado, ins: Dado, wlp: Dado) => ({ dex, ins, mig, wlp })

const CLASSICOS_BASICOS: ClassicoFu[] = [
  {
    id: 'alchemist',
    nome: 'Alquimista',
    atributos: atr(8, 6, 10, 8),
    classes: [
      {
        classe: 'wayfarer',
        skills: [
          ['tavern-talk', 1],
          ['resourceful', 1],
        ],
      },
      {
        classe: 'tinkerer',
        skills: [
          ['potion-rain', 1],
          ['gadgets', 1],
          ['secret-formula', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'steel-dagger', espaco: 'mainHand' },
      { id: 'crossbow' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
    gadgets: { alchemy: 1 },
  },
  {
    id: 'gambler',
    nome: 'Apostador',
    atributos: atr(10, 6, 8, 8),
    classes: [
      {
        classe: 'entropist',
        skills: [
          ['entropic-magic', 1],
          ['lucky-seven', 1],
        ],
      },
      {
        classe: 'rogue',
        skills: [
          ['high-speed', 1],
          ['dodge', 1],
        ],
      },
      { classe: 'weaponmaster', skills: [['melee-weapon-mastery', 1]] },
    ],
    feiticos: ['gamble'],
    arcanos: [],
    itens: [
      { id: 'silk-shirt', espaco: 'armor' },
      { id: 'rapier', espaco: 'mainHand' },
      { id: 'shuriken', espaco: 'offHand' },
    ],
  },
  {
    id: 'dark-knight',
    nome: 'Cavaleiro Negro',
    atributos: atr(8, 10, 6, 8),
    classes: [
      { classe: 'entropist', skills: [['entropic-magic', 1]] },
      { classe: 'darkblade', skills: [['shadow-strike', 2]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['melee-weapon-mastery', 1],
        ],
      },
    ],
    feiticos: ['drain-vigor'],
    arcanos: [],
    itens: [
      { id: 'greatsword', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  {
    id: 'healer',
    nome: 'Curandeiro',
    atributos: atr(6, 8, 8, 10),
    classes: [
      { classe: 'spiritist', skills: [['spiritual-magic', 3]] },
      {
        classe: 'orator',
        skills: [
          ['my-trust-in-you', 1],
          ['encourage', 1],
        ],
      },
    ],
    feiticos: ['heal', 'lux', 'cleanse'],
    arcanos: [],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'magic-duelist',
    nome: 'Duelista Mágico',
    atributos: atr(10, 6, 8, 8),
    classes: [
      { classe: 'elementalist', skills: [['elemental-magic', 2]] },
      { classe: 'spiritist', skills: [['spiritual-magic', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['counterattack', 1],
          ['bladestorm', 1],
        ],
      },
    ],
    feiticos: ['elemental-weapon', 'elemental-shroud', 'aura'],
    arcanos: [],
    itens: [
      { id: 'silk-shirt', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'rapier', espaco: 'mainHand' },
    ],
  },
  {
    id: 'red-mage',
    nome: 'Feiticeiro Vermelho',
    atributos: atr(8, 8, 10, 6),
    classes: [
      {
        classe: 'elementalist',
        skills: [
          ['spellblade', 2],
          ['elemental-magic', 1],
        ],
      },
      { classe: 'spiritist', skills: [['spiritual-magic', 1]] },
      { classe: 'weaponmaster', skills: [['melee-weapon-mastery', 1]] },
    ],
    feiticos: ['iceberg', 'heal'],
    arcanos: [],
    itens: [
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'rapier', espaco: 'mainHand' },
      { id: 'combat-tunic', espaco: 'armor' },
    ],
  },
  {
    id: 'summoner',
    nome: 'Invocador',
    atributos: atr(8, 6, 8, 10),
    classes: [
      {
        classe: 'arcanist',
        skills: [
          ['arcane-regeneration', 2],
          ['bind-and-summon', 1],
        ],
      },
      { classe: 'spiritist', skills: [['spiritual-magic', 2]] },
    ],
    feiticos: ['barrier', 'mercy'],
    arcanos: [],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    falta: 'O livro sugere vincular o Arcano do Grimório ou o da Torre.',
  },
  {
    id: 'thief',
    nome: 'Ladrão',
    atributos: atr(10, 6, 8, 8),
    classes: [
      {
        classe: 'rogue',
        skills: [
          ['high-speed', 1],
          ['cheap-shot', 1],
          ['soul-steal', 1],
        ],
      },
      { classe: 'weaponmaster', skills: [['bone-crusher', 2]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'steel-dagger', espaco: 'mainHand' },
      { id: 'steel-dagger', espaco: 'offHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
  },
  {
    id: 'monster-mage',
    nome: 'Mago Monstruoso',
    atributos: atr(8, 10, 6, 8),
    classes: [
      {
        classe: 'chimerist',
        skills: [
          ['spell-mimic', 1],
          ['feral-speech', 1],
        ],
      },
      { classe: 'wayfarer', skills: [['faithful-companion', 2]] },
      { classe: 'weaponmaster', skills: [['breach', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'broadaxe', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
    ],
  },
  {
    id: 'ninja',
    nome: 'Ninja',
    atributos: atr(10, 6, 8, 8),
    classes: [
      { classe: 'sharpshooter', skills: [['warning-shot', 1]] },
      {
        classe: 'rogue',
        skills: [
          ['dodge', 2],
          ['cheap-shot', 1],
        ],
      },
      { classe: 'weaponmaster', skills: [['bone-crusher', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'steel-dagger', espaco: 'mainHand' },
      { id: 'shuriken', espaco: 'offHand' },
      { id: 'combat-tunic', espaco: 'armor' },
    ],
  },
  {
    id: 'gunslinger',
    nome: 'Pistoleiro',
    atributos: atr(10, 8, 8, 6),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['barrage', 1],
          ['crossfire', 1],
          ['ranged-weapon-mastery', 1],
        ],
      },
      { classe: 'tinkerer', skills: [['gadgets', 2]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'pistol', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
    gadgets: { infusions: 2 },
  },
  {
    id: 'pirate',
    nome: 'Pirata',
    atributos: atr(8, 10, 6, 8),
    classes: [
      {
        classe: 'elementalist',
        skills: [
          ['elemental-magic', 1],
          ['spellblade', 1],
        ],
      },
      {
        classe: 'fury',
        skills: [
          ['adrenaline', 1],
          ['provoke', 1],
        ],
      },
      { classe: 'weaponmaster', skills: [['breach', 1]] },
    ],
    feiticos: ['thunderbolt'],
    arcanos: [],
    itens: [
      { id: 'silk-shirt', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'broadaxe', espaco: 'mainHand' },
    ],
  },
  {
    id: 'ranger',
    nome: 'Patrulheiro',
    atributos: atr(10, 8, 8, 6),
    classes: [
      {
        classe: 'wayfarer',
        skills: [
          ['resourceful', 1],
          ['well-traveled', 1],
        ],
      },
      {
        classe: 'sharpshooter',
        skills: [
          ['barrage', 1],
          ['ranged-weapon-mastery', 1],
          ['warning-shot', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'steel-dagger' },
      { id: 'shortbow', espaco: 'mainHand' },
      { id: 'silk-shirt', espaco: 'armor' },
    ],
  },
  {
    id: 'brawler',
    nome: 'Pugilista',
    atributos: atr(8, 10, 6, 8),
    classes: [
      {
        classe: 'fury',
        skills: [
          ['adrenaline', 1],
          ['frenzy', 1],
          ['withstand', 1],
        ],
      },
      {
        classe: 'weaponmaster',
        skills: [
          ['counterattack', 1],
          ['bone-crusher', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'iron-knuckle', espaco: 'mainHand' },
      { id: 'iron-knuckle', espaco: 'offHand' },
      { id: 'combat-tunic', espaco: 'armor' },
    ],
  },
  {
    id: 'samurai',
    nome: 'Samurai',
    atributos: atr(8, 8, 8, 8),
    classes: [
      { classe: 'spiritist', skills: [['spiritual-magic', 1]] },
      { classe: 'guardian', skills: [['defensive-mastery', 2]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['counterattack', 1],
          ['melee-weapon-mastery', 1],
        ],
      },
    ],
    feiticos: ['soul-weapon'],
    arcanos: [],
    itens: [
      { id: 'katana', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  {
    id: 'sage',
    nome: 'Sábio',
    atributos: atr(6, 6, 10, 10),
    classes: [
      { classe: 'elementalist', skills: [['elemental-magic', 3]] },
      {
        classe: 'loremaster',
        skills: [
          ['focused', 1],
          ['flash-of-insight', 1],
        ],
      },
    ],
    feiticos: ['glacies', 'fulgur', 'ignis'],
    arcanos: [],
    itens: [
      { id: 'sage-robe', espaco: 'armor' },
      { id: 'tome', espaco: 'mainHand' },
    ],
  },
  {
    id: 'soldier',
    nome: 'Soldado',
    atributos: atr(8, 10, 6, 8),
    classes: [
      {
        classe: 'guardian',
        skills: [
          ['bodyguard', 1],
          ['protect', 1],
        ],
      },
      {
        classe: 'weaponmaster',
        skills: [
          ['bone-crusher', 2],
          ['breach', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'brigandine', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'bronze-sword', espaco: 'mainHand' },
    ],
  },
  {
    id: 'technomage',
    nome: 'Tecnomágico',
    atributos: atr(8, 6, 10, 8),
    classes: [
      { classe: 'loremaster', skills: [['quick-assessment', 2]] },
      { classe: 'tinkerer', skills: [['gadgets', 3]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'steel-dagger', espaco: 'mainHand' },
      { id: 'bronze-shield', espaco: 'offHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    gadgets: { magitech: 3 },
    anotacoes: 'Magisferas: Clarão, Curar e Mortalha Elemental.',
  },
  {
    id: 'troubadour',
    nome: 'Trovador',
    atributos: atr(10, 6, 8, 8),
    classes: [
      { classe: 'wayfarer', skills: [['well-traveled', 1]] },
      { classe: 'spiritist', skills: [['spiritual-magic', 2]] },
      {
        classe: 'orator',
        skills: [
          ['unexpected-ally', 1],
          ['condemn', 1],
        ],
      },
    ],
    feiticos: ['awaken', 'enrage'],
    arcanos: [],
    itens: [
      { id: 'steel-dagger', espaco: 'mainHand' },
      { id: 'silk-shirt', espaco: 'armor' },
      { id: 'bronze-shield', espaco: 'offHand' },
    ],
  },
  {
    id: 'valkyrie',
    nome: 'Valquíria',
    atributos: atr(8, 8, 8, 8),
    classes: [
      { classe: 'elementalist', skills: [['elemental-magic', 1]] },
      { classe: 'guardian', skills: [['fortress', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['melee-weapon-mastery', 2],
        ],
      },
    ],
    feiticos: ['soaring-strike'],
    arcanos: [],
    itens: [
      { id: 'brigandine', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'light-spear', espaco: 'mainHand' },
    ],
  },
]

export const CLASSICOS: ClassicoFu[] = [
  ...CLASSICOS_BASICOS,
  ...CLASSICOS_DO_ATLAS,
  ...CLASSICOS_DO_NATURAL,
  ...CLASSICOS_DO_TECHNO,
]

export const classicoDoId = (id: string | null) => CLASSICOS.find((c) => c.id === id) ?? null
