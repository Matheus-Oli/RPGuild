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
  // ---- Atlas High Fantasy (p. 152–161): as 24 Heroic Skills novas. Nomes em inglês incertos.
  {
    id: 'blade-adept',
    nome: 'Blade Adept',
    livro: 'high-fantasy',
    classes: ['rogue', 'weaponmaster'],
    resumo:
      'Com adagas corpo a corpo equipadas, +1 na Defense e na Magic Defense, e elas contam como arremesso, espada e luta para requisitos. Ataques com adaga alcançam até criaturas que não aceitam ataque corpo a corpo.',
  },
  {
    id: 'relentless-battle',
    nome: 'Relentless Battle',
    livro: 'high-fantasy',
    classes: ['commander'],
    resumo: 'O custo em MP de Cavalry Charge, Bishop’s Decree e King’s Castle cai pela metade.',
  },
  {
    id: 'bimagus',
    nome: 'Bimagus',
    livro: 'high-fantasy',
    classes: ['elementalist', 'entropist', 'spiritist'],
    minimo: 2,
    nivel: 30,
    resumo:
      'Uma vez por turno, com arma arcana: ação e de 20 a 50 MP para lançar dois feitiços sem ação e sem pagar o MP deles. O custo dos dois somados é 20 + o MP gasto aqui, e o segundo custa no máximo metade do primeiro.',
  },
  {
    id: 'triple-cut',
    nome: 'Triple Cut',
    livro: 'high-fantasy',
    classes: ['dancer', 'weaponmaster'],
    resumo:
      'O espaço de armadura vira uma segunda mão secundária, só para adaga ou espada de uma mão. Na ação Attack, um ataque com cada arma (três), cada um sem multi e com HR 0 no dano.',
  },
  {
    id: 'spectacle',
    nome: 'Spectacle',
    livro: 'high-fantasy',
    classes: ['dancer'],
    resumo:
      'No começo do turno, sem armadura marcial, gasta 1 Fabula Point para apresentar até três Danças diferentes, sem MP e na ordem que quiser. Depois disso, não apresenta Dança até o fim do próximo turno.',
  },
  {
    id: 'whirling-swarm',
    nome: 'Whirling Swarm',
    livro: 'high-fantasy',
    classes: ['sharpshooter', 'dancer', 'fury'],
    resumo:
      'Ataque à distância com arma de arremesso, sem arma marcial nem escudo equipados, dá 1 ponto de Ímpeto (até 5): o dano a distância com arremesso soma os pontos. Ao ser acertado, gasta todos para somar à Defense (pode virar o acerto em falha). Zera no fim da cena.',
  },
  {
    id: 'double-arrow',
    nome: 'Double Arrow',
    livro: 'high-fantasy',
    classes: ['sharpshooter', 'commander'],
    resumo:
      'Com arco e nenhuma outra arma equipada, o ataque à distância vira dois ataques (mesmo alvo ou não), nas regras de duas armas: sem multi e HR 0 no dano. Não soma com a personalização Quick.',
  },
  {
    id: 'iron-forest',
    nome: 'Iron Forest',
    livro: 'high-fantasy',
    classes: ['commander', 'weaponmaster'],
    resumo:
      'Depois de acertar com lança corpo a corpo e nenhuma outra arma, gasta 2 MP: o ataque causa metade do dano a todos os alvos e uma das criaturas atingidas passa a pagar 10 MP para fazer uma ação escolhida (Attack, Guard, Spell, Objective ou Skill) até o seu próximo turno.',
  },
  {
    id: 'hoplite',
    nome: 'Hoplite',
    livro: 'high-fantasy',
    classes: ['commander', 'guardian'],
    resumo:
      'Com arma na mão dominante e escudo na secundária, os ataques causam 5 de dano a mais e a Defense sobe 1. Não vale com a personalização Defense Boost nem com Dual Shieldbearer.',
  },
  {
    id: 'crushing-blow',
    nome: 'Crushing Blow',
    livro: 'high-fantasy',
    classes: ['fury', 'darkblade', 'weaponmaster'],
    resumo:
      'Depois de acertar com Breach usando arma pesada corpo a corpo, pode causar dano igual à HR em vez de nenhum. Todo dano a mais continua valendo.',
  },
  {
    id: 'magic-guard',
    nome: 'Magic Guard',
    livro: 'high-fantasy',
    classes: ['elementalist', 'entropist', 'spiritist', 'chimerist'],
    resumo:
      'Em Guard sem cobrir ninguém, até o seu próximo turno: quando uma criatura que você vê lança um feitiço (depois de pagar o MP), você paga 10 + o custo total dele para cancelar o feitiço (a ação dela se perde).',
  },
  {
    id: 'grand-summoning',
    nome: 'Grand Summoning',
    livro: 'high-fantasy',
    classes: ['arcanist'],
    nivel: 30,
    resumo:
      'Ao invocar um Arcano, gasta 1 Fabula Point e metade do HP atual para manifestá-lo como uma criatura Soldier da espécie demônio, aliada, com ficha própria (nível seu, d10 em um atributo e d8 nos outros, HP pelo seu máximo, Resistance a dois tipos, ataque básico à escolha). Some se cai a 0 HP ou no fim da cena.',
  },
  {
    id: 'rising-tide',
    nome: 'Rising Tide',
    livro: 'high-fantasy',
    classes: ['fury', 'weaponmaster'],
    resumo:
      'Ataque corpo a corpo com arma de luta, sem arma marcial nem escudo equipados, dá 1 ponto de Coragem; o dano corpo a corpo com luta soma 2 + os pontos. No fim da cena, ou com 5 ou mais no fim do turno, gasta todos e recupera 10 HP e 10 MP.',
  },
  {
    id: 'arcane-aim',
    nome: 'Arcane Aim',
    livro: 'high-fantasy',
    classes: ['sharpshooter', 'weaponmaster', 'symbolist'],
    resumo:
      'Ataque com arma arcana causa 5 de dano a mais e marca um alvo atingido: o próximo feitiço ofensivo da cena só nele conta como Critical Success se os dois dados saírem iguais (sem ser Fumble).',
  },
  {
    id: 'fleeting-moment',
    nome: 'Fleeting Moment',
    livro: 'high-fantasy',
    classes: ['weaponmaster'],
    skill: 'counterattack',
    resumo:
      'No Counterattack corpo a corpo com espada, soma a HR ao dano em vez de contá-la como 0.',
  },
  {
    id: 'theme-song',
    nome: 'Theme Song',
    livro: 'high-fantasy',
    classes: ['chanter'],
    resumo:
      'Escolha uma música-tema e uma escala que você conhece. Uma vez por conflito, depois de cantar um verso nessa escala, inicia a música: Resistant ao tipo da escala, +5 de dano desse tipo e versos nessa escala custam metade (para você e aliados). Dura até o fim da cena ou até cantarem noutra escala.',
  },
  {
    id: 'paso-doble',
    nome: 'Paso Doble',
    livro: 'high-fantasy',
    classes: ['dancer'],
    skill: 'follow-me',
    resumo: 'Em Crisis, ignora o custo em MP de Follow Me.',
  },
  {
    id: 'swift-rituals',
    nome: 'Swift Rituals',
    livro: 'high-fantasy',
    classes: ['elementalist', 'entropist', 'spiritist', 'chimerist'],
    resumo:
      'Ritual iniciado numa cena de conflito cria o Clock com duas seções a menos (mínimo de quatro).',
  },
  {
    id: 'ritual-seals',
    nome: 'Ritual Seals',
    livro: 'high-fantasy',
    classes: ['symbolist'],
    resumo:
      'Fora de conflito, um Ritual de até 60 MP pode parar antes do Magic Check e ficar guardado num selo, com um gatilho à sua escolha. Disparado o gatilho, o ritual termina no local (faz o Magic Check). Um selo ativo por vez.',
  },
  {
    id: 'tabula-rasa',
    nome: 'Tabula Rasa',
    livro: 'high-fantasy',
    classes: ['commander'],
    resumo:
      'Depois de Bishop’s Decree ou King’s Castle, estando em Crisis, cada inimigo da cena perde 10 HP (20 no nível 20, 30 no 40).',
  },
  {
    id: 'spider-web',
    nome: 'Spider Web',
    livro: 'high-fantasy',
    classes: ['fury', 'weaponmaster'],
    resumo:
      'Com malho e nenhuma outra arma, o ataque corpo a corpo vira dois ataques (mesmo alvo ou não), nas regras de duas armas: sem multi e HR 0 no dano. Não soma com a personalização Quick.',
  },
  {
    id: 'blank-canvas',
    nome: 'Blank Canvas',
    livro: 'high-fantasy',
    classes: ['symbolist'],
    resumo:
      'Com uma ação e até 30 MP, escolhe uma criatura que vê a cada 5 MP: cada uma se livra de todos os status e dos efeitos com duração “Scene”.',
  },
  {
    id: 'shootout',
    nome: 'Shootout',
    livro: 'high-fantasy',
    classes: ['sharpshooter'],
    resumo:
      'Depois de negar um ataque à distância com Crossfire, se o seu Accuracy Check deu número par, faz um ataque livre contra o atacante com arma de fogo (HR 0 no dano).',
  },
  {
    id: 'epic-trail',
    nome: 'Epic Trail',
    livro: 'high-fantasy',
    classes: ['chanter'],
    resumo:
      'Ao cantar um verso de volume médio ou forte, dobra o custo em MP ou gasta 1 Fabula Point: os Accuracy Checks seus e dos aliados que ouvem viram Critical Success se os dois dados saírem iguais (sem ser Fumble).',
  },
]

const POR_ID = new Map(HEROICAS.map((h) => [h.id, h]))

/** A Heroic Skill do catálogo pelo id gravado no `data`. */
export const heroicaDoCatalogo = (id: string | null) => (id ? POR_ID.get(id) : undefined)
