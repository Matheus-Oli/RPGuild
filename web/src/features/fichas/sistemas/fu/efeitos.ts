/**
 * Como o motor trata cada Skill de classe e cada Heroic Skill do livro básico (passo 5).
 *
 * - `automatica`: o motor soma o número sozinho (`motor.ts`). `quando` diz de que estado da ficha
 *   ela depende; `passo` marca as que só têm onde aparecer quando o equipamento (6) ou os feitiços
 *   (8) chegarem: o motor já calcula, a ficha mostra quando houver ataque ou feitiço.
 * - `lembrete`: o motor não calcula; a Skill fica como texto (o resumo no "i") e, se tiver `quando`,
 *   aparece como lembrete na hora certa (ex.: em Crisis).
 *
 * A lista completa, com a classificação de todas as Skills, está na especificação ("Motor das
 * classes e subir de nível").
 */

export type Quando =
  | 'sempre'
  | 'crisis'
  | 'status'
  | 'sem-escudo-nem-armadura-marcial'
  /** Ao fazer Guard (passo 9). */
  | 'guard'

export interface EfeitoDaSkill {
  tipo: 'automatica' | 'lembrete'
  /** O que o motor faz (automática) ou o que lembrar (lembrete com `quando`). */
  nota?: string
  quando?: Quando
  /** O passo que liga o número na tela (o motor já calcula). */
  passo?: 6 | 8
}

const auto = (nota: string, quando: Quando = 'sempre', passo?: 6 | 8): EfeitoDaSkill => ({
  tipo: 'automatica',
  nota,
  quando,
  ...(passo ? { passo } : {}),
})
const lembrete = (nota?: string, quando?: Quando): EfeitoDaSkill => ({
  tipo: 'lembrete',
  ...(nota ? { nota } : {}),
  ...(quando ? { quando } : {}),
})

/** As 75 Skills das 15 classes do livro básico, pelo id gravado no `data`. */
export const EFEITO_DA_SKILL: Record<string, EfeitoDaSkill> = {
  // Arcanist
  'arcane-circle': lembrete(),
  'arcane-regeneration': lembrete(),
  'bind-and-summon': lembrete(),
  'emergency-arcanum': lembrete('Invocar um Arcano custa NP × 5 PM a menos.', 'crisis'),
  'ritual-arcanism': lembrete(),
  // Chimerist
  consume: lembrete(),
  'spell-mimic': lembrete(),
  'feral-speech': lembrete(),
  pathogenesis: lembrete(),
  'ritual-chimerism': lembrete(),
  // Darkblade
  agony: lembrete(),
  'heart-of-darkness': lembrete(
    'Uma vez por cena, ao entrar em crise: Laço de ódio com uma criatura que você vê.',
    'crisis',
  ),
  'shadow-strike': lembrete(),
  'painful-lessons': auto(
    'Quando outra criatura faz você perder PV: botão no card Estudar, com +NP no Estudo dela.',
  ),
  'dark-blood': lembrete('Resistente a dano de trevas e veneno.', 'crisis'),
  // Elementalist
  cataclysm: auto(
    'Ao lançar um feitiço instantâneo com dano e arma arcana: escolha os PM a mais (+5 de dano a cada 10).',
    'sempre',
    8,
  ),
  'elemental-magic': lembrete(),
  'magic-artillery': auto(
    '+NP × 2 no teste de Magia dos feitiços ofensivos com arma arcana.',
    'sempre',
    8,
  ),
  'ritual-elementalism': lembrete(),
  spellblade: auto(
    'Ao lançar um feitiço ofensivo de um alvo: escolha a arma; o teste de Magia usa a fórmula dela.',
    'sempre',
    8,
  ),
  // Entropist
  'absorb-mp': lembrete(),
  'entropic-magic': lembrete(),
  'lucky-seven': lembrete(),
  'ritual-entropism': lembrete(),
  'stolen-time': lembrete(),
  // Fury
  adrenaline: auto('Em crise, +NP × 2 de dano (ataques e feitiços).', 'crisis', 6),
  'indomitable-spirit': lembrete(),
  frenzy: lembrete(),
  provoke: lembrete(),
  withstand: lembrete(
    'Guarda sem cobrir ninguém: recupera NP × a força do maior Laço em PV; VIG ou VON sobe um tamanho até o fim do próximo turno.',
    'guard',
  ),
  // Guardian
  'dual-shieldbearer': lembrete(),
  fortress: auto('+NP × 3 no PV máximo.'),
  bodyguard: lembrete(
    'Guarda cobrindo um aliado: ele fica Resistente a todo dano até o começo do seu próximo turno.',
    'guard',
  ),
  'defensive-mastery': lembrete(),
  protect: lembrete(),
  // Loremaster
  'flash-of-insight': lembrete(),
  focused: auto(
    '+NP × 3 no PM máximo e +NP nos testes abertos de AST + AST (sem DL nem oposição, e no Estudo).',
  ),
  'knowledge-is-power': lembrete(),
  'quick-assessment': lembrete(),
  'trained-memory': lembrete(),
  // Orator
  'unexpected-ally': lembrete(),
  condemn: lembrete(),
  'my-trust-in-you': lembrete(),
  encourage: lembrete(),
  persuasive: lembrete(),
  // Rogue
  'high-speed': auto(
    'Botão no card Ações de conflito: paga 10 PM e rola o ataque livre, o Impedimento ou o Objetivo com +NP.',
  ),
  dodge: auto(
    '+NP na Defesa sem escudo nem armadura marcial equipados.',
    'sem-escudo-nem-armadura-marcial',
  ),
  'cheap-shot': lembrete(),
  'soul-steal': lembrete(),
  'see-you-later': lembrete(),
  // Sharpshooter
  barrage: lembrete(),
  crossfire: lembrete(),
  hawkeye: lembrete(
    'Guarda sem cobrir ninguém: +NP × 3 de dano no próximo ataque à distância da cena, ou um ataque livre agora (RA 0 no dano).',
    'guard',
  ),
  'ranged-weapon-mastery': auto('+NP nos testes de Precisão à distância.', 'sempre', 6),
  'warning-shot': lembrete(),
  // Spiritist
  'healing-power': lembrete(),
  'ritual-spiritism': lembrete(),
  'spiritual-magic': lembrete(),
  'support-magic': lembrete(),
  vismagus: lembrete(),
  // Tinkerer
  'potion-rain': lembrete(),
  gadgets: lembrete(),
  'secret-formula': lembrete(),
  'emergency-item': lembrete(
    'Uma vez por conflito, uma ação a mais no turno, só para a ação Inventário.',
    'crisis',
  ),
  visionary: lembrete(),
  // Wayfarer
  'faithful-companion': lembrete(),
  resourceful: lembrete(),
  'tavern-talk': lembrete(),
  'treasure-hunter': lembrete(),
  'well-traveled': lembrete(),
  // Weaponmaster
  bladestorm: lembrete(),
  counterattack: lembrete(),
  'bone-crusher': lembrete(),
  'melee-weapon-mastery': auto('+NP nos testes de Precisão corpo a corpo.', 'sempre', 6),
  breach: lembrete(),
}

