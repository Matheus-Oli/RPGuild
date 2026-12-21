import type { HeroicSkill } from './classes'

/**
 * As Heroic Skills do livro básico (p. 232–241). Quem domina uma classe (nível 10 nela) escolhe uma.
 * Resumos nossos, em português; nomes do livro em inglês. O efeito nos números chega no passo 5.
 */
export const HEROICAS: HeroicSkill[] = [
  // Para qualquer personagem.
  {
    id: 'ambidextrous',
    nome: 'Ambidestria',
    classes: [],
    resumo:
      'Luta com duas armas de categorias diferentes (até corpo a corpo com à distância). Com duas armas sem categoria em comum, +2 na Defesa e o segundo ataque do turno causa 5 de dano a mais.',
  },
  {
    id: 'extra-hp',
    nome: 'PV Extras',
    classes: [],
    resumo: '+10 PV máximos (+20 a partir do nível 40).',
  },
  {
    id: 'extra-ip',
    nome: 'PI Extras',
    classes: [],
    resumo: '+4 PI máximos.',
  },
  {
    id: 'extra-mp',
    nome: 'PM Extras',
    classes: [],
    resumo: '+10 PM máximos (+20 a partir do nível 40).',
  },
  {
    id: 'extra-spells',
    nome: 'Feitiços Extras',
    classes: [],
    resumo:
      'Aprende dois feitiços de uma mesma lista: Elementalista, Entropista ou Espiritualista, lançados pelas regras dessa classe.',
  },
  // Com classe dominada.
  {
    id: 'adversity',
    nome: 'Adversidade',
    classes: ['darkblade'],
    resumo:
      'Com alguma condição, +1 em todos os testes e +2 de dano por condição que estiver sofrendo.',
  },
  {
    id: 'arcane-echoes',
    nome: 'Ecos Arcanos',
    classes: ['arcanist'],
    resumo:
      'Quando os domínios de um Arcano vinculado cabem num teste que mexe num relógio, o sucesso mexe uma seção a mais.',
  },
  {
    id: 'chimeric-mastery',
    nome: 'Domínio Quimérico',
    classes: ['chimerist'],
    vezes: 2,
    resumo:
      'Imitação Mágica passa a valer para duas espécies entre construto, demônio, elemental e morto-vivo, e o limite de feitiços de Quimerista sobe 2. Pode pegar duas vezes.',
  },
  {
    id: 'comet',
    nome: 'Cometa',
    classes: ['entropist'],
    resumo:
      'Aprende Cometa (50 PM): 60 de dano sem tipo a uma criatura, ou 40 a todos os inimigos que vê (+5 no nível 20, +10 no 40).',
  },
  {
    id: 'deep-pockets',
    nome: 'Bolsos Fundos',
    classes: ['tinkerer'],
    resumo: 'Os custos em PI caem 1 (mínimo 1).',
  },
  {
    id: 'disarming-rhetoric',
    nome: 'Retórica Desarmante',
    classes: ['orator'],
    resumo:
      'Com uma ação e 20 + metade do nível do alvo em PM, convence um soldado abalado ou em crise que entende você a sair do conflito em paz.',
  },
  {
    id: 'heartbreaker',
    nome: 'Desalmado',
    classes: ['darkblade'],
    resumo:
      'Uma vez por turno, ao acertar só uma criatura com quem tem Laço, gasta metade do PV atual para causar 10 × a força do Laço de dano a mais.',
  },
  {
    id: 'heroic-companion',
    nome: 'Companheiro Heroico',
    classes: ['wayfarer'],
    skill: 'faithful-companion',
    resumo:
      'O companheiro ganha +10 PV máximos, +5 de dano, um atributo um tamanho maior e um poder a mais (mais um no nível 40).',
  },
  {
    id: 'hope',
    nome: 'Esperança',
    classes: ['spiritist'],
    resumo:
      'Aprende Esperança (40 PM): um PJ que se rendeu e ainda está na cena volta com metade do PV máximo, uma vez por cena. A rendição continua valendo.',
  },
  {
    id: 'mathemagic',
    nome: 'Matemágica',
    classes: ['loremaster'],
    resumo:
      'Um feitiço de alvo único, pagando o dobro de PM, atinge todas as criaturas da cena com um atributo base do tamanho que você escolher.',
  },
  {
    id: 'monkey-grip',
    nome: 'Mão de Gorila',
    classes: ['fury'],
    resumo:
      'Armas de duas mãos espada, lança, malho e arma pesada cabem numa mão só, e o primeiro ataque do turno com arma de duas mãos causa 5 de dano a mais e ignora Resistências.',
  },
  {
    id: 'perfect-aim',
    nome: 'Mira Perfeita',
    classes: ['sharpshooter'],
    skill: 'warning-shot',
    resumo: 'Tiro de Aviso passa a dar duas opções em vez de uma.',
  },
  {
    id: 'pillage',
    nome: 'Pilhar',
    classes: ['rogue'],
    skill: 'soul-steal',
    resumo: 'Roubo de Alma mira quantas criaturas quiser, com um teste só.',
  },
  {
    id: 'powerful-shot',
    nome: 'Tiro Poderoso',
    classes: ['sharpshooter'],
    resumo: 'Ataques à distância causam 5 de dano a mais (10 a partir do nível 40).',
  },
  {
    id: 'powerful-spell',
    nome: 'Feitiço Poderoso',
    classes: ['chimerist', 'elementalist', 'entropist', 'spiritist'],
    resumo: 'Feitiços causam 5 de dano a mais (10 a partir do nível 40).',
  },
  {
    id: 'powerful-strike',
    nome: 'Ataque Poderoso',
    classes: ['fury', 'weaponmaster'],
    resumo: 'Ataques corpo a corpo causam 5 de dano a mais (10 a partir do nível 40).',
  },
  {
    id: 'predictable',
    nome: 'Previsível!',
    classes: ['loremaster'],
    resumo:
      'Com uma ação e 20 PM, numa criatura de quem conhece dois Traços: até o seu próximo turno, ela paga 20 PM para fazer o tipo de ação que você escolher (Ataque, Feitiço, Guarda, Objetivo ou Poder).',
  },
  {
    id: 'rampart',
    nome: 'Muralha',
    classes: ['guardian'],
    resumo:
      'Na primeira rodada de cada conflito, fica Resistente a todo dano e não recebe condições novas.',
  },
  {
    id: 'repetition',
    nome: 'Repetição',
    classes: ['orator'],
    resumo: 'Uma vez por turno, depois de Condenar ou Encorajar, usa de novo (pagando o PM).',
  },
  {
    id: 'revelation',
    nome: 'Revelação',
    classes: ['arcanist'],
    resumo:
      'Vincula um Arcano novo, criado com o grupo e só seu. Uma vez por cena, fundido, gasta uma ação e 2 Pontos de Fabula para usar o efeito de dispensar sem dispensar.',
  },
  {
    id: 'status-immunity',
    nome: 'Imunidade à Condição',
    classes: ['wayfarer'],
    resumo: 'Fica Imune a uma condição à sua escolha.',
  },
  {
    id: 'tempest-strike',
    nome: 'Golpe Tempestuoso',
    classes: ['weaponmaster'],
    resumo:
      'Num ataque corpo a corpo com multi, soma o valor do multi no teste de Precisão e causa 5 de dano a mais (mais 5 se acertar uma criatura só).',
  },
  {
    id: 'unbreakable',
    nome: 'Imbatível',
    classes: ['guardian'],
    resumo: 'Uma vez por cena, quando ia cair a 0 PV, fica com 1.',
  },
  {
    id: 'upgrade',
    nome: 'Melhoria',
    classes: ['tinkerer'],
    resumo:
      'Num descanso, põe ou troca uma característica (de até 1000 zênites) em armas, armaduras e escudos do grupo, pagando a soma menos o NP de Visionário × 100.',
  },
  {
    id: 'vanish',
    nome: 'Sumir',
    classes: ['rogue'],
    resumo:
      'Ao acertar um ataque, gasta 1 Ponto de Fabula: os atingidos não veem você até o seu próximo turno.',
  },
  {
    id: 'volcano',
    nome: 'Vulcão',
    classes: ['elementalist'],
    resumo:
      'Aprende Vulcão (40 PM): 50 de dano de fogo a uma criatura, ou 30 a todos os inimigos que vê (+5 no nível 20, +10 no 40), ignorando Resistências e Imunidades. Dá para trocar o tipo por ar, gelo, raio ou terra.',
  },
  // ---- Atlas High Fantasy (p. 152–161): as 24 Heroic Skills novas. Nomes em inglês incertos.
  {
    id: 'blade-adept',
    nome: 'Adepto das Lâminas',
    livro: 'high-fantasy',
    classes: ['rogue', 'weaponmaster'],
    resumo:
      'Com adagas corpo a corpo equipadas, +1 na Defesa e na Defesa Mágica, e elas contam como arremesso, espada e luta para requisitos. Ataques com adaga alcançam até criaturas que não aceitam ataque corpo a corpo.',
  },
  {
    id: 'relentless-battle',
    nome: 'Batalha Incessante',
    livro: 'high-fantasy',
    classes: ['commander'],
    resumo: 'O custo em PM de Carga de Cavalaria, Decreto do Bispo e Roque do Rei cai pela metade.',
  },
  {
    id: 'bimagus',
    nome: 'Bimagus',
    livro: 'high-fantasy',
    classes: ['elementalist', 'entropist', 'spiritist'],
    minimo: 2,
    nivel: 30,
    resumo:
      'Uma vez por turno, com arma arcana: ação e de 20 a 50 PM para lançar dois feitiços sem ação e sem pagar o PM deles. O custo dos dois somados é 20 + o PM gasto aqui, e o segundo custa no máximo metade do primeiro.',
  },
  {
    id: 'triple-cut',
    nome: 'Corte Triplo',
    livro: 'high-fantasy',
    classes: ['dancer', 'weaponmaster'],
    resumo:
      'O espaço de armadura vira uma segunda mão secundária, só para adaga ou espada de uma mão. Na ação Ataque, um ataque com cada arma (três), cada um sem multi e com RA 0 no dano.',
  },
  {
    id: 'spectacle',
    nome: 'Espetáculo',
    livro: 'high-fantasy',
    classes: ['dancer'],
    resumo:
      'No começo do turno, sem armadura marcial, gasta 1 Ponto de Fabula para apresentar até três Danças diferentes, sem PM e na ordem que quiser. Depois disso, não apresenta Dança até o fim do próximo turno.',
  },
  {
    id: 'whirling-swarm',
    nome: 'Enxame Rodopiante',
    livro: 'high-fantasy',
    classes: ['sharpshooter', 'dancer', 'fury'],
    resumo:
      'Ataque à distância com arma de arremesso, sem arma marcial nem escudo equipados, dá 1 ponto de Ímpeto (até 5): o dano a distância com arremesso soma os pontos. Ao ser acertado, gasta todos para somar à Defesa (pode virar o acerto em falha). Zera no fim da cena.',
  },
  {
    id: 'double-arrow',
    nome: 'Flecha Dupla',
    livro: 'high-fantasy',
    classes: ['sharpshooter', 'commander'],
    resumo:
      'Com arco e nenhuma outra arma equipada, o ataque à distância vira dois ataques (mesmo alvo ou não), nas regras de duas armas: sem multi e RA 0 no dano. Não soma com a personalização Rápida.',
  },
  {
    id: 'iron-forest',
    nome: 'Floresta de Ferro',
    livro: 'high-fantasy',
    classes: ['commander', 'weaponmaster'],
    resumo:
      'Depois de acertar com lança corpo a corpo e nenhuma outra arma, gasta 2 PM: o ataque causa metade do dano a todos os alvos e uma das criaturas atingidas passa a pagar 10 PM para fazer uma ação escolhida (Ataque, Guarda, Feitiço, Objetivo ou Poder) até o seu próximo turno.',
  },
  {
    id: 'hoplite',
    nome: 'Hoplita',
    livro: 'high-fantasy',
    classes: ['commander', 'guardian'],
    resumo:
      'Com arma na mão dominante e escudo na secundária, os ataques causam 5 de dano a mais e a Defesa sobe 1. Não vale com a personalização Aumento na Defesa nem com Duplo Escudeiro.',
  },
  {
    id: 'crushing-blow',
    nome: 'Golpe Pulverizador',
    livro: 'high-fantasy',
    classes: ['fury', 'darkblade', 'weaponmaster'],
    resumo:
      'Depois de acertar com Trespassar usando arma pesada corpo a corpo, pode causar dano igual à RA em vez de nenhum. Todo dano a mais continua valendo.',
  },
  {
    id: 'magic-guard',
    nome: 'Guarda Mágica',
    livro: 'high-fantasy',
    classes: ['elementalist', 'entropist', 'spiritist', 'chimerist'],
    resumo:
      'Em Guarda sem cobrir ninguém, até o seu próximo turno: quando uma criatura que você vê lança um feitiço (depois de pagar o PM), você paga 10 + o custo total dele para cancelar o feitiço (a ação dela se perde).',
  },
  {
    id: 'grand-summoning',
    nome: 'Grande Invocação',
    livro: 'high-fantasy',
    classes: ['arcanist'],
    nivel: 30,
    resumo:
      'Ao invocar um Arcano, gasta 1 Ponto de Fabula e metade do PV atual para manifestá-lo como uma criatura soldado da espécie demônio, aliada, com ficha própria (nível seu, d10 em um atributo e d8 nos outros, PV pelo seu máximo, Resistência a dois tipos, ataque básico à escolha). Some se cai a 0 PV ou no fim da cena.',
  },
  {
    id: 'rising-tide',
    nome: 'Maré Crescente',
    livro: 'high-fantasy',
    classes: ['fury', 'weaponmaster'],
    resumo:
      'Ataque corpo a corpo com arma de luta, sem arma marcial nem escudo equipados, dá 1 ponto de Coragem; o dano corpo a corpo com luta soma 2 + os pontos. No fim da cena, ou com 5 ou mais no fim do turno, gasta todos e recupera 10 PV e 10 PM.',
  },
  {
    id: 'arcane-aim',
    nome: 'Mira Arcana',
    livro: 'high-fantasy',
    classes: ['sharpshooter', 'weaponmaster', 'symbolist'],
    resumo:
      'Ataque com arma arcana causa 5 de dano a mais e marca um alvo atingido: o próximo feitiço ofensivo da cena só nele conta como sucesso crítico se os dois dados saírem iguais (sem ser falha crítica).',
  },
  {
    id: 'fleeting-moment',
    nome: 'Momento Fugaz',
    livro: 'high-fantasy',
    classes: ['weaponmaster'],
    skill: 'counterattack',
    resumo:
      'No Contra-Ataque corpo a corpo com espada, soma a RA ao dano em vez de contá-la como 0.',
  },
  {
    id: 'theme-song',
    nome: 'Música Tema',
    livro: 'high-fantasy',
    classes: ['chanter'],
    resumo:
      'Escolha uma música-tema e uma escala que você conhece. Uma vez por conflito, depois de cantar um verso nessa escala, inicia a música: Resistente ao tipo da escala, +5 de dano desse tipo e versos nessa escala custam metade (para você e aliados). Dura até o fim da cena ou até cantarem noutra escala.',
  },
  {
    id: 'paso-doble',
    nome: 'Paso Doble',
    livro: 'high-fantasy',
    classes: ['dancer'],
    skill: 'follow-me',
    resumo: 'Em crise, ignora o custo em PM de Me Acompanhe.',
  },
  {
    id: 'swift-rituals',
    nome: 'Rituais Ágeis',
    livro: 'high-fantasy',
    classes: ['elementalist', 'entropist', 'spiritist', 'chimerist'],
    resumo:
      'Ritual iniciado numa cena de conflito cria o relógio com duas seções a menos (mínimo de quatro).',
  },
  {
    id: 'ritual-seals',
    nome: 'Selos Rituais',
    livro: 'high-fantasy',
    classes: ['symbolist'],
    resumo:
      'Fora de conflito, um ritual de até 60 PM pode parar antes do teste de Magia e ficar guardado num selo, com um gatilho à sua escolha. Disparado o gatilho, o ritual termina no local (faz o teste de Magia). Um selo ativo por vez.',
  },
  {
    id: 'tabula-rasa',
    nome: 'Tábula Rasa',
    livro: 'high-fantasy',
    classes: ['commander'],
    resumo:
      'Depois de Decreto do Bispo ou Roque do Rei, estando em crise, cada inimigo da cena perde 10 PV (20 no nível 20, 30 no 40).',
  },
  {
    id: 'spider-web',
    nome: 'Teia de Aranha',
    livro: 'high-fantasy',
    classes: ['fury', 'weaponmaster'],
    resumo:
      'Com malho e nenhuma outra arma, o ataque corpo a corpo vira dois ataques (mesmo alvo ou não), nas regras de duas armas: sem multi e RA 0 no dano. Não soma com a personalização Rápida.',
  },
  {
    id: 'blank-canvas',
    nome: 'Tela em Branco',
    livro: 'high-fantasy',
    classes: ['symbolist'],
    resumo:
      'Com uma ação e até 30 PM, escolhe uma criatura que vê a cada 5 PM: cada uma se livra de todas as condições e dos efeitos com duração “Cena”.',
  },
  {
    id: 'shootout',
    nome: 'Tiroteio',
    livro: 'high-fantasy',
    classes: ['sharpshooter'],
    resumo:
      'Depois de negar um ataque à distância com Fogo Cruzado, se o seu teste de Precisão deu número par, faz um ataque livre contra o atacante com arma de fogo (RA 0 no dano).',
  },
  {
    id: 'epic-trail',
    nome: 'Trilha Épica',
    livro: 'high-fantasy',
    classes: ['chanter'],
    resumo:
      'Ao cantar um verso de volume médio ou forte, dobra o custo em PM ou gasta 1 Ponto de Fabula: os testes de Precisão seus e dos aliados que ouvem viram sucesso crítico se os dois dados saírem iguais (sem ser falha crítica).',
  },
  // ---- Atlas Natural Fantasy (p. 160–169): as 21 Heroic Skills novas. Nomes em inglês incertos.
  // Os ids das classes do Techno Fantasy (esper, mutant, pilot) já ficam reservados: o requisito só
  // passa a valer quando o passo 16 criar essas classes.
  {
    id: 'chimeric-soul',
    nome: 'Alma Quimérica',
    livro: 'natural-fantasy',
    classes: ['mutant', 'chimerist'],
    skill: 'spell-mimic',
    resumo:
      'Ao lançar um feitiço de Quimerista, ganha um benefício pela espécie da criatura de origem do feitiço: fica Resistente aos dois tipos de dano dela ou causa 5 a mais desses tipos, até o fim da cena ou até lançar outro feitiço de Quimerista. Tipos: construto terra/veneno, demônio fogo/gelo, elemental ar/raio, fera ar/gelo, monstro raio/fogo, morto-vivo trevas/veneno, planta terra/luz.',
  },
  {
    id: 'silent-hunter',
    nome: 'Caçador Silencioso',
    livro: 'natural-fantasy',
    classes: ['sharpshooter', 'rogue', 'weaponmaster'],
    skill: 'high-speed',
    resumo:
      'O ataque livre de Alta Velocidade com arco, lança ou arremesso causa 5 × NP de Alta Velocidade a mais. Quem você atacar com esses ataques não faz ataques livres até o fim do turno.',
  },
  {
    id: 'greater-chloromancy',
    nome: 'Cloromancia Maior',
    livro: 'natural-fantasy',
    classes: ['floralist'],
    resumo:
      'Uma vez por turno, quando uma magissemente sai do jardim, se ela tem efeito de "fim do turno", gasta 20 PM para reproduzir um desses efeitos (mesmo de outra seção). Com Influência Verdejante, os rituais também influenciam e controlam plantas soldado (sem criá-las).',
  },
  {
    id: 'power-nap',
    nome: 'Cochilo Poderoso',
    livro: 'natural-fantasy',
    classes: ['wayfarer', 'guardian', 'merchant'],
    resumo:
      'Em conflito, uma ação recupera 20 + metade do nível em PV e PM e todas as condições, mas o turno acaba, você não vê nem ouve e Defesa e Defesa Mágica viram 5, sem modificadores (Proteger ainda vale). Dura até o começo do seu próximo turno, até perder PV ou ser atingido por ataque ou feitiço ofensivo.',
  },
  {
    id: 'brawny-conjuration',
    nome: 'Conjuração Maromba',
    livro: 'natural-fantasy',
    classes: ['wayfarer', 'esper', 'fury', 'darkblade', 'chimerist'],
    resumo:
      'No teste de Magia de feitiço ou ritual, pode trocar um dos atributos por VIG. Se o teste de Precisão da arma equipada usa VIG, ela conta como arcana para poderes e efeitos que pedem arma arcana.',
  },
  {
    id: 'green-thumb',
    nome: 'Dedo Verde',
    livro: 'natural-fantasy',
    classes: ['floralist'],
    resumo:
      'Ao preencher seções do Relógio de Germinação, pode preencher 1 a mais ou 1 a menos (mínimo 0), uma vez, até o relógio esvaziar de novo. O dano das suas magissementes ignora Resistências.',
  },
  {
    id: 'precise-dosage',
    nome: 'Dosagem Precisa',
    livro: 'natural-fantasy',
    classes: ['loremaster', 'gourmet', 'tinkerer', 'merchant'],
    resumo:
      'Poções e iguarias que você cria e feitiços que você lança podem fazer as criaturas passarem do PV e PM máximos, até 150% deles. No fim da cena, o que passou do máximo volta ao máximo.',
  },
  {
    id: 'house-specialty',
    nome: 'Especialidade da Casa',
    livro: 'natural-fantasy',
    classes: ['gourmet'],
    resumo:
      'Ao pegar o poder, escolhe três sabores e três efeitos de uma lista (luz/trevas, furor, veneno, recuperações). Ao criar uma iguaria com exatamente 3 ingredientes, um de cada sabor escolhido, pode ignorar os efeitos normais e aplicar um, dois ou os três efeitos escolhidos.',
  },
  {
    id: 'valiant-strike',
    nome: 'Golpe Valente',
    livro: 'natural-fantasy',
    classes: ['commander', 'fury', 'guardian', 'pilot', 'weaponmaster'],
    resumo:
      'Com Quebra-Ossos num só alvo e escudo equipado, pode desafiar essa criatura até o fim do seu próximo turno: ela inclui você nos ataques e feitiços ofensivos. Uma vez por turno, o ataque livre com arma corpo a corpo de uma mão (ou espada ou adaga personalizada) causa 5 a mais nela.',
  },
  {
    id: 'side-by-side',
    nome: 'Lado a Lado',
    livro: 'natural-fantasy',
    classes: ['wayfarer'],
    skill: 'faithful-companion',
    resumo:
      'O companheiro causa 5 a mais de dano. Quando ele faz um teste, 1 Ponto de Fabula invoca um Traço dele para rolar de novo. Depois de uma ação dele no seu turno, vocês recuperam 10 PM cada ou o primeiro teste de um dos dois ganha um bônus igual ao NP de Companheiro Fiel.',
  },
  {
    id: 'chin-up',
    nome: 'Levanta a Cabeça!',
    livro: 'natural-fantasy',
    classes: ['esper', 'orator', 'chanter'],
    skill: 'my-trust-in-you',
    resumo:
      'Ao usar Confio em Você em outro personagem, ele escolhe um atributo e passa a tratar o dado dele como um tamanho maior (até d12) até o fim da cena ou até você usar o poder nele de novo.',
  },
  {
    id: 'purifying-moonlight',
    nome: 'Luar Purificador',
    livro: 'natural-fantasy',
    classes: ['entropist', 'spiritist'],
    resumo:
      'Com arma arcana, ao atingir criaturas com feitiço ofensivo e RA 8 ou mais, elas perdem os efeitos de feitiços com duração Cena. Ao lançar feitiço em aliados com arma arcana, escolhe uma condição: todos os alvos se recuperam dela.',
  },
  {
    id: 'inner-wellspring',
    nome: 'Manancial Interior',
    livro: 'natural-fantasy',
    classes: ['invoker'],
    resumo:
      'Ao pegar o poder e a cada descanso, escolhe um manancial (água, ar, fogo, raio ou terra) até o próximo descanso: ele conta como presente em toda cena, dá rituais de elementalismo desse elemento, Resistência ao tipo e deixa você trocar o tipo do seu dano pelo dele (ignorando Resistências).',
  },
  {
    id: 'manipulate-magic',
    nome: 'Manipular Magia',
    livro: 'natural-fantasy',
    classes: ['elementalist', 'entropist', 'invoker', 'symbolist'],
    skill: 'invocation',
    resumo:
      'Depois que um inimigo acerta ou erra você com feitiço ofensivo, se o teste de Magia dele foi par, faz uma invocação contra ele sem ação e sem PM (não "Praga", só nele, sem Invocações Conectadas).',
  },
  {
    id: 'wall-of-thorns',
    nome: 'Muralha de Espinhos',
    livro: 'natural-fantasy',
    classes: ['floralist', 'darkblade'],
    skill: 'chloromancy',
    resumo:
      'Resistente a dano de luz e veneno. Ao perder PV em crise com magissemente no jardim, pode preencher 1 seção do Relógio. Golpe das Sombras pode causar veneno (sem trocar o tipo), com 2 × seções preenchidas a mais.',
  },
  {
    id: 'words-of-wisdom',
    nome: 'Palavras de Sabedoria',
    livro: 'natural-fantasy',
    classes: ['commander', 'loremaster', 'orator'],
    resumo:
      'No teste de Apoio, se o líder te entende, usa AST + AST, AST + VON ou VON + VON. Ao ajudar o teste de outro no seu turno em conflito, 10 PM dão até dois benefícios: ele recupera 20 PM; livra-se de atordoado, enfurecido e abalado; faz ataque livre ou feitiço (até 20 PM) sem ação no fim do turno dele; preenche ou apaga 1 seção a mais num relógio.',
  },
  {
    id: 'power-of-the-five-wellsprings',
    nome: 'Poder dos Cinco Mananciais',
    livro: 'natural-fantasy',
    classes: ['invoker'],
    resumo:
      'Depois de invocar em conflito, você e um aliado tratam um atributo como um tamanho maior (até d12) até o fim da cena ou nova invocação: ar AST, terra à escolha, fogo DES, raio VIG, água VON.',
  },
  {
    id: 'for-a-better-future',
    nome: 'Por um Futuro Melhor',
    livro: 'natural-fantasy',
    classes: ['merchant'],
    skills: ['winds-of-commerce', 'true-treasure'],
    resumo:
      'Pode gastar Pontos de Comércio no lugar de Pontos de Fabula (menos para alterar a história). Ao receber 2 ou mais Pontos de Comércio, pode receber 1 e dar prosperidade (NP de Ventos do Comércio + NP de Verdadeiro Tesouro) a um assentamento a 1 dia de viagem. Prosperidade 10: custos em zênites pela metade; 15: descansa de graça e Viagem no máximo d8; 20: Pontos de Ultima de vilões custam o dobro.',
  },
  {
    id: 'auramancer-refraction',
    nome: 'Refração Auramante',
    livro: 'natural-fantasy',
    classes: ['arcanist', 'spiritist'],
    resumo:
      'Exige ter o feitiço Aura e/ou Barreira. Escolhe um tipo (ar, raio, terra, fogo, gelo, luz): quando um inimigo causa dano a criaturas sob sua Aura ou Barreira, o dano delas cai metade do seu nível de Espiritualista (ou nível ÷ 10, o maior) antes das afinidades, e você causa metade do seu nível desse tipo ao inimigo, uma vez até o começo do seu próximo turno.',
  },
  {
    id: 'all-you-can-eat',
    nome: 'Rodízio',
    livro: 'natural-fantasy',
    classes: ['gourmet'],
    resumo: 'Uma vez por cena, ao usar Culinária, combina quatro ingredientes numa iguaria.',
  },
  {
    id: 'fleeting-tranquility',
    nome: 'Tranquilidade Efêmera',
    livro: 'natural-fantasy',
    classes: ['dancer', 'esper', 'spiritist', 'rogue', 'symbolist'],
    resumo:
      'Alucinação e Torpor aplicam as duas condições a cada alvo. Em conflito, uma ação e até 20 PM: a cada 10 PM, um inimigo com 2 ou mais condições perde todas elas e metade do seu nível + 10 × (condições removidas) em PV; recupera 20 PM por inimigo que entrar em crise ou cair a 0 PV.',
  },
  // ---- Atlas Techno Fantasy (p. 170–177): as 18 Heroic Skills novas. Nomes em inglês incertos.
  {
    id: 'greater-acromorphosis',
    nome: 'Acromorfose Maior',
    livro: 'techno-fantasy',
    classes: ['mutant'],
    skill: 'acromorphosis',
    resumo:
      'Benefício conforme a categoria atual dos ataques desarmados. Adaga, arcana, arremesso e luta: a Defesa do alvo vale o dado atual de AST dele. Arco e espada: +5 de dano em ataques com 2 ou mais alvos. Arma de fogo e pesada: +5 de dano a construtos e a quem tem escudo ou armadura marcial. Lança e malho: +2 na Defesa e alcança criaturas voadoras. Com mais de uma categoria, vale tudo.',
  },
  {
    id: 'steel-witch',
    nome: 'Bruxa de Aço',
    livro: 'techno-fantasy',
    classes: ['pilot'],
    resumo:
      'Depois do primeiro feitiço do turno em conflito, pilotando o veículo pessoal, escolha: trocar um módulo ativo por um inativo; +5 de dano no próximo feitiço de dano da cena; ou +10 de PV recuperados por alvo no próximo feitiço de cura da cena.',
  },
  {
    id: 'slow-motion',
    nome: 'Câmera Lenta',
    livro: 'techno-fantasy',
    classes: ['entropist', 'rogue'],
    resumo:
      'Precisa de Esquiva e/ou Tempo Roubado. Bônus na Iniciativa igual ao NP de Esquiva + o NP de Tempo Roubado. Sem escudo nem armadura marcial: o dano sofrido cai o NP de Esquiva (antes das afinidades) e você causa dano a mais igual ao NP de Tempo Roubado.',
  },
  {
    id: 'psychic-field',
    nome: 'Campo Psíquico',
    livro: 'techno-fantasy',
    classes: ['esper'],
    resumo:
      'Dons do evento "quando você causa dano" também valem quando um aliado que ouça você causa dano. Com o dom Escudo Psíquico, você e os aliados que ouçam usam a Defesa e a Defesa Mágica dele.',
  },
  {
    id: 'mental-wave-discharge',
    nome: 'Descarga de Ondas Mentais',
    livro: 'techno-fantasy',
    classes: ['esper'],
    resumo:
      'Com o Relógio Mental preenchido, uma ação apaga todas as seções e causa 20 de dano físico a todos os inimigos da cena, ou 30 a um inimigo que veja (+10 no nível 20, +20 no 40).',
  },
  {
    id: 'greater-ecdysis',
    nome: 'Ecdise Maior',
    livro: 'techno-fantasy',
    classes: ['mutant'],
    resumo:
      'Ao usar Ecdise, pode também se livrar de todas as condições e/ou de todos os feitiços de duração "Cena" que o afetam.',
  },
  {
    id: 'decoy-lure',
    nome: 'Isca Chamariz',
    livro: 'techno-fantasy',
    classes: ['sharpshooter'],
    skill: 'hawkeye',
    resumo:
      'Ao usar Olhos de Águia (primeira opção), 10 PM criam uma isca com (metade do nível + NP de Olhos de Águia × 5) PV, que sofre no lugar de uma criatura escolhida ao acaso quando um inimigo causa dano. Se um inimigo a destrói, role 1d10: com resultado até 3 + NP de Olhos de Águia, um ataque livre com arma de fogo ou arco contra esse inimigo (+NP de Olhos de Águia na Precisão, ignora Imunidades e Resistências).',
  },
  {
    id: 'quantum-magicannon',
    nome: 'Magicanhão Quântico',
    livro: 'techno-fantasy',
    classes: ['tinkerer'],
    skill: 'gadgets',
    resumo:
      'Exige o benefício avançado de tecnomagia em Engenhocas. Ataques com o magicanhão causam +5 de dano. Sem outra arma, no ataque escolha: refazer o magicanhão de graça (sem PI) e atacar com ele; ou multi (3); ou dois ataques separados (regras de duas armas).',
  },
  {
    id: 'mimeoclepsis',
    nome: 'Mimeoclepse',
    livro: 'techno-fantasy',
    classes: ['mutant', 'chimerist'],
    skills: ['genoclepsis', 'spell-mimic'],
    resumo:
      'Ao usar Genoclepse num NPC cuja espécie você aprende feitiços com Imitação Mágica, o mestre revela todos os feitiços dele e você pode aprender um como feitiço de Quimerista.',
  },
  {
    id: 'nebulization',
    nome: 'Nebulização',
    livro: 'techno-fantasy',
    classes: ['tinkerer'],
    skill: 'gadgets',
    resumo:
      'Exige o benefício avançado de alquimia em Engenhocas. Ao criar uma poção, ganhe 1 Ponto de Nebulização (2 se for pela alquimia de Engenhocas, até 5; perde todos no fim da cena). Poções e fragmentos criados por você causam 2 × os pontos de dano a mais e curam 5 × os pontos de PV e PM a mais.',
  },
  {
    id: 'all-or-nothing',
    nome: 'Ou Vai ou Racha',
    livro: 'techno-fantasy',
    classes: ['fury', 'darkblade'],
    resumo:
      'Ao atacar com uma arma, declare antes do teste: a RA conta em dobro para o dano. Se o resultado for par, a arma mutável troca de forma (e não troca mais na cena) ou a arma sai para a mochila (não pode ser equipada até o fim da cena, mas a ação Equipamento sai de graça). Não vale em ataque desarmado, arma improvisada, módulo de arma nem escudos gêmeos.',
  },
  {
    id: 'stepping-on-toes',
    nome: 'Pisar no Calo',
    livro: 'techno-fantasy',
    classes: ['orator', 'chanter'],
    skill: 'condemn',
    resumo:
      'Com sucesso em Condenar contra um inimigo com um Traço que você conheça, você recupera metade do PM que ele perdeu e ele fica enfurecido. Contra criaturas enfurecidas, seus testes opostos, de Precisão e de Magia ofensivos têm sucesso crítico quando os dois dados são iguais.',
  },
  {
    id: 'dynamic-synchronization',
    nome: 'Sincronização Dinâmica',
    livro: 'techno-fantasy',
    classes: ['pilot'],
    resumo:
      'No início do turno, pilotando o veículo pessoal, sincronize com outro PJ pilotando o dele ou passageiro do seu: vocês podem usar os dados atuais um do outro, causam dano a mais igual à soma da força dos Laços de um com o outro, podem atacar livremente com um módulo do veículo do outro e o outro pode jogar o turno logo depois do seu. Dura até o fim da cena.',
  },
  {
    id: 'explosive-overload',
    nome: 'Sobrecarga Explosiva',
    livro: 'techno-fantasy',
    classes: ['pilot'],
    skill: 'technological-compression',
    resumo:
      'Escolha fogo, gelo, luz, raio ou trevas. Ao cair a 0 PV pela primeira vez na cena pilotando, fique com 1 PV: você e os passageiros saem, o veículo some do mundo e você causa o seu valor de crise de dano do tipo escolhido a uma criatura que veja. O próximo uso de Compressão Tecnológica custa 1 Ponto de Fabula a mais.',
  },
  {
    id: 'arcane-soldier',
    nome: 'Soldado Arcano',
    livro: 'techno-fantasy',
    classes: ['sharpshooter', 'elementalist', 'weaponmaster'],
    resumo:
      'Exige conhecer 2 feitiços ofensivos. Uma ação: ataque livre contra um único inimigo (se acertar, RA 0 no dano) e, depois, a ação Feitiço de graça: feitiço ofensivo de até 20 PM, só contra esse inimigo, pagando PM e fazendo o teste de Magia (RA 0 no dano).',
  },
  {
    id: 'broken-dream',
    nome: 'Sonho Partido',
    livro: 'techno-fantasy',
    classes: ['esper', 'darkblade'],
    resumo:
      'Quando um ataque de Golpe das Sombras com espada acerta, cada criatura atingida perde PM igual ao número rolado no dado de VIG. Se for 8 ou mais, escolha uma atingida que seja o seu foco ou com quem tenha Laço: ela faz uma ação a menos no próximo turno.',
  },
  {
    id: 'greater-theriomorphosis',
    nome: 'Teriomorfose Maior',
    livro: 'techno-fantasy',
    classes: ['mutant'],
    resumo:
      'Ao usar Teriomorfose no seu turno em conflito (sem ser por Genoclepse), manifeste até três terioformas em vez de duas e faça uma ação adicional (que não pode ser Teriomorfose).',
  },
  {
    id: 'rapid-sweep',
    nome: 'Varredura Rápida',
    livro: 'techno-fantasy',
    classes: ['loremaster'],
    resumo:
      'Na ação Estudo em conflito, examine as fichas de todos os inimigos que veja, com um único teste aberto (AST + AST) aplicado a cada um. Esse teste não ativa Lampejo de Saber.',
  },
]

const POR_ID = new Map(HEROICAS.map((h) => [h.id, h]))

/** A Heroic Skill do catálogo pelo id gravado no `data`. */
export const heroicaDoCatalogo = (id: string | null) => (id ? POR_ID.get(id) : undefined)
