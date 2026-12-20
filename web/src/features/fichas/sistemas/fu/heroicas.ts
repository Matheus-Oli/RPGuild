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
  // ---- Atlas Natural Fantasy (p. 160–169): as 21 Heroic Skills novas. Nomes em inglês incertos.
  // Os ids das classes do Techno Fantasy (esper, mutant, pilot) já ficam reservados: o requisito só
  // passa a valer quando o passo 16 criar essas classes.
  {
    id: 'chimeric-soul',
    nome: 'Chimeric Soul',
    livro: 'natural-fantasy',
    classes: ['mutant', 'chimerist'],
    skill: 'spell-mimic',
    resumo:
      'Ao lançar um feitiço de Chimerist, ganha um benefício pela espécie da criatura de origem do feitiço: fica Resistant aos dois tipos de dano dela ou causa 5 a mais desses tipos, até o fim da cena ou até lançar outro feitiço de Chimerist. Tipos: construct earth/poison, demon fire/ice, elemental air/bolt, beast air/ice, monster bolt/fire, undead dark/poison, plant earth/light.',
  },
  {
    id: 'silent-hunter',
    nome: 'Silent Hunter',
    livro: 'natural-fantasy',
    classes: ['sharpshooter', 'rogue', 'weaponmaster'],
    skill: 'high-speed',
    resumo:
      'O ataque livre de High Speed com arco, lança ou arremesso causa 5 × NP de High Speed a mais. Quem você atacar com esses ataques não faz ataques livres até o fim do turno.',
  },
  {
    id: 'greater-chloromancy',
    nome: 'Greater Chloromancy',
    livro: 'natural-fantasy',
    classes: ['floralist'],
    resumo:
      'Uma vez por turno, quando uma magissemente sai do jardim, se ela tem efeito de "fim do turno", gasta 20 MP para reproduzir um desses efeitos (mesmo de outra seção). Com Verdant Influence, os rituais também influenciam e controlam plantas Soldier (sem criá-las).',
  },
  {
    id: 'power-nap',
    nome: 'Power Nap',
    livro: 'natural-fantasy',
    classes: ['wayfarer', 'guardian', 'merchant'],
    resumo:
      'Em conflito, uma ação recupera 20 + metade do nível em HP e MP e todos os status, mas o turno acaba, você não vê nem ouve e Defense e Magic Defense viram 5, sem modificadores (Protect ainda vale). Dura até o começo do seu próximo turno, até perder HP ou ser atingido por ataque ou feitiço ofensivo.',
  },
  {
    id: 'brawny-conjuration',
    nome: 'Brawny Conjuration',
    livro: 'natural-fantasy',
    classes: ['wayfarer', 'esper', 'fury', 'darkblade', 'chimerist'],
    resumo:
      'No Magic Check de feitiço ou ritual, pode trocar um dos atributos por MIG. Se o Accuracy Check da arma equipada usa MIG, ela conta como arcana para poderes e efeitos que pedem arma arcana.',
  },
  {
    id: 'green-thumb',
    nome: 'Green Thumb',
    livro: 'natural-fantasy',
    classes: ['floralist'],
    resumo:
      'Ao preencher seções do Relógio de Germinação, pode preencher 1 a mais ou 1 a menos (mínimo 0), uma vez, até o relógio esvaziar de novo. O dano das suas magissementes ignora Resistances.',
  },
  {
    id: 'precise-dosage',
    nome: 'Precise Dosage',
    livro: 'natural-fantasy',
    classes: ['loremaster', 'gourmet', 'tinkerer', 'merchant'],
    resumo:
      'Poções e iguarias que você cria e feitiços que você lança podem fazer as criaturas passarem do HP e MP máximos, até 150% deles. No fim da cena, o que passou do máximo volta ao máximo.',
  },
  {
    id: 'house-specialty',
    nome: 'House Specialty',
    livro: 'natural-fantasy',
    classes: ['gourmet'],
    resumo:
      'Ao pegar o poder, escolhe três sabores e três efeitos de uma lista (luz/trevas, furor, veneno, recuperações). Ao criar uma iguaria com exatamente 3 ingredientes, um de cada sabor escolhido, pode ignorar os efeitos normais e aplicar um, dois ou os três efeitos escolhidos.',
  },
  {
    id: 'valiant-strike',
    nome: 'Valiant Strike',
    livro: 'natural-fantasy',
    classes: ['commander', 'fury', 'guardian', 'pilot', 'weaponmaster'],
    resumo:
      'Com Bone Crusher num só alvo e escudo equipado, pode desafiar essa criatura até o fim do seu próximo turno: ela inclui você nos ataques e feitiços ofensivos. Uma vez por turno, o ataque livre com arma corpo a corpo de uma mão (ou espada ou adaga personalizada) causa 5 a mais nela.',
  },
  {
    id: 'side-by-side',
    nome: 'Side by Side',
    livro: 'natural-fantasy',
    classes: ['wayfarer'],
    skill: 'faithful-companion',
    resumo:
      'O companheiro causa 5 a mais de dano. Quando ele faz um Check, 1 Fabula Point invoca um Trait dele para rolar de novo. Depois de uma ação dele no seu turno, vocês recuperam 10 MP cada ou o primeiro Check de um dos dois ganha um bônus igual ao NP de Faithful Companion.',
  },
  {
    id: 'chin-up',
    nome: 'Chin Up!',
    livro: 'natural-fantasy',
    classes: ['esper', 'orator', 'chanter'],
    skill: 'my-trust-in-you',
    resumo:
      'Ao usar My Trust in You em outro personagem, ele escolhe um atributo e passa a tratar o dado dele como um tamanho maior (até d12) até o fim da cena ou até você usar a Skill nele de novo.',
  },
  {
    id: 'purifying-moonlight',
    nome: 'Purifying Moonlight',
    livro: 'natural-fantasy',
    classes: ['entropist', 'spiritist'],
    resumo:
      'Com arma arcana, ao atingir criaturas com feitiço ofensivo e RA 8 ou mais, elas perdem os efeitos de feitiços com duração Scene. Ao lançar feitiço em aliados com arma arcana, escolhe um status: todos os alvos se recuperam dele.',
  },
  {
    id: 'inner-wellspring',
    nome: 'Inner Wellspring',
    livro: 'natural-fantasy',
    classes: ['invoker'],
    resumo:
      'Ao pegar o poder e a cada descanso, escolhe um manancial (água, ar, fogo, raio ou terra) até o próximo descanso: ele conta como presente em toda cena, dá Rituals de Elementalism desse elemento, Resistance ao tipo e deixa você trocar o tipo do seu dano pelo dele (ignorando Resistances).',
  },
  {
    id: 'manipulate-magic',
    nome: 'Manipulate Magic',
    livro: 'natural-fantasy',
    classes: ['elementalist', 'entropist', 'invoker', 'symbolist'],
    skill: 'invocation',
    resumo:
      'Depois que um inimigo acerta ou erra você com feitiço ofensivo, se o Magic Check dele foi par, faz uma invocação contra ele sem ação e sem MP (não "Praga", só nele, sem Connected Invocations).',
  },
  {
    id: 'wall-of-thorns',
    nome: 'Wall of Thorns',
    livro: 'natural-fantasy',
    classes: ['floralist', 'darkblade'],
    skill: 'chloromancy',
    resumo:
      'Resistant a dano light e poison. Ao perder HP em Crisis com magissemente no jardim, pode preencher 1 seção do Relógio. Shadow Strike pode causar poison (sem trocar o tipo), com 2 × seções preenchidas a mais.',
  },
  {
    id: 'words-of-wisdom',
    nome: 'Words of Wisdom',
    livro: 'natural-fantasy',
    classes: ['commander', 'loremaster', 'orator'],
    resumo:
      'No teste de apoio, se o líder te entende, usa AST + AST, AST + VON ou VON + VON. Ao ajudar o teste de outro no seu turno em conflito, 10 MP dão até dois benefícios: ele recupera 20 MP; livra-se de dazed, enraged e shaken; faz ataque livre ou feitiço (até 20 MP) sem ação no fim do turno dele; preenche ou apaga 1 seção a mais num relógio.',
  },
  {
    id: 'power-of-the-five-wellsprings',
    nome: 'Power of the Five Wellsprings',
    livro: 'natural-fantasy',
    classes: ['invoker'],
    resumo:
      'Depois de invocar em conflito, você e um aliado tratam um atributo como um tamanho maior (até d12) até o fim da cena ou nova invocação: ar INS, terra à escolha, fogo DEX, raio MIG, água WLP.',
  },
  {
    id: 'for-a-better-future',
    nome: 'For a Better Future',
    livro: 'natural-fantasy',
    classes: ['merchant'],
    skills: ['winds-of-commerce', 'true-treasure'],
    resumo:
      'Pode gastar Pontos de Comércio no lugar de Fabula Points (menos para alterar a história). Ao receber 2 ou mais Pontos de Comércio, pode receber 1 e dar prosperidade (NP de Winds of Commerce + NP de True Treasure) a um assentamento a 1 dia de viagem. Prosperidade 10: custos em zenit pela metade; 15: descansa de graça e Viagem no máximo d8; 20: Ultima Points de Villains custam o dobro.',
  },
  {
    id: 'auramancer-refraction',
    nome: 'Auramancer Refraction',
    livro: 'natural-fantasy',
    classes: ['arcanist', 'spiritist'],
    resumo:
      'Exige ter o feitiço Aura e/ou Barreira. Escolhe um tipo (air, bolt, earth, fire, ice, light): quando um inimigo causa dano a criaturas sob seu Aura ou Barreira, o dano delas cai metade do seu nível de Spiritist (ou nível ÷ 10, o maior) antes das afinidades, e você causa metade do seu nível desse tipo ao inimigo, uma vez até o começo do seu próximo turno.',
  },
  {
    id: 'all-you-can-eat',
    nome: 'All-You-Can-Eat',
    livro: 'natural-fantasy',
    classes: ['gourmet'],
    resumo: 'Uma vez por cena, ao usar Cooking, combina quatro ingredientes numa iguaria.',
  },
  {
    id: 'fleeting-tranquility',
    nome: 'Fleeting Tranquility',
    livro: 'natural-fantasy',
    classes: ['dancer', 'esper', 'spiritist', 'rogue', 'symbolist'],
    resumo:
      'Hallucination e Torpor aplicam as duas condições a cada alvo. Em conflito, uma ação e até 20 MP: a cada 10 MP, um inimigo com 2 ou mais status perde todos eles e metade do seu nível + 10 × (status removidos) em HP; recupera 20 MP por inimigo que entrar em Crisis ou cair a 0 HP.',
  },
]

const POR_ID = new Map(HEROICAS.map((h) => [h.id, h]))

/** A Heroic Skill do catálogo pelo id gravado no `data`. */
export const heroicaDoCatalogo = (id: string | null) => (id ? POR_ID.get(id) : undefined)