/** As 31 Heroic Skills do livro básico, pelo id gravado no `data`. */
export const EFEITO_DA_HEROICA: Record<string, EfeitoDaSkill> = {
  ambidextrous: auto(
    '+2 na Defesa e +5 de dano no segundo ataque do turno com duas armas de categorias diferentes.',
    'sempre',
    6,
  ),
  'extra-hp': auto('+10 no PV máximo (+20 a partir do nível 40).'),
  'extra-ip': auto('+4 no PI máximo.'),
  'extra-mp': auto('+10 no PM máximo (+20 a partir do nível 40).'),
  'extra-spells': lembrete(),
  adversity: auto(
    'Com alguma condição: +1 em todos os testes e +2 de dano por condição.',
    'status',
  ),
  'arcane-echoes': lembrete(),
  'chimeric-mastery': lembrete(),
  comet: lembrete(),
  'deep-pockets': lembrete(),
  'disarming-rhetoric': lembrete(),
  heartbreaker: lembrete(),
  'heroic-companion': lembrete(),
  hope: lembrete(),
  mathemagic: lembrete(),
  'monkey-grip': lembrete(),
  'perfect-aim': lembrete(),
  pillage: lembrete(),
  'powerful-shot': auto(
    '+5 de dano nos ataques à distância (+10 a partir do nível 40).',
    'sempre',
    6,
  ),
  'powerful-spell': auto('+5 de dano nos feitiços (+10 a partir do nível 40).', 'sempre', 8),
  'powerful-strike': auto(
    '+5 de dano nos ataques corpo a corpo (+10 a partir do nível 40).',
    'sempre',
    6,
  ),
  predictable: lembrete(),
  rampart: lembrete(),
  repetition: lembrete(),
  revelation: lembrete(),
  'status-immunity': lembrete(),
  'tempest-strike': lembrete(),
  unbreakable: lembrete(),
  upgrade: lembrete(),
  vanish: lembrete(),
  volcano: lembrete(),
}

const SEM_EFEITO: EfeitoDaSkill = { tipo: 'lembrete' }

export const efeitoDaSkill = (id: string) => EFEITO_DA_SKILL[id] ?? SEM_EFEITO
export const efeitoDaHeroica = (id: string | null) => (id && EFEITO_DA_HEROICA[id]) || SEM_EFEITO
