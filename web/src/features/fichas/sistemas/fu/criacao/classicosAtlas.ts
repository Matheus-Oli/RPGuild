import type { Atributo, Dado } from '../dados'
import type { EspecDaForma } from '../atlas/armasPersonalizadas'
import type { ClassicoFu } from './classicos'

/**
 * Os "Novos Personagens Clássicos" do Atlas High Fantasy (p. 132–135), nível 5. Nomes como na edição
 * brasileira. Nos livros a lista de atributos vem na ordem Destreza, Astúcia, Vigor, Vontade; `atr`
 * recebe na ordem dex, mig, ins, wlp (como em `classicos.ts`).
 *
 * "NP" no Atlas é o nível do personagem; aqui só entram os SL das Skills. Escolha aberta do livro
 * (HP ou MP do Dançarino) fica no padrão (HP) e pode ser trocada no card Classes.
 */
const atr = (dex: Dado, mig: Dado, ins: Dado, wlp: Dado): Record<Atributo, Dado> => ({
  dex,
  ins,
  mig,
  wlp,
})
const dex = (a: 'ins' | 'mig'): readonly [Atributo, Atributo] => ['dex', a]
const arma = (
  nome: string,
  categoria: EspecDaForma['categoria'],
  distancia: boolean,
  precisao: readonly [Atributo, Atributo],
  personalizacoes: string[],
  elemento?: EspecDaForma['elemento'],
) => ({ nome, spec: { categoria, distancia, precisao, personalizacoes, elemento } })
const dancas = (...ids: string[]) => ids.map((catalog) => ({ kind: 'dance' as const, catalog }))
const simbolos = (...ids: string[]) => ids.map((catalog) => ({ kind: 'symbol' as const, catalog }))
const verso = (escala: string, ...tons: string[]) => [
  { kind: 'scale' as const, catalog: escala },
  ...tons.map((catalog) => ({ kind: 'tone' as const, catalog })),
]

