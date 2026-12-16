import type { HeroicSkill } from './classes'

/**
 * As Heroic Skills do livro básico (p. 232–241). Quem domina uma classe (nível 10 nela) escolhe uma.
 * Resumos nossos, em português; nomes do livro em inglês. O efeito nos números chega no passo 5.
 */
export const HEROICAS: HeroicSkill[] = [
  // Para qualquer personagem.
  {
    id: 'ambidextrous',
    nome: 'Ambidextrous',
    classes: [],
    resumo:
      'Luta com duas armas de categorias diferentes (até corpo a corpo com à distância). Com duas armas sem categoria em comum, +2 na Defense e o segundo ataque do turno causa 5 de dano a mais.',
  },
  {
    id: 'extra-hp',
    nome: 'Extra HP',
    classes: [],
    resumo: '+10 HP máximos (+20 a partir do nível 40).',
  },
  {
    id: 'extra-ip',
    nome: 'Extra IP',
    classes: [],
    resumo: '+4 IP máximos.',
  },
  {
    id: 'extra-mp',
    nome: 'Extra MP',
    classes: [],
    resumo: '+10 MP máximos (+20 a partir do nível 40).',
  },
  {
    id: 'extra-spells',
    nome: 'Extra Spells',
    classes: [],
    resumo:
      'Aprende dois feitiços de uma mesma lista: Elementalist, Entropist ou Spiritist, lançados pelas regras dessa classe.',
  },
  // Com classe dominada.
  {
    id: 'adversity',
    nome: 'Adversity',
    classes: ['darkblade'],
    resumo: 'Com algum status, +1 em todos os Checks e +2 de dano por status que estiver sofrendo.',
  },
  {
    id: 'arcane-echoes',
    nome: 'Arcane Echoes',
    classes: ['arcanist'],
    resumo:
      'Quando os domínios de um Arcano vinculado cabem num Check que mexe num Clock, o sucesso mexe uma seção a mais.',
  },
  {
    id: 'chimeric-mastery',
    nome: 'Chimeric Mastery',
    classes: ['chimerist'],
    vezes: 2,
    resumo:
      'Spell Mimic passa a valer para duas espécies entre construto, demônio, elemental e morto-vivo, e o limite de feitiços de Chimerist sobe 2. Pode pegar duas vezes.',
  },
  {
    id: 'comet',
    nome: 'Comet',
    classes: ['entropist'],
    resumo:
      'Aprende Comet (50 MP): 60 de dano sem tipo a uma criatura, ou 40 a todos os inimigos que vê (+5 no nível 20, +10 no 40).',
  },
  {
    id: 'deep-pockets',
    nome: 'Deep Pockets',
    classes: ['tinkerer'],
    resumo: 'Os custos em IP caem 1 (mínimo 1).',
  },
  {
    id: 'disarming-rhetoric',
    nome: 'Disarming Rhetoric',
    classes: ['orator'],
    resumo:
      'Com uma ação e 20 + metade do nível do alvo em MP, convence um Soldier Shaken ou em Crisis que entende você a sair do conflito em paz.',
  },
  {
    id: 'heartbreaker',
    nome: 'Heartbreaker',
    classes: ['darkblade'],
    resumo:
      'Uma vez por turno, ao acertar só uma criatura com quem tem Bond, gasta metade do HP atual para causar 10 × a força do Bond de dano a mais.',
  },
  {
    id: 'heroic-companion',
    nome: 'Heroic Companion',
    classes: ['wayfarer'],
    skill: 'faithful-companion',
    resumo:
      'O companheiro ganha +10 HP máximos, +5 de dano, um atributo um tamanho maior e uma Skill a mais (mais uma no nível 40).',
  },
  {
    id: 'hope',
    nome: 'Hope',
    classes: ['spiritist'],
    resumo:
      'Aprende Hope (40 MP): um PJ que se rendeu e ainda está na cena volta com metade do HP máximo, uma vez por cena. A rendição continua valendo.',
  },
  {
    id: 'mathemagic',
    nome: 'Mathemagic',
    classes: ['loremaster'],
    resumo:
      'Um feitiço de alvo único, pagando o dobro de MP, atinge todas as criaturas da cena com um atributo base do tamanho que você escolher.',
  },
  {
    id: 'monkey-grip',
    nome: 'Monkey Grip',
    classes: ['fury'],
    resumo:
      'Armas de duas mãos Sword, Spear, Flail e Heavy cabem numa mão só, e o primeiro ataque do turno com arma de duas mãos causa 5 de dano a mais e ignora Resistances.',
  },
  {
    id: 'perfect-aim',
    nome: 'Perfect Aim',
    classes: ['sharpshooter'],
    skill: 'warning-shot',
    resumo: 'Warning Shot passa a dar duas opções em vez de uma.',
  },
  {
    id: 'pillage',
    nome: 'Pillage',
    classes: ['rogue'],
    skill: 'soul-steal',
    resumo: 'Soul Steal mira quantas criaturas quiser, com um Check só.',
  },
  {
    id: 'powerful-shot',
    nome: 'Powerful Shot',
    classes: ['sharpshooter'],
    resumo: 'Ataques à distância causam 5 de dano a mais (10 a partir do nível 40).',
  },
  {
    id: 'powerful-spell',
    nome: 'Powerful Spell',
    classes: ['chimerist', 'elementalist', 'entropist', 'spiritist'],
    resumo: 'Feitiços causam 5 de dano a mais (10 a partir do nível 40).',
  },
  {
    id: 'powerful-strike',
    nome: 'Powerful Strike',
    classes: ['fury', 'weaponmaster'],
    resumo: 'Ataques corpo a corpo causam 5 de dano a mais (10 a partir do nível 40).',
  },
  {
    id: 'predictable',
    nome: 'Predictable!',
    classes: ['loremaster'],
    resumo:
      'Com uma ação e 20 MP, numa criatura de quem conhece dois Traits: até o seu próximo turno, ela paga 20 MP para fazer o tipo de ação que você escolher (Attack, Spell, Guard, Objective ou Skill).',
  },
  {
    id: 'rampart',
    nome: 'Rampart',
    classes: ['guardian'],
    resumo:
      'Na primeira rodada de cada conflito, fica Resistant a todo dano e não recebe status novos.',
  },
  {
    id: 'repetition',
    nome: 'Repetition',
    classes: ['orator'],
    resumo: 'Uma vez por turno, depois de Condemn ou Encourage, usa de novo (pagando o MP).',
  },
  {
    id: 'revelation',
    nome: 'Revelation',
    classes: ['arcanist'],
    resumo:
      'Vincula um Arcano novo, criado com o grupo e só seu. Uma vez por cena, fundido, gasta uma ação e 2 Fabula Points para usar o efeito de dispensar sem dispensar.',
  },
  {
    id: 'status-immunity',
    nome: 'Status Immunity',
    classes: ['wayfarer'],
    resumo: 'Fica Immune a um status à sua escolha.',
  },
  {
    id: 'tempest-strike',
    nome: 'Tempest Strike',
    classes: ['weaponmaster'],
    resumo:
      'Num ataque corpo a corpo com multi, soma o valor do multi no Accuracy Check e causa 5 de dano a mais (mais 5 se acertar uma criatura só).',
  },
  {
    id: 'unbreakable',
    nome: 'Unbreakable',
    classes: ['guardian'],
    resumo: 'Uma vez por cena, quando ia cair a 0 HP, fica com 1.',
  },
  {
    id: 'upgrade',
    nome: 'Upgrade',
    classes: ['tinkerer'],
    resumo:
      'Num descanso, põe ou troca uma Quality (de até 1000 zenit) em armas, armaduras e escudos do grupo, pagando a soma menos o SL de Visionary × 100.',
  },
  {
    id: 'vanish',
    nome: 'Vanish',
    classes: ['rogue'],
    resumo:
      'Ao acertar um ataque, gasta 1 Fabula Point: os atingidos não veem você até o seu próximo turno.',
  },
  {
    id: 'volcano',
    nome: 'Volcano',
    classes: ['elementalist'],
    resumo:
      'Aprende Volcano (40 MP): 50 de dano fire a uma criatura, ou 30 a todos os inimigos que vê (+5 no nível 20, +10 no 40), ignorando Resistances e Immunities. Dá para trocar o tipo por air, ice, bolt ou earth.',
  },
]

const POR_ID = new Map(HEROICAS.map((h) => [h.id, h]))

/** A Heroic Skill do catálogo pelo id gravado no `data`. */
export const heroicaDoCatalogo = (id: string | null) => (id ? POR_ID.get(id) : undefined)
