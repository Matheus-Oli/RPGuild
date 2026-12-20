/** Os textos dos "i", para quem nunca jogou Fabula Ultima (resumos nossos, não o texto do livro). */
export const DICAS = {
  traits:
    'Quem é o personagem em poucas palavras. Pronomes é texto livre, como na ficha oficial. Identity é uma frase curta sobre ele; Theme, o sentimento ou ideal que o move; Origin, de onde veio. Gastar 1 Fabula Point invocando um Trait deixa rolar de novo os dados de um Check.',
  nivel:
    'O personagem começa no nível 5 e vai até o 50. No fim de cada sessão, cada PJ ganha 5 XP, mais os Fabula Points que o grupo gastou na sessão divididos pelo número de PJs, mais os Ultima Points que os Villains gastaram. Com 10 XP ou mais, perde 10 e sobe um nível (um por sessão). Cada nível soma 1 no HP e no MP máximos. A ficha não faz essa conta: some à mão.',
  atributos:
    'Dexterity, Insight, Might e Willpower, cada um com um dado de d6 a d12. O dado base é o da ficha; o atual é o base menos um tamanho por status, nunca abaixo de d6. Um Check rola dois dados de atributo (podem ser o mesmo).',
  checks:
    'Um Check rola dois dados de atributo e soma os modificadores; passa com resultado igual ou maior que a Difficulty Level (DL), que o mestre diz. High Roll (HR) é o maior dos dois dados. Dois dados iguais, de 6 para cima: Critical Success. Dois 1: Fumble, e o personagem ganha 1 Fabula Point.',
  status:
    'Cada status baixa um ou dois atributos em um tamanho de dado. Status diferentes no mesmo atributo somam; o mesmo status duas vezes não faz nada. Status não mudam HP e MP máximos. Quem é imune a um status não sofre o efeito dele.',
  medidas:
    'HP máximo: nível + 5 × o dado base de MIG. MP máximo: nível + 5 × o dado base de WLP. IP máximo: 6. Com o HP na metade do máximo ou menos, o personagem está em Crisis. Digite um número e use os botões para tirar ou devolver.',
  conflito:
    'O que acontece no conflito. "Tomar dano" aplica a afinidade do tipo de dano: Vulnerable perde o dobro, Resistant a metade, Immune nada e Absorb recupera o HP. Guard deixa Resistant a todo dano até o começo do seu próximo turno. Com 0 HP, escolha: Surrender (fica inconsciente até a próxima cena e ganha 2 Fabula Points) ou Sacrifice (dá a vida num feito heroico). Descansar recupera todo o HP, o MP e os status.',
  acoes: 'O que dá para fazer no seu turno (uma ação, em geral). Mover-se e falar não gastam ação.',
  defesas:
    'Defense é o tamanho do dado atual de DEX e Magic Defense, o de INS: um ataque ou feitiço precisa de um resultado igual ou maior para acertar. Initiative começa em 0 e muda com armadura, escudo e Skills.',
  fabula:
    'Pontos para mudar a sorte. Começa com 3. Ganha: +1 se começar a sessão sem nenhum, +1 em cada Fumble, +1 quando um Villain entra em cena e +2 ao se render (Surrender). Usa: invocar um Trait (rolar de novo), invocar um Bond (somar a força dele, um por Check) ou alterar a história, com a permissão de quem criou o elemento.',
  bonds:
    'Laços com pessoas, grupos ou ideais, até 6. Cada um tem até três emoções, uma de cada par. A força do Bond é o número de emoções, e é o que soma no Check quando você o invoca.',
  classes:
    'O personagem divide os níveis entre classes (duas ou três no começo, nunca mais de três não dominadas). Cada nível numa classe dá uma Skill: nova ou +1 SL numa que acumula, até o limite. A primeira vez numa classe dá os Free Benefits. No nível 10 a classe é dominada e dá uma Heroic Skill. Toque no "i" de cada Skill para ver o que ela faz.',
  equipamento:
    'Duas mãos (uma arma de duas mãos ocupa as duas; escudo vai na mão secundária), armadura e acessório. O resto fica na mochila e não vale até ser equipado. Armadura e escudo mudam Defense, Magic Defense e Initiative. Item marcial só com uma classe que libera. Comprar desconta o zenit; vender devolve metade do preço.',
  ataques:
    'Atacar rola o Accuracy Check da arma (os dois atributos dela) contra a Defense do alvo: escolha um alvo que o mestre pôs na bandeja ou digite a Defense. Se acertar, o dano é o High Roll (HR) mais o número da arma. Mão vazia ataca com Unarmed Strike.',
  inventario:
    'Inventory Points (IP) viram um item na hora: Elixir, Remedy, Tonic, Elemental Shard ou Magic Tent. O item é usado logo, não dá para guardar. Na própria ficha o efeito já entra; em outra criatura, aplique na ficha dela. Recarregar custa 10 zenit por IP, numa vila.',
  feiticos:
    'Elemental Magic, Entropic Magic e Spiritual Magic ensinam um feitiço da classe por SL (Extra Spells dá mais dois de uma lista). Lançar desconta o MP; "× alvo" custa por alvo. O feitiço ofensivo rola o Magic Check (INS + WLP) contra a Magic Defense: um Check só para todos os alvos, e cada um com Magic Defense igual ou menor é atingido. O dano é o High Roll (HR) mais o número do feitiço. O não ofensivo funciona sem rolar.',
  rituais:
    'Magia lenta e flexível para um problema da cena (o mestre decide se cabe). A potência dá o MP e a Difficulty; a área multiplica o MP. Um ingrediente raro corta o MP pela metade. Num conflito, o Ritual precisa antes de um Clock (ação Objective).',
  arcanos:
    'O Arcanist vincula Arcanos à alma e invoca um por vez (uma ação, 40 MP). Fundido, ganha os benefícios do Arcano até dispensá-lo; dispensar por vontade própria (no seu turno, sem gastar ação) dispara o efeito de dispensar. Fim de cena, desmaio ou sair de cena dispensam sem o efeito.',
  estudar:
    'Estudar (p. 70 e 319): um Check de INS + INS num NPC em cena. 7+ mostra posto, espécie, PV e PM; 10+ Traços, atributos, defesas e afinidades; 13+ ataques e feitiços básicos.',
  npc: 'O NPC simplificado (livro, p. 302–303): nível, espécie, posto, atributos, ataques, feitiços e poderes. PV, PM, Defense e Initiative saem das contas do livro.',
  tracosDoNpc:
    'Quatro Traços para o Vilão evocar (1 Ponto de Ultima cada) e as escolhas da espécie (p. 304–305).',
  vilao:
    'Vilão menor, maior ou supremo tem 5, 10 ou 15 Pontos de Ultima, que não recarregam (p. 101). Sem pontos, volta a ser NPC comum até o mestre escalonar (p. 102).',
  acoesDoNpc:
    'Rola o Accuracy Check do ataque ou o Magic Check do feitiço com o dado de atributo do NPC. O feitiço gasta o PM.',
  clocks:
    'Os relógios da campanha: cada seção é um passo rumo a um objetivo ou a um perigo. O mestre cria e preenche (um Check pode encher uma ou mais seções); todos veem mudar na hora.',
  atlas:
    'Do Atlas High Fantasy. As Danças do Dancer, os Símbolos do Symbolist e os Versos (volume, escala e tom) do Chanter aparecem aqui quando a ficha tem essas Skills, com o limite do SL. A Peculiaridade (Quirk) e o Poder Zero com o Relógio Zero só aparecem se o mestre ligar a regra em Regras da mesa. A ficha guarda e lembra; os efeitos se aplicam à mão (só as afinidades e imunidades de quatro Peculiaridades entram nas contas).',
  natural:
    'Do Atlas Natural Fantasy. O Jardim do Floralist (a magissemente plantada e o Relógio de Germinação), as Receitas do Gourmet (ingredientes, sabores e combinações), as Invocações do Invoker (os mananciais da cena) e os Pontos de Comércio do Merchant. Cada parte só aparece com a classe.',
  acampamento:
    'Atividades de Acampamento (regra opcional do Atlas Natural Fantasy): cada PJ conhece duas atividades e faz uma por descanso. Os benefícios ficam ativos até o próximo descanso; um aliado pode receber o benefício direto na ficha dele.',
  techno:
    'Do Atlas Techno Fantasy. Os Dons Psíquicos do Esper (com o Relógio Mental), as terioformas do Mutant (manifestar, estender e encerrar) e o Veículo Pessoal do Pilot. Cada parte só aparece com a classe.',
  tecnosferas:
    'Tecnosferas (regra opcional do Atlas Techno Fantasy, ligada pelo mestre em Regras da mesa). Mnemosferas guardam poderes de classe; hoplosferas dão efeitos a armas e armaduras. Encaixe-as nos itens equipados (ou integre mnemosferas ao personagem, conforme o modo da mesa).',
  materiais:
    'Materiais e fabricação (regra opcional do Atlas Natural Fantasy). Materiais são itens de uso único de 500 a 3.000 zenit: compre pelo valor cheio, venda por metade e use o valor total em Projects e na fabricação. O mestre guarda um estoque da campanha e passa materiais para a ficha. Fabricar um item raro pede um artesão NPC, um artefato ou um PJ inventor ou com ofício, e o mestre aprova o pedido.',
  projects:
    'Invenções do Tinkerer (outros PJs ajudam). O custo em materiais é a potência (100, 200, 400 ou 800 zenit) × a área (1 a 4) × o uso (consumível 1, permanente 5); um defeito terrível corta 25%. Potência média ou maior pede um ingrediente que não se compra. Para concluir, junte progresso igual a um centésimo do custo: no fim de cada dia, +1 por PJ que trabalhou e +1 a mais por PJ com Tinkerer; ajudantes contratados dão +1 cada.',
  anotacoes: 'Nomes, lugares, pistas e o que quiser lembrar na próxima sessão.',
} as const
