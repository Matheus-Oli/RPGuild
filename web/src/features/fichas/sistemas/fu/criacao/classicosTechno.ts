import type { EspecDaForma } from '../atlas/armasPersonalizadas'
import type { Atributo, Dado } from '../dados'
import type { ClassicoFu } from './classicos'

/**
 * Os "Novos Personagens Clássicos" do Atlas Techno Fantasy (pp. 146–149), nível 5: dez soltos, a Célula Rebelde (com
 * a mnemosfera inicial das Tecnosferas) e Os Pilotos. Nomes como na edição brasileira. `atr` segue a ordem do livro:
 * Destreza, Astúcia, Vigor, Vontade.
 *
 * Onde o livro dá o NP de uma Skill, ele entra como o SL. Os módulos do Veículo Pessoal entram todos ativos (o limite
 * de ativos é 3 + NP).
 */
const atr = (dex: Dado, ins: Dado, mig: Dado, wlp: Dado): Record<Atributo, Dado> => ({
  dex,
  ins,
  mig,
  wlp,
})
const DA: readonly [Atributo, Atributo] = ['dex', 'ins']
const DV: readonly [Atributo, Atributo] = ['dex', 'mig']
const arma = (
  nome: string,
  categoria: EspecDaForma['categoria'],
  distancia: boolean,
  precisao: readonly [Atributo, Atributo],
  personalizacoes: string[],
  elemento?: EspecDaForma['elemento'],
) => ({ nome, spec: { categoria, distancia, precisao, personalizacoes, elemento } })

const L = 'techno-fantasy' as const