export const CLASSICOS_DO_ATLAS: ClassicoFu[] = [
  {
    id: 'acrobat',
    nome: 'Acrobata',
    livro: 'high-fantasy',
    atributos: atr(10, 6, 8, 8),
    classes: [
      { classe: 'sharpshooter', skills: [['warning-shot', 1]] },
      {
        classe: 'dancer',
        skills: [
          ['dance', 2],
          ['war-dancer', 1],
        ],
      },
      { classe: 'fury', skills: [['frenzy', 1]] },
    ],
    aprendidos: dancas('phoenix', 'ouroboros'),
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'shuriken', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'traveling-artist',
    nome: 'Artista Viajante',
    livro: 'high-fantasy',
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
        classe: 'symbolist',
        skills: [
          ['mirage', 1],
          ['symbolism', 2],
        ],
      },
    ],
    aprendidos: simbolos('elements', 'growth', 'protection', 'rebellion'),
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'star',
    nome: 'Astro',
    livro: 'high-fantasy',
    atributos: atr(8, 6, 8, 10),
    classes: [
      {
        classe: 'orator',
        skills: [
          ['unexpected-ally', 1],
          ['my-trust-in-you', 1],
        ],
      },
      { classe: 'chanter', skills: [['magichant', 3]] },
    ],
    aprendidos: verso('flame', 'calm', 'vibrant', 'solemn'),
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    anotacoes: 'Cajado descrito como um microfone num pedestal.',
  },
  {
    id: 'dancing-witch',
    nome: 'Bruxa Dançarina',
    livro: 'high-fantasy',
    atributos: atr(6, 8, 8, 10),
    classes: [
      {
        classe: 'dancer',
        skills: [
          ['dance', 2],
          ['war-dancer', 1],
        ],
      },
      { classe: 'elementalist', skills: [['magic-artillery', 1]] },
      { classe: 'entropist', skills: [['entropic-magic', 1]] },
    ],
    aprendidos: dancas('griffin', 'yeti'),
    feiticos: ['drain-vigor'],
    arcanos: [],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
  },
  {
    id: 'fencer',
    nome: 'Esgrimista',
    livro: 'high-fantasy',
    atributos: atr(10, 8, 8, 6),
    classes: [
      { classe: 'dancer', skills: [['dance', 2]] },
      { classe: 'rogue', skills: [['cheap-shot', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['counterattack', 1],
          ['bone-crusher', 1],
        ],
      },
    ],
    aprendidos: dancas('kraken', 'peacock'),
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'rapier', espaco: 'mainHand' },
      { id: 'combat-tunic', espaco: 'armor' },
    ],
  },
  {
    id: 'strategist',
    nome: 'Estrategista',
    livro: 'high-fantasy',
    atributos: atr(6, 8, 10, 8),
    classes: [
      {
        classe: 'commander',
        skills: [
          ['devastating-carriage', 1],
          ['bishops-decree', 1],
          ['kings-castle', 1],
        ],
      },
      {
        classe: 'loremaster',
        skills: [
          ['knowledge-is-power', 1],
          ['flash-of-insight', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'pistol', espaco: 'mainHand' },
      { id: 'bronze-shield', espaco: 'offHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
  },
  {
    id: 'exorcist',
    nome: 'Exorcista',
    livro: 'high-fantasy',
    atributos: atr(8, 8, 8, 8),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['hawkeye', 1],
          ['ranged-weapon-mastery', 1],
        ],
      },
      { classe: 'spiritist', skills: [['spiritual-magic', 1]] },
      {
        classe: 'symbolist',
        skills: [
          ['symbolic-connection', 1],
          ['symbolism', 1],
        ],
      },
    ],
    aprendidos: simbolos('bonds', 'truth'),
    feiticos: ['soul-weapon'],
    arcanos: [],
    itens: [
      { id: 'shortbow', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'metalhead',
    nome: 'Metaleiro',
    livro: 'high-fantasy',
    atributos: atr(6, 10, 8, 8),
    classes: [
      { classe: 'fury', skills: [['provoke', 1]] },
      { classe: 'weaponmaster', skills: [['breach', 1]] },
      {
        classe: 'chanter',
        skills: [
          ['magichant', 2],
          ['vibrato', 1],
        ],
      },
    ],
    aprendidos: verso('thunder', 'agitated', 'menacing'),
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'waraxe', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  {
    id: 'runologist',
    nome: 'Runologista',
    livro: 'high-fantasy',
    atributos: atr(6, 8, 10, 8),
    classes: [
      {
        classe: 'arcanist',
        skills: [
          ['ritual-arcanism', 1],
          ['emergency-arcanum', 1],
          ['bind-and-summon', 1],
        ],
      },
      {
        classe: 'symbolist',
        skills: [
          ['symbolism', 1],
          ['personal-touch', 1],
        ],
      },
    ],
    aprendidos: simbolos('creation', 'elements'),
    feiticos: [],
    arcanos: ['forge'],
    itens: [
      { id: 'iron-hammer', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
    ],
  },
  {
    id: 'sergeant',
    nome: 'Sargento',
    livro: 'high-fantasy',
    atributos: atr(6, 10, 8, 8),
    classes: [
      {
        classe: 'commander',
        skills: [
          ['cavalry-charge', 1],
          ['queens-gambit', 1],
        ],
      },
      { classe: 'fury', skills: [['indomitable-spirit', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['bone-crusher', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'broadaxe', espaco: 'mainHand' },
      { id: 'brigandine', espaco: 'armor' },
      { id: 'bronze-shield', espaco: 'offHand' },
    ],
  },
  {
    id: 'valiant-knight',
    nome: 'Cavaleiro Valoroso',
    livro: 'high-fantasy',
    atributos: atr(8, 10, 6, 8),
    classes: [
      {
        classe: 'commander',
        skills: [
          ['cavalry-charge', 1],
          ['queens-gambit', 1],
        ],
      },
      { classe: 'guardian', skills: [['protect', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['counterattack', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'greatsword', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  {
    id: 'naive-chosen',
    nome: 'Escolhido Ingênuo',
    livro: 'high-fantasy',
    atributos: atr(6, 8, 8, 10),
    classes: [
      {
        classe: 'arcanist',
        skills: [
          ['ritual-arcanism', 1],
          ['bind-and-summon', 1],
        ],
      },
      { classe: 'orator', skills: [['my-trust-in-you', 1]] },
      { classe: 'chanter', skills: [['magichant', 2]] },
    ],
    aprendidos: verso('radiance', 'calm', 'solemn'),
    feiticos: [],
    arcanos: ['tower'],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'young-sage',
    nome: 'Jovem Sábio',
    livro: 'high-fantasy',
    atributos: atr(6, 6, 10, 10),
    classes: [
      { classe: 'elementalist', skills: [['elemental-magic', 3]] },
      { classe: 'entropist', skills: [['entropic-magic', 1]] },
      { classe: 'loremaster', skills: [['flash-of-insight', 1]] },
    ],
    feiticos: ['fulgur', 'glacies', 'ignis', 'acceleration'],
    arcanos: [],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'charming-thief',
    nome: 'Ladrão Charmoso',
    livro: 'high-fantasy',
    atributos: atr(10, 8, 8, 6),
    classes: [
      { classe: 'wayfarer', skills: [['tavern-talk', 1]] },
      {
        classe: 'rogue',
        skills: [
          ['dodge', 1],
          ['cheap-shot', 1],
          ['soul-steal', 1],
        ],
      },
      { classe: 'weaponmaster', skills: [['bone-crusher', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'combat-tunic', espaco: 'armor' }],
    armaPersonalizada: arma('Adagas gêmeas', 'dagger', false, dex('ins'), ['accurate', 'quick']),
  },
  // A Banda (p. 135): todos Virtuosos, cada um com uma arma personalizada.
  {
    id: 'party-soul',
    nome: 'Alma da Festa',
    livro: 'high-fantasy',
    atributos: atr(8, 8, 6, 10),
    classes: [
      {
        classe: 'chanter',
        skills: [
          ['magichant', 2],
          ['vibrato', 1],
        ],
      },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['bone-crusher', 1],
        ],
      },
    ],
    aprendidos: verso('thunder', 'agitated', 'menacing'),
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'travel-garb', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Tambor de mão',
      'heavy',
      false,
      dex('mig'),
      ['accurate', 'elemental', 'powerful'],
      'bolt',
    ),
  },
  {
    id: 'gothic-diva',
    nome: 'Diva Gótica',
    livro: 'high-fantasy',
    atributos: atr(10, 8, 6, 8),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['ranged-weapon-mastery', 1],
          ['warning-shot', 1],
        ],
      },
      { classe: 'dancer', skills: [['dance', 1]] },
      {
        classe: 'chanter',
        skills: [
          ['magichant', 1],
          ['vibrato', 1],
        ],
      },
    ],
    aprendidos: [...dancas('nightmare'), ...verso('wind', 'morbid')],
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'combat-tunic', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Violino Estridente',
      'flail',
      true,
      dex('ins'),
      ['elemental', 'quick'],
      'air',
    ),
  },
  {
    id: 'tough-big-sister',
    nome: 'Irmã Mais Velha Durona',
    livro: 'high-fantasy',
    atributos: atr(8, 10, 6, 8),
    classes: [
      { classe: 'fury', skills: [['provoke', 1]] },
      { classe: 'guardian', skills: [['protect', 1]] },
      {
        classe: 'chanter',
        skills: [
          ['magichant', 2],
          ['sound-barrier', 1],
        ],
      },
    ],
    aprendidos: verso('iron', 'vibrant'),
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
    armaPersonalizada: arma('Baixo Encouraçado', 'heavy', false, dex('mig'), [
      'defense-boost',
      'accurate',
      'powerful',
    ]),
    anotacoes:
      'O livro lista 3 níveis de Virtuoso com Magicanto e Barreira Sonora; ficou Magicanto 2 e Barreira Sonora 1.',
  },
  {
    id: 'golden-hearted-siren',
    nome: 'Sereia do Coração de Ouro',
    livro: 'high-fantasy',
    atributos: atr(8, 6, 8, 10),
    classes: [
      { classe: 'orator', skills: [['unexpected-ally', 1]] },
      {
        classe: 'chanter',
        skills: [
          ['sirens-song', 1],
          ['magichant', 3],
        ],
      },
    ],
    aprendidos: [...verso('flame', 'calm', 'menacing'), ...verso('frost')],
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'silk-shirt', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Microfone Enfeitiçado',
      'arcane',
      true,
      dex('ins'),
      ['accurate', 'elemental', 'defense-boost'],
      'light',
    ),
  },
]
