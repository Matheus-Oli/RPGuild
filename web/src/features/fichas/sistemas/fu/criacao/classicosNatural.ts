import type { EspecDaForma } from '../atlas/armasPersonalizadas'
import type { Atributo, Dado } from '../dados'
import type { ClassicoFu } from './classicos'

/**
 * Os "Novos Personagens Clássicos" do Atlas Natural Fantasy (p. 134–137), nível 5: dez soltos, os
 * Amigos de Infância e a Brigada da Cozinha. Nomes como na edição brasileira. Nos livros a lista de
 * atributos vem na ordem Destreza, Astúcia, Vigor, Vontade; `atr` recebe dex, mig, ins, wlp.
 *
 * Onde o livro dá o NP de uma Skill, ele entra como o SL. "Descrito como…" (estilingue, picareta,
 * ábaco) vai nas Anotações. Os ingredientes iniciais do Gourmet e as magissementes (quando o livro
 * não diz) ficam para o passo "Natural Fantasy" do assistente.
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

const L = 'natural-fantasy' as const

export const CLASSICOS_DO_NATURAL: ClassicoFu[] = [
  {
    id: 'elemental-acrobat',
    nome: 'Acrobata Elemental',
    livro: L,
    atributos: atr(10, 8, 6, 8),
    classes: [
      { classe: 'sharpshooter', skills: [['barrage', 1]] },
      { classe: 'fury', skills: [['frenzy', 1]] },
      {
        classe: 'invoker',
        skills: [
          ['cascade', 1],
          ['invocation', 2],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'combat-tunic', espaco: 'armor' }],
    armaPersonalizada: arma('Chakram gigante', 'thrown', true, dex('mig'), [
      'accurate',
      'powerful',
      'defense-boost',
    ]),
  },
  {
    id: 'shy-apothecary',
    nome: 'Boticário Tímido',
    livro: L,
    atributos: atr(8, 8, 10, 6),
    classes: [
      {
        classe: 'tinkerer',
        skills: [
          ['potion-rain', 2],
          ['visionary', 2],
        ],
      },
      { classe: 'merchant', skills: [['expiration-date', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    anotacoes: 'Vestes de sábio e Tomo. Engenhocas: escolha no card Projetos.',
  },
  {
    id: 'twilight-witch',
    nome: 'Bruxa do Crepúsculo',
    livro: L,
    atributos: atr(6, 6, 10, 10),
    classes: [
      { classe: 'entropist', skills: [['entropic-magic', 2]] },
      {
        classe: 'floralist',
        skills: [
          ['chloromancy', 1],
          ['verdant-influence', 1],
          ['martial-gardening', 1],
        ],
      },
    ],
    feiticos: ['dispel', 'reflect'],
    arcanos: [],
    jardim: ['starry-peony'],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'lotus-duelist',
    nome: 'Duelista de Lótus',
    livro: L,
    atributos: atr(10, 6, 8, 8),
    classes: [
      {
        classe: 'elementalist',
        skills: [
          ['elemental-magic', 1],
          ['spellblade', 1],
        ],
      },
      {
        classe: 'floralist',
        skills: [
          ['martial-gardening', 1],
          ['chloromancy', 1],
        ],
      },
      { classe: 'weaponmaster', skills: [['counterattack', 1]] },
    ],
    feiticos: ['ventus'],
    arcanos: [],
    jardim: ['oceanic-lotus'],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
    armaPersonalizada: arma(
      "Lâmina Lírio-d'água",
      'sword',
      false,
      dex('ins'),
      ['accurate', 'elemental', 'magic-defense-boost'],
      'ice',
    ),
  },
  {
    id: 'sacred-tree-guardian',
    nome: 'Guardião da Árvore Sacra',
    livro: L,
    atributos: atr(6, 10, 6, 10),
    classes: [
      {
        classe: 'arcanist',
        skills: [
          ['bind-and-summon', 1],
          ['emergency-arcanum', 2],
        ],
      },
      {
        classe: 'invoker',
        skills: [
          ['invocation', 1],
          ['connected-invocations', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: ['oak'],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
  },
  {
    id: 'cheeky-rascal',
    nome: 'Malandro Peralta',
    livro: L,
    atributos: atr(10, 8, 8, 6),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['barrage', 1],
          ['warning-shot', 1],
        ],
      },
      {
        classe: 'gourmet',
        skills: [
          ['cooking', 1],
          ['fork-and-knife', 1],
        ],
      },
      { classe: 'rogue', skills: [['high-speed', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'shortbow', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
    ],
    anotacoes:
      'O arco curto é descrito como um estilingue; as iguarias viram pedras de estilingue com efeitos estranhos.',
  },
  {
    id: 'flute-monk',
    nome: 'Monge Flautista',
    livro: L,
    atributos: atr(6, 8, 8, 10),
    classes: [
      {
        classe: 'spiritist',
        skills: [
          ['ritual-spiritism', 1],
          ['spiritual-magic', 1],
        ],
      },
      {
        classe: 'invoker',
        skills: [
          ['invocation', 1],
          ['expand-wellspring', 2],
        ],
      },
    ],
    feiticos: ['cleanse'],
    arcanos: [],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    anotacoes: 'O cajado é descrito como uma flauta mágica.',
  },
  {
    id: 'little-merchant',
    nome: 'Pequeno Mercador',
    livro: L,
    atributos: atr(6, 8, 10, 6),
    classes: [
      { classe: 'wayfarer', skills: [['faithful-companion', 3]] },
      {
        classe: 'merchant',
        skills: [
          ['winds-of-commerce', 1],
          ['true-treasure', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'tome', espaco: 'mainHand' },
      { id: 'silk-shirt', espaco: 'armor' },
    ],
    anotacoes:
      'O Tomo é descrito como um ábaco. Companheiro Fiel (NP 3): uma criatura fofa e imensa que pode usar os Pontos de Comércio do personagem para negar todo o dano sofrido por outra criatura ou para causar dano elemental.',
  },
  {
    id: 'frontier-researcher',
    nome: 'Pesquisador da Fronteira',
    livro: L,
    atributos: atr(8, 6, 10, 8),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['crossfire', 1],
          ['warning-shot', 1],
        ],
      },
      { classe: 'loremaster', skills: [['quick-assessment', 1]] },
      {
        classe: 'merchant',
        skills: [
          ['ive-heard-of-it', 1],
          ['winds-of-commerce', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'travel-garb', espaco: 'armor' }],
    armaPersonalizada: arma('Pistolas duplas de bolso', 'firearm', true, dex('ins'), [
      'accurate',
      'quick',
    ]),
  },
  {
    id: 'smiling-veteran',
    nome: 'Veterano Sorridente',
    livro: L,
    atributos: atr(6, 10, 8, 8),
    classes: [
      {
        classe: 'gourmet',
        skills: [
          ['traveling-cook', 1],
          ['cooking', 1],
          ['fork-and-knife', 1],
        ],
      },
      { classe: 'guardian', skills: [['protect', 1]] },
      { classe: 'weaponmaster', skills: [['bladestorm', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'waraxe', espaco: 'mainHand' },
      { id: 'runic-plate', espaco: 'armor' },
    ],
  },
  // ---- Amigos de Infância: Uma Jornada e Tanto pela Frente
  {
    id: 'mysterious-elf',
    nome: 'Elfa Misteriosa (Amigos de Infância)',
    livro: L,
    atributos: atr(10, 6, 10, 6),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['barrage', 1],
          ['warning-shot', 1],
        ],
      },
      { classe: 'loremaster', skills: [['flash-of-insight', 2]] },
      { classe: 'chimerist', skills: [['feral-speech', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'shortbow', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  {
    id: 'grumpy-miner',
    nome: 'Mineradora Rabugenta (Amigos de Infância)',
    livro: L,
    atributos: atr(6, 10, 8, 8),
    classes: [
      {
        classe: 'wayfarer',
        skills: [
          ['treasure-hunter', 1],
          ['tavern-talk', 1],
          ['well-traveled', 1],
        ],
      },
      { classe: 'fury', skills: [['provoke', 1]] },
      { classe: 'merchant', skills: [['winds-of-commerce', 1]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'waraxe', espaco: 'mainHand' },
      { id: 'bronze-plate', espaco: 'armor' },
    ],
    anotacoes:
      'O machado de guerra é descrito como uma picareta. O livro lista 2 níveis de Andarilho com três poderes (Caçador de Tesouros, Papo de Taverna, Viajante): foram postos 3 níveis para fechar o nível 5.',
  },
  {
    id: 'cheerful-squire',
    nome: 'Escudeiro Animado (Amigos de Infância)',
    livro: L,
    atributos: atr(10, 8, 6, 8),
    classes: [
      {
        classe: 'weaponmaster',
        skills: [
          ['breach', 1],
          ['melee-weapon-mastery', 1],
          ['bone-crusher', 1],
        ],
      },
      { classe: 'orator', skills: [['encourage', 2]] },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'bronze-sword', espaco: 'mainHand' },
      { id: 'travel-garb', espaco: 'armor' },
      { id: 'runic-shield', espaco: 'offHand' },
    ],
  },
  {
    id: 'young-herbalist',
    nome: 'Jovem Herbalista (Amigos de Infância)',
    livro: L,
    atributos: atr(6, 8, 8, 10),
    classes: [
      {
        classe: 'elementalist',
        skills: [
          ['magic-artillery', 1],
          ['elemental-magic', 1],
        ],
      },
      {
        classe: 'floralist',
        skills: [
          ['chloromancy', 2],
          ['graft', 1],
        ],
      },
    ],
    feiticos: ['terra'],
    arcanos: [],
    jardim: ['leaping-dandelion', 'medicinal-lily'],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
  },
  // ---- A Brigada da Cozinha: Inventei uma Receita Nova!
  {
    id: 'frying-artist',
    nome: 'Artista da Fritura (Brigada da Cozinha)',
    livro: L,
    atributos: atr(8, 10, 8, 6),
    classes: [
      { classe: 'fury', skills: [['withstand', 1]] },
      {
        classe: 'gourmet',
        skills: [
          ['cooking', 1],
          ['salt-and-pepper', 1],
        ],
      },
      {
        classe: 'guardian',
        skills: [
          ['bodyguard', 1],
          ['protect', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [{ id: 'bronze-plate', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Escudo wok',
      'brawling',
      false,
      dex('mig'),
      ['elemental', 'defense-boost', 'magic-defense-boost'],
      'fire',
    ),
  },
  {
    id: 'infusion-master',
    nome: 'Mestre das Infusões (Brigada da Cozinha)',
    livro: L,
    atributos: atr(8, 8, 8, 8),
    classes: [
      {
        classe: 'sharpshooter',
        skills: [
          ['barrage', 1],
          ['ranged-weapon-mastery', 1],
        ],
      },
      {
        classe: 'gourmet',
        skills: [
          ['cooking', 1],
          ['fork-and-knife', 1],
        ],
      },
      { classe: 'tinkerer', skills: [['gadgets', 2]] },
    ],
    feiticos: [],
    arcanos: [],
    gadgets: { infusions: 1 },
    itens: [{ id: 'silk-shirt', espaco: 'armor' }],
    armaPersonalizada: arma('Chaleira', 'firearm', true, dex('ins'), [
      'accurate',
      'powerful',
      'magic-defense-boost',
    ]),
  },
  {
    id: 'canner',
    nome: 'Conserveiro (Brigada da Cozinha)',
    livro: L,
    atributos: atr(6, 8, 10, 8),
    classes: [
      { classe: 'entropist', skills: [['entropic-magic', 1]] },
      {
        classe: 'gourmet',
        skills: [
          ['traveling-cook', 1],
          ['cooking', 1],
        ],
      },
      {
        classe: 'merchant',
        skills: [
          ['personal-stock', 1],
          ['winds-of-commerce', 1],
        ],
      },
    ],
    feiticos: ['stop'],
    arcanos: [],
    itens: [{ id: 'sage-robe', espaco: 'armor' }],
    armaPersonalizada: arma(
      'Ultracongelador',
      'dagger',
      false,
      dex('ins'),
      ['accurate', 'elemental', 'defense-boost'],
      'ice',
    ),
  },
  {
    id: 'street-cook',
    nome: 'Cozinheiro de Rua (Brigada da Cozinha)',
    livro: L,
    atributos: atr(8, 6, 8, 10),
    classes: [
      { classe: 'wayfarer', skills: [['tavern-talk', 1]] },
      {
        classe: 'gourmet',
        skills: [
          ['cooking', 1],
          ['made-with-love', 1],
        ],
      },
      {
        classe: 'orator',
        skills: [
          ['my-trust-in-you', 1],
          ['unexpected-ally', 1],
        ],
      },
    ],
    feiticos: [],
    arcanos: [],
    itens: [
      { id: 'staff', espaco: 'mainHand' },
      { id: 'sage-robe', espaco: 'armor' },
    ],
    anotacoes: 'O cajado é descrito como um leque.',
  },
]