export const CLASSICOS_DO_TECHNO: ClassicoFu[] = [
  {
    id: 'chimeric-hunter',
    nome: 'Caçador Quimérico',
    livro: L,
    atributos: atr(8, 10, 8, 6),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['barrage', 1],
          ['hawkeye', 1],
        ],
      },
      { classe: 'mutant', skills: [['theriomorphosis', 3]] },
    ],
    feiticos: [],
    arcanos: [],
    aprendidos: [
      { kind: 'therioform', catalog: 'arpatid' },
      { kind: 'therioform', catalog: 'electrophora' },
      { kind: 'therioform', catalog: 'toxicophora' },
    ],
    itens: [{ id: 'bronze-plate', espaco: 'armor' }],
    armaPersonalizada: arma('Arbalesta defensiva', 'bow', true, DA, [
      'accurate',
      'powerful',
      'defense-boost',
    ]),
  },
  {
    id: 'road-knight',
    nome: 'Cavaleiro da Estrada',
    livro: L,
    atributos: atr(10, 8, 8, 6),
    classes: [
      { classe: 'rogue', skills: [['high-speed', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['melee-weapon-mastery', 1],
        ],
      },
      {
        classe: 'pilot',
        skills: [
          ['heart-in-the-engine', 1],
          ['personal-vehicle', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    veiculo: { estrutura: 'mount', modulos: ['flexible-cover', 'quick-interface', 'turbo'] },
    itens: [
      { id: 'light-spear', espaco: 'mainHand' },
      { id: 'runic-shield', espaco: 'offHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
  },
  {
    id: 'cybervampire',
    nome: 'Cibervampiro',
    livro: L,
    atributos: atr(8, 10, 6, 8),
    classes: [
      { classe: 'sharpshooter', skills: [['barrage', 1]] },
      { classe: 'entropist', skills: [['entropic-magic', 1]] },
      {
        classe: 'mutant',
        skills: [
          ['biophagy', 1],
          ['theriomorphosis', 2],
        ],
      },
    ],
    feiticos: ['drain-vigor'],
    arcanos: [],
    aprendidos: [
      { kind: 'therioform', catalog: 'neurophagoid' },
      { kind: 'therioform', catalog: 'pterotheria' },
    ],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Revólver "Penitência"',
      'firearm',
      true,
      DA,
      ['accurate', 'elemental', 'magic-defense-boost'],
      'light',
    ),
  },
  {
    id: 'test-subject',
    nome: 'Cobaia',
    livro: L,
    atributos: atr(8, 8, 10, 6),
    classes: [
      { classe: 'fury', skills: [['frenzy', 1]] },
      {
        classe: 'mutant',
        skills: [
          ['acromorphosis', 1],
          ['genoclepsis', 1],
          ['theriomorphosis', 1],
        ],
      },
      { classe: 'chimerist', skills: [['spell-mimic', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    aprendidos: [{ kind: 'therioform', catalog: 'dynamotheria' }],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
  },
  {
    id: 'magic-gun-girl',
    nome: 'Garota da Arma Mágica',
    livro: L,
    atributos: atr(6, 8, 8, 10),
    classes: [
      {
        classe: 'elementalist',
        skills: [
          ['cataclysm', 1],
          ['elemental-magic', 2],
        ],
      },
      {
        classe: 'pilot',
        skills: [
          ['technological-compression', 1],
          ['personal-vehicle', 1],
        ],
      },
    ],
    feiticos: ['glacies', 'ignis'],
    arcanos: [],
    veiculo: { estrutura: 'exoskeleton', modulos: ['aerial', 'magistatic', 'advanced-aim'] },
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    anotacoes: 'Cajado descrito como um cetro com mira.',
  },
  {
    id: 'soul-river-psionic',
    nome: 'Psiônico do Rio das Almas',
    livro: L,
    atributos: atr(6, 6, 8, 10),
    classes: [
      {
        classe: 'esper',
        skills: [
          ['psychic-gifts', 1],
          ['cognitive-focus', 1],
          ['psychokinesis', 1],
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
    aprendidos: [{ kind: 'gift', catalog: 'life-transfer' }],
    itens: [{ id: 'travel-garb', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Lâminas Gêmeas de Id',
      'sword',
      false,
      DV,
      ['elemental', 'quick'],
      'dark',
    ),
  },
  {
    id: 'wandering-inventor',
    nome: 'Inventor Andarilho',
    livro: L,
    atributos: atr(8, 10, 8, 6),
    classes: [
      {
        classe: 'tinkerer',
        skills: [
          ['potion-rain', 1],
          ['gadgets', 1],
          ['visionary', 1],
        ],
      },
      { classe: 'pilot', skills: [['personal-vehicle', 2]] },
    ],
    feiticos: [],
    arcanos: [],
    gadgets: { infusions: 1 },
    veiculo: { estrutura: 'exoskeleton', modulos: ['shield', 'advanced-aim', 'rifle', 'rifle'] },
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
  },
  {
    id: 'net-mage',
    nome: 'Mago da Rede',
    livro: L,
    atributos: atr(6, 10, 8, 8),
    classes: [
      { classe: 'elementalist', skills: [['elemental-magic', 1]] },
      { classe: 'loremaster', skills: [['flash-of-insight', 1]] },
      {
        classe: 'esper',
        skills: [
          ['psychic-gifts', 1],
          ['cognitive-focus', 1],
          ['navigator', 1],
        ],
      },
    ],
    feiticos: ['iceberg'],
    arcanos: [],
    aprendidos: [{ kind: 'gift', catalog: 'photokinesis' }],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Manopla sabotadora',
      'arcane',
      true,
      DA,
      ['accurate', 'elemental', 'defense-boost'],
      'bolt',
    ),
  },
  {
    id: 'nomad-doctor',
    nome: 'Médico Nômade',
    livro: L,
    atributos: atr(6, 10, 6, 10),
    classes: [
      { classe: 'wayfarer', skills: [['faithful-companion', 3]] },
      { classe: 'esper', skills: [['psychic-gifts', 1]] },
      { classe: 'tinkerer', skills: [['potion-rain', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    aprendidos: [{ kind: 'gift', catalog: 'comforting-presence' }],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    anotacoes:
      'Companheiro Fiel: um construto imenso com muitos PV, que protege o Andarilho e pode deter ataques. Tomo descrito como um antigo livro de medicina.',
  },
  {
    id: 'psychic-avenger',
    nome: 'Vingador Psíquico',
    livro: L,
    atributos: atr(6, 8, 10, 8),
    classes: [
      { classe: 'esper', skills: [['psychic-gifts', 2]] },
      { classe: 'guardian', skills: [['protect', 1]] },
      {
        classe: 'darkblade',
        skills: [
          ['heart-of-darkness', 1],
          ['shadow-strike', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    aprendidos: [
      { kind: 'gift', catalog: 'clairvoyance' },
      { kind: 'gift', catalog: 'psychic-retaliation' },
    ],
    itens: [
      { id: 'waraxe', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  // Célula Rebelde: Os Bravos Revolucionários (p. 148), com a mnemosfera inicial.
  {
    id: 'magsec-deserter',
    nome: 'Desertor da MagSec',
    livro: L,
    atributos: atr(8, 8, 8, 8),
    classes: [
      { classe: 'fury', skills: [['withstand', 1]] },
      { classe: 'guardian', skills: [['protect', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['breach', 1],
          ['counterattack', 1],
        ],
      },
    ],
    feiticos: ['ignis'],
    arcanos: [],
    mnemosferas: [
      { nome: 'Mnemosfera Escaldante', classe: 'elementalist', skills: [['elemental-magic', 1]] },
    ],
    itens: [{ id: 'bronze-plate', espaco: 'armor' }],
    armaPersonalizada: arma('Claymore da MagSec', 'sword', false, DV, [
      'defense-boost',
      'accurate',
      'powerful',
    ]),
    anotacoes:
      'Placa de bronze descrita como um protetor de braço de bronze. O feitiço Ignis vem da Mnemosfera Escaldante.',
  },
  {
    id: 'fierce-fighter',
    nome: 'Lutador Feroz',
    livro: L,
    atributos: atr(10, 6, 8, 8),
    classes: [
      { classe: 'fury', skills: [['frenzy', 1]] },
      { classe: 'rogue', skills: [['cheap-shot', 2]] },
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
    aprendidos: [{ kind: 'gift', catalog: 'atmokinesis' }],
    mnemosferas: [{ nome: 'Mnemosfera Cinética', classe: 'esper', skills: [['psychic-gifts', 1]] }],
    itens: [{ id: 'travel-garb', espaco: 'armor' }],
    armaPersonalizada: {
      nome: 'Bandagens flexíveis de mão',
      spec: {
        categoria: 'brawling',
        distancia: false,
        precisao: DV,
        personalizacoes: ['shifting', 'quick'],
      },
      formas: [
        {
          categoria: 'brawling',
          distancia: false,
          precisao: DV,
          personalizacoes: ['shifting', 'accurate', 'powerful'],
        },
      ],
    },
    anotacoes: 'O dom Atmocinese vem da Mnemosfera Cinética.',
  },
  {
    id: 'brave-mystic',
    nome: 'Mística Corajosa',
    livro: L,
    atributos: atr(6, 10, 6, 10),
    classes: [
      { classe: 'esper', skills: [['psychokinesis', 1]] },
      { classe: 'orator', skills: [['my-trust-in-you', 1]] },
      {
        classe: 'spiritist',
        skills: [
          ['ritual-spiritism', 1],
          ['spiritual-magic', 2],
        ],
      },
    ],
    feiticos: ['heal', 'reinforce', 'iceberg'],
    arcanos: [],
    mnemosferas: [
      { nome: 'Mnemosfera Polar', classe: 'elementalist', skills: [['elemental-magic', 1]] },
    ],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Cetro retrátil',
      'arcane',
      false,
      DA,
      ['magic-defense-boost', 'accurate', 'elemental'],
      'light',
    ),
    anotacoes: 'O feitiço Iceberg vem da Mnemosfera Polar.',
  },
  // Os Pilotos: Sistemas de Controle, Ativar! (p. 149).
  {
    id: 'pilot-nemo',
    nome: 'M001: Nemo',
    livro: L,
    atributos: atr(8, 10, 8, 6),
    classes: [
      { classe: 'sharpshooter', skills: [['hawkeye', 1]] },
      { classe: 'weaponmaster', skills: [['bone-crusher', 1]] },
      {
        classe: 'pilot',
        skills: [
          ['flexible-configuration', 1],
          ['personal-vehicle', 2],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    veiculo: {
      estrutura: 'mecha',
      modulos: ['aerial', 'standard-cover', 'shield', 'sword', 'flamethrower'],
    },
    itens: [
      { id: 'pistol', espaco: 'mainHand' },
      { id: 'steel-dagger', espaco: 'offHand' },
      { id: 'silk-shirt', espaco: 'armor' },
    ],
  },
  {
    id: 'pilot-gozen',
    nome: 'M002: Gozen',
    livro: L,
    atributos: atr(6, 8, 10, 8),
    classes: [
      { classe: 'guardian', skills: [['protect', 1]] },
      {
        classe: 'weaponmaster',
        skills: [
          ['bladestorm', 1],
          ['counterattack', 1],
        ],
      },
      {
        classe: 'pilot',
        skills: [
          ['personal-vehicle', 1],
          ['steady-hand', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    veiculo: { estrutura: 'mecha', modulos: ['aerial', 'heavy-cover', 'scythe'] },
    itens: [
      { id: 'waraxe', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  {
    id: 'pilot-khorkoi',
    nome: 'M003: Khorkoi',
    livro: L,
    atributos: atr(10, 8, 8, 6),
    classes: [
      { classe: 'elementalist', skills: [['elemental-magic', 1]] },
      {
        classe: 'rogue',
        skills: [
          ['dodge', 2],
          ['cheap-shot', 1],
        ],
      },
      { classe: 'pilot', skills: [['personal-vehicle', 1]] },
    ],
    feiticos: ['elemental-weapon'],
    arcanos: [],
    veiculo: { estrutura: 'mecha', modulos: ['aerial', 'flexible-cover', 'machine-gun'] },
    itens: [{ id: 'combat-tunic', espaco: 'armor' }],
    armaPersonalizada: arma('Malharco', 'flail', false, DA, ['elemental', 'quick'], 'bolt'),
  },
  {
    id: 'pilot-walpurgis',
    nome: 'M005: Walpurgis',
    livro: L,
    atributos: atr(8, 8, 6, 10),
    classes: [
      { classe: 'entropist', skills: [['entropic-magic', 2]] },
      { classe: 'spiritist', skills: [['spiritual-magic', 1]] },
      { classe: 'pilot', skills: [['personal-vehicle', 2]] },
    ],
    feiticos: ['acceleration', 'umbra', 'heal'],
    arcanos: [],
    veiculo: {
      estrutura: 'mecha',
      modulos: ['aerial', 'bow', 'runic-cover', 'counterstrike', 'advanced-aim'],
    },
    itens: [{ id: 'travel-garb', espaco: 'armor' }],
    armaPersonalizada: {
      nome: 'Ectorrifle',
      spec: {
        categoria: 'firearm',
        distancia: true,
        precisao: DA,
        personalizacoes: ['accurate', 'powerful', 'shifting'],
      },
      formas: [
        {
          categoria: 'arcane',
          distancia: true,
          precisao: DA,
          personalizacoes: ['accurate', 'elemental', 'shifting'],
          elemento: 'light',
        },
      ],
    },
  },
]
