const USO_DAS_MEDIDAS =
  'Com o PV na metade do máximo ou menos, o personagem está em crise. Digite um número e use os botões para tirar ou devolver.'

/** Os textos dos "i", para quem nunca jogou Fabula Ultima (resumos nossos, não o texto do livro). */
export const DICAS = {
  traits:
    'Quem é o personagem em poucas palavras. Pronomes é texto livre, como na ficha oficial. Identidade é uma frase curta sobre ele; Tema, o sentimento ou ideal que o move; Origem, de onde veio. Gastar 1 Ponto de Fabula invocando um Traço deixa rolar de novo os dados de um teste.',
  nivel:
    'O personagem começa no nível 5 e vai até o 50. No fim de cada sessão, cada PJ ganha 5 EXP, mais os Pontos de Fabula que o grupo gastou na sessão divididos pelo número de PJs, mais os Pontos de Ultima que os vilões gastaram. Com 10 EXP ou mais, perde 10 e sobe um nível (um por sessão). Cada nível soma 1 no PV e no PM máximos. A ficha não faz essa conta: some à mão.',
  atributos:
    'Destreza, Astúcia, Vigor e Vontade, cada um com um dado de d6 a d12. O dado base é o da ficha; o atual é o base menos um tamanho por condição, nunca abaixo de d6. Um teste rola dois dados de atributo (podem ser o mesmo).',
  checks:
    'Um teste rola dois dados de atributo e soma os modificadores; passa com resultado igual ou maior que o nível de dificuldade (ND), que o mestre diz. Rolagem alta (RA) é o maior dos dois dados. Dois dados iguais, de 6 para cima: sucesso crítico. Dois 1: falha crítica, e o personagem ganha 1 Ponto de Fabula.',
  status:
    'Cada condição baixa um ou dois atributos em um tamanho de dado. Condições diferentes no mesmo atributo somam; a mesma condição duas vezes não faz nada. Condições não mudam PV e PM máximos. Quem é imune a uma condição não sofre o efeito dela.',
  medidas: `PV máximo: nível + 5 × o dado base de VIG. PM máximo: nível + 5 × o dado base de VON. PI máximo: 6. ${USO_DAS_MEDIDAS}`,
  /** Vem depois da conta com os números da ficha (`DicaDasMedidas`). */
  medidasUso: USO_DAS_MEDIDAS,
  conflito:
    'O que acontece no conflito. "Tomar dano" aplica a afinidade do tipo de dano: Vulnerável perde o dobro, Resistente a metade, Imune nada e Absorção recupera o PV. Guarda deixa Resistente a todo dano até o começo do seu próximo turno. Com 0 PV, escolha: rendição (fica inconsciente até a próxima cena e ganha 2 Pontos de Fabula) ou sacrifício (dá a vida num feito heroico). Descansar recupera todo o PV, o PM e as condições.',
  acoes: 'O que dá para fazer no seu turno (uma ação, em geral). Mover-se e falar não gastam ação.',
  defesas:
    'Defesa é o tamanho do dado atual de DES e Defesa Mágica, o de AST: um ataque ou feitiço precisa de um resultado igual ou maior para acertar. Iniciativa começa em 0 e muda com armadura, escudo e poderes.',
  fabula:
    'Pontos para mudar a sorte. Começa com 3. Ganha: +1 se começar a sessão sem nenhum, +1 em cada falha crítica, +1 quando um vilão entra em cena e +2 ao se render (rendição). Usa: invocar um Traço (rolar de novo), invocar um Laço (somar a força dele, um por teste) ou alterar a história, com a permissão de quem criou o elemento.',
  bonds:
    'Laços com pessoas, grupos ou ideais, até 6. Cada um tem até três emoções, uma de cada par. A força do Laço é o número de emoções, e é o que soma no teste quando você o invoca.',
  classes:
    'O personagem divide os níveis entre classes (duas ou três no começo, nunca mais de três não dominadas). Cada nível numa classe dá um poder: novo ou +1 NP num que acumula, até o limite. A primeira vez numa classe dá os benefícios iniciais. No nível 10 a classe é dominada e dá um poder heroico. Toque no "i" de cada poder para ver o que ele faz.',
  equipamento:
    'Duas mãos (uma arma de duas mãos ocupa as duas; escudo vai na mão secundária), armadura e acessório. O resto fica na mochila e não vale até ser equipado. Armadura e escudo mudam Defesa, Defesa Mágica e Iniciativa. Item marcial só com uma classe que libera. Comprar desconta os zênites; vender devolve metade do preço.',
  ataques:
    'Atacar rola o teste de Precisão da arma (os dois atributos dela) contra a Defesa do alvo: escolha um alvo que o mestre pôs na bandeja ou digite a Defesa. Se acertar, o dano é a rolagem alta (RA) mais o número da arma. Mão vazia ataca com Ataque desarmado.',
  inventario:
    'Pontos de Inventário (PI) viram um item na hora: Elixir, Remédio, Tônico, Fragmento elemental ou Barraca Mágica. O item é usado logo, não dá para guardar. Na própria ficha o efeito já entra; em outra criatura, aplique na ficha dela. Recarregar custa 10 zênites por PI, numa vila.',
  feiticos:
    'Magia Elemental, Magia Entrópica e Magia Espiritual ensinam um feitiço da classe por NP (Feitiços Extras dá mais dois de uma lista). Lançar desconta o PM; "× alvo" custa por alvo. O feitiço ofensivo rola o teste de Magia (AST + VON) contra a Defesa Mágica: um teste só para todos os alvos, e cada um com Defesa Mágica igual ou menor é atingido. O dano é a rolagem alta (RA) mais o número do feitiço. O não ofensivo funciona sem rolar.',
  rituais:
    'Magia lenta e flexível para um problema da cena (o mestre decide se cabe). A potência dá o PM e a dificuldade; a área multiplica o PM. Um ingrediente raro corta o PM pela metade. Num conflito, o ritual precisa antes de um relógio (ação Objetivo).',
  arcanos:
    'O Arcanista vincula Arcanos à alma e invoca um por vez (uma ação, 40 PM). Fundido, ganha os benefícios do Arcano até dispensá-lo; dispensar por vontade própria (no seu turno, sem gastar ação) dispara o efeito de dispensar. Fim de cena, desmaio ou sair de cena dispensam sem o efeito.',
  estudar:
    'Estudar (p. 70 e 319): um teste de AST + AST num NPC em cena. 7+ mostra posto, espécie, PV e PM; 10+ Traços, atributos, defesas e afinidades; 13+ ataques e feitiços básicos.',
  npc: 'O NPC simplificado (livro, p. 302–303): nível, espécie, posto, atributos, ataques, feitiços e poderes. PV, PM, Defesa e Iniciativa saem das contas do livro.',
  tracosDoNpc:
    'Quatro Traços para o Vilão evocar (1 Ponto de Ultima cada) e as escolhas da espécie (p. 304–305).',
  vilao:
    'Vilão menor, maior ou supremo tem 5, 10 ou 15 Pontos de Ultima, que não recarregam (p. 101). Sem pontos, volta a ser NPC comum até o mestre escalonar (p. 102).',
  acoesDoNpc:
    'Rola o teste de Precisão do ataque ou o teste de Magia do feitiço com o dado de atributo do NPC. O feitiço gasta o PM.',
  clocks:
    'Os relógios da campanha: cada seção é um passo rumo a um objetivo ou a um perigo. O mestre cria e preenche (um teste pode encher uma ou mais seções); todos veem mudar na hora.',
  atlas:
    'Do Atlas High Fantasy. As Danças do Dançarino, os Símbolos do Simbolista e os Versos (volume, escala e tom) do Virtuoso aparecem aqui quando a ficha tem esses poderes, com o limite do NP. A Peculiaridade e o Poder Zero com o Relógio Zero só aparecem se o mestre ligar a regra em Regras da mesa. A ficha guarda e lembra; os efeitos se aplicam à mão (só as afinidades e imunidades de quatro Peculiaridades entram nas contas).',
  natural:
    'Do Atlas Natural Fantasy. O Jardim do Floralista (a magissemente plantada e o Relógio de Germinação), as Receitas do Gourmet (ingredientes, sabores e combinações), as Invocações do Invocador (os mananciais da cena) e os Pontos de Comércio do Mercador. Cada parte só aparece com a classe.',
  acampamento:
    'Atividades de Acampamento (regra opcional do Atlas Natural Fantasy): cada PJ conhece duas atividades e faz uma por descanso. Os benefícios ficam ativos até o próximo descanso; um aliado pode receber o benefício direto na ficha dele.',
  techno:
    'Do Atlas Techno Fantasy. Os Dons Psíquicos do Esper (com o Relógio Mental), as terioformas do Mutante (manifestar, estender e encerrar) e o Veículo Pessoal do Piloto. Cada parte só aparece com a classe.',
  tecnosferas:
    'Tecnosferas (regra opcional do Atlas Techno Fantasy, ligada pelo mestre em Regras da mesa). Mnemosferas guardam poderes de classe; hoplosferas dão efeitos a armas e armaduras. Encaixe-as nos itens equipados (ou integre mnemosferas ao personagem, conforme o modo da mesa).',
  materiais:
    'Materiais e fabricação (regra opcional do Atlas Natural Fantasy). Materiais são itens de uso único de 500 a 3.000 zênites: compre pelo valor cheio, venda por metade e use o valor total em projetos e na fabricação. O mestre guarda um estoque da campanha e passa materiais para a ficha. Fabricar um item raro pede um artesão NPC, um artefato ou um PJ inventor ou com ofício, e o mestre aprova o pedido.',
  projects:
    'Invenções do Inventor (outros PJs ajudam). O custo em materiais é a potência (100, 200, 400 ou 800 zênites) × a área (1 a 4) × o uso (consumível 1, permanente 5); um defeito terrível corta 25%. Potência média ou maior pede um ingrediente que não se compra. Para concluir, junte progresso igual a um centésimo do custo: no fim de cada dia, +1 por PJ que trabalhou e +1 a mais por PJ com Inventor; ajudantes contratados dão +1 cada.',
  anotacoes: 'Nomes, lugares, pistas e o que quiser lembrar na próxima sessão.',
} as const
