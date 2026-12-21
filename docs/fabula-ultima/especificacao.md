# Fabula Ultima no RPGuild

Especificação viva do sistema. Cada passo atualiza a seção dele e a tabela de andamento.
Branch: `feature/fabula-ultima` (saiu da `main` em 15/12/2026). Commits a cada avanço; PR para a `main` só no fim.

## Decisões

| Assunto      | Decisão                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sistema      | Fabula Ultima. Slug `fu` (novo em `game_systems`, id 6), ativado na migration `FabulaUltimaAtivo`.                                                              |
| Nome na tela | "Fabula Ultima".                                                                                                                                                |
| Escopo       | Livro básico + os três Atlas (High Fantasy, Techno Fantasy, Natural Fantasy).                                                                                   |
| Idioma       | Tudo em português na tela, com os termos da edição da Jambô (pedido do Matheus, 20/12/2026). Em inglês, só o código e os `id` do `data`.                        |
| Fontes       | Os PDFs são da edição brasileira (Jambô). O glossário (`glossario.md`) liga cada termo do livro ao `id` em inglês do código.                                    |
| Licença      | Fabula Ultima Third-Party Tabletop License 1.0 (ver "Conteúdo e licença").                                                                                      |
| Motor        | Igual ao D&D e ao CoC: as contas ficam no front (`web/src/features/fichas/sistemas/fu/`); o servidor só sorteia os dados.                                       |
| Listas       | Classes, Skills, equipamento e feitiços ficam no front (TypeScript), sem catálogo no back, como no CoC.                                                         |
| Tema         | Nenhum: visual padrão do site.                                                                                                                                  |
| Seletores    | Nunca `<select>` nativo; seletor novo usa o componente `Escolha`.                                                                                               |
| Avisos       | Em `/creditos`, em inglês: não afiliação com Need Games e Rooster Games, "requer o Fabula Ultima Core Rulebook" e link da licença. Sem aviso de conteúdo de IA. |
| Inclusões    | Veículos, fabricação (Projects e materiais), bestiário pronto e Clocks compartilhados entram no escopo (pedido do Matheus, 15/12/2026).                         |

## Escopo

**Entra:** tudo o que a ficha, a mesa e o mestre usam do livro básico (atributos, status, HP/MP/IP, Defense, Magic
Defense, Initiative, Checks, níveis, as 15 classes com Skills e Heroic Skills, equipamento básico, Rare Items, feitiços e
Rituals, Fabula Points, Ultima Points, Bonds, Identity/Theme/Origin, Clocks compartilhados, Projects, transporte, NPCs,
Villains e o bestiário do capítulo 5) e as opções dos Atlas:

- **High Fantasy:** as classes novas (Chanter, Commander, Dancer, Symbolist), Heroic Skills novas, Custom Weapons,
  Quirks, Zero Powers e Rare Items.
- **Natural Fantasy:** as classes novas (Floralist, Gourmet, Invoker, Merchant), Heroic Skills novas, Custom Weapons,
  Quirks, Camp Activities, materiais e fabricação (com o gerador de materiais) e Rare Items.
- **Techno Fantasy:** as classes novas (Esper, Mutant, Pilot), Heroic Skills novas, Custom Weapons, Quirks,
  Technospheres, batalhas em escala de veículo, Veículo de Grupo e Rare Items.

Nomes em inglês dos Atlas: ver `glossario.md` (alguns estão marcados como incertos).

**Fica fora:** cenários, locais e facções dos Atlas (capítulo "O Mundo"), Artefatos, regras de jornadas, perigos,
descobertas e masmorras, e qualquer texto copiado dos Atlas. Os vilões prontos dos Atlas (capítulo "Antagonistas") e os
Exemplos de Chefes do livro ficam a confirmar no passo do bestiário.

## Conteúdo e licença

Fonte: [Fabula Ultima Third-Party Tabletop License 1.0](https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf)
(Need Games e Rooster Games). O RPGuild é uma obra "Compatible with" (depende das regras oficiais para ser usada).

### O que a licença diz (resumo)

- **Seção 1:** nome, arte, texto e identidade visual do Fabula Ultima são material reservado; só dá para reproduzir o
  que a seção 3 libera. Citar o Fabula Ultima ("Compatible with Fabula Ultima") é permitido. A licença acaba sozinha
  se alguma cláusula for descumprida.
- **Seção 3** (citação exata):

  > "Your Work may include additions/modifications to the Fabula Ultima rules (e.g. new Classes, Heroic Skills, NPCs,
  > etc.) as well as rules for anything not expressly covered by the official rules. You may reference the Fabula
  > Ultima rules, text, and mechanics (from the Core Rulebook or any official publication by NDG and EG) in your Work,
  > including using the exact same terminology and full extended entries and descriptions for what concerns: (i)
  > Basic Weapons, (ii) Basic Armor and Shields, (iii) default Inventory items, (iv) the rules and mechanics (e.g.
  > Class Skills) of each Class, (v) Heroic Skills, (vi) Rare Item Qualities, (vii) NPC Spells, as long as You do not
  > use them in the Work title. Your Work may also include, although this is not recommended, page references to
  > official Fabula Ultima rules and other Fabula Ultima official publications."

- **Seção 4:** o logo "Fabula Ultima Mod" pode ser usado; não é obrigatório (não vamos usar).
- **Seção 5:** a identidade visual é reservada; o guia de estilo é só referência (não vamos imitar).
- **Seção 6** (citação exata):

  > "You must include a notice on your Work, on your website or advertising material associated therewith, stating
  > that your Work is not endorsed or sponsored in any way by NDG or EG (e.g. "[Your Work] is an independent
  > production by [Author or Publisher] and is not affiliated with Need Games or Rooster Games. It is published under
  > the Fabula Ultima Third-Party Tabletop License 1.0. Fabula Ultima is a roleplaying game created by Emanuele
  > Galletto and published by Need Games. Fabula Ultima is © Need Games and Rooster Games." If your Work is
  > compatible with Fabula Ultima, You must state that your Work requires the Fabula Ultima official rules (e.g.
  > "[Your Work] requires the Fabula Ultima Core Rulebook". You must also include a notice on your Work if it contains
  > any kind of AI-generated content (e.g. text, art, videos, etc.). You must also include a copy or a working link of
  > this Fabula Ultima Third-Party License with each Work you create under this license."

- **Seção 7:** a obra não pode incluir, se associar a ou ser endossada por outras marcas preexistentes.
- **Seção 8:** o título da obra não pode ter "Fabula" nem "Fabula Ultima" (o nome "RPGuild" não tem).

### Como aplicamos

- **Livro básico, itens da seção 3:** Basic Weapons, Basic Armor and Shields, itens de inventário padrão, regras e
  Skills das classes, Heroic Skills, Rare Item Qualities e NPC Spells podem usar o texto e a terminologia exatos. Como
  nossa fonte é a tradução brasileira, os textos de dica são resumos nossos em português; o texto exato em inglês só
  entra se o Matheus trouxer a fonte em inglês.
- **O resto do livro básico** (regras gerais, bestiário): regras, números e nomes, com explicações em palavras nossas.
- **Atlas:** só nomes, números e custos, com resumos escritos com palavras próprias (como no CoC).
- Jogador e mestre podem colar qualquer texto nas próprias fichas: isso fica com eles, não nas listas.
- **`/creditos`** (passo final): o aviso da seção 6 em inglês, "requires the Fabula Ultima Core Rulebook" e o link
  da licença. Sem o aviso de conteúdo de IA (decisão do Matheus).

## Regras centrais que o motor vai cobrir

Conferidas no livro básico da Jambô (as páginas são as do livro). Em dúvida, vale o livro.

### Atributos e status (p. 36, 94, 162)

- Quatro atributos: **Dexterity (DEX)**, **Insight (INS)**, **Might (MIG)** e **Willpower (WLP)**, cada um com um
  dado de d6 a d12. Na criação, um dos três perfis: Jack of All Trades (d8, d8, d8, d8), Average (d10, d8, d8, d6) ou
  Specialized (d10, d10, d6, d6).
- O dado **base** fica na ficha; o **atual** é o base menos os status: **Slow** (DEX), **Dazed** (INS), **Weak**
  (MIG), **Shaken** (WLP), **Enraged** (DEX e INS) e **Poisoned** (MIG e WLP). Cada status baixa um tamanho; status
  diferentes no mesmo atributo somam; o mesmo status duas vezes não faz nada; nunca abaixo de d6.
- Só ao chegar nos níveis 20 e 40 um atributo base sobe um tamanho (até d12). É a única forma de subir atributo.

### HP, MP, IP, Defense e Initiative (p. 37, 104, 163–164)

- **HP** máximo = nível do personagem + 5 × o dado **base** de MIG + bônus (classes, Skills, equipamento).
  **Crisis** = metade do HP máximo, para baixo. Status nunca mudam HP e MP máximos.
- **MP** máximo = nível do personagem + 5 × o dado **base** de WLP + bônus.
- **IP** máximo = 6 + bônus. Itens padrão: Elixir (3 IP, 50 MP), Remedy (3 IP, 50 HP), Tonic (2 IP, cura todos os
  status), Elemental Shard (2 IP, 10 de dano de air, bolt, earth, fire ou ice), Magic Tent (4 IP, descanso nos ermos).
  Recuperar IP custa 10 zenit por ponto; IP não passa entre personagens.
- **Defense** = o tamanho do dado **atual** de DEX; **Magic Defense** = o do dado **atual** de INS; os dois mudam com
  armadura e escudo (algumas armaduras dão Defense fixa).
- **Initiative:** modificador 0, mudado pela armadura (e escudo e Skills). No começo do conflito os PJs fazem um
  Group Check de DEX + INS; a Difficulty do líder é a maior Initiative entre os adversários; os apoios rolam contra
  10; todos somam o modificador de Initiative. Líder passou: o lado dos PJs começa cada rodada.

### Checks (p. 38–51)

- Um **Check** rola sempre **dois dados** de atributo (podem ser o mesmo: MIG + MIG) e soma modificadores; passa com
  resultado maior ou igual à **Difficulty Level** (7 fácil, 10 normal, 13 difícil, 16 muito difícil; na dúvida, 10).
- **High Roll (HR):** o maior dos dois dados; usado no dano dos ataques e no efeito dos feitiços.
- **Critical Success:** os dois dados com o mesmo número, 6 ou mais: sucesso automático e uma **Opportunity**.
- **Fumble:** os dois dados em 1: falha automática, a oposição ganha uma Opportunity e o PJ ganha 1 Fabula Point.
- **Opposed Check:** todos rolam o mesmo Check, sem Difficulty; vence o maior. Fumble conta como o menor resultado
  possível e Critical como o maior; empate repete.
- **Open Check:** sem Difficulty; o resultado (7+, 10+, 13+, 16+) diz o quão bem foi.
- **Group Check:** um líder; cada apoio faz um Support Check igual ao do líder contra 10 (Critical e Fumble do apoio
  não dão Opportunity); cada apoio que passa dá +1 ao líder, e soma-se a maior força de Bond entre os apoios que
  passaram e o líder.
- **Modificadores situacionais:** +2 ou −2, à escolha do mestre.
- **Accuracy Check** (ataque, fórmula da arma) contra Defense e **Magic Check** (feitiço ofensivo ou Ritual) contra
  Magic Defense; dano = HR + o dano da arma ou do feitiço.
- **Invocar um Trait** (Identity, Theme ou Origin): 1 Fabula Point para rolar de novo um ou os dois dados; pode repetir,
  pagando de novo a cada vez. Não depois de um Fumble.
- **Invocar um Bond:** 1 Fabula Point para somar a força do Bond ao resultado, uma vez por Check.
- **Opportunities:** a lista do livro (p. 41): status, descobrir Vulnerabilidade, criar ou reforçar Bond, avançar
  Clock em duas seções, +4 no próximo Check etc.
- Regras opcionais do livro: Success at a Cost, invocar falhas, escolha compartilhada de atributo.

### Dano e afinidades (p. 92)

- Tipos: physical, air, bolt, dark, earth, fire, ice, light, poison.
- Afinidades: Vulnerable (dano em dobro), Resistant (metade), Immune (zero), Absorb (cura o dano). Vulnerable e
  Resistant juntos se anulam; Immune vence os dois; Absorb vence todas.

### Níveis, classes e Skills (p. 35–36, 160–161, 226–228)

- O PJ começa no nível 5, com os cinco níveis divididos entre **duas ou três classes**; vai até o nível 50.
- **XP:** com 10 ou mais ao fim da sessão, gasta 10 para subir um nível (só um nível por sessão).
- Cada nível: +1 HP e MP máximos (já está no "nível" das fórmulas), pode trocar Identity e Theme e põe um nível numa
  classe.
- Cada classe tem **cinco Skills**; cada nível de classe dá uma Skill (nova ou um nível a mais numa Skill que acumula,
  marcada com o limite, ex.: até 5 vezes). **SL** = quantas vezes a Skill foi escolhida.
- Ao pegar uma classe nova: os **Free Benefits** (HP, MP ou IP a mais, equipar itens marciais, Rituals), que somam
  entre classes.
- **Mastery:** no 10º nível de uma classe ela é dominada e dá uma **Heroic Skill** à escolha (além da Skill do nível).
  Classe dominada não recebe mais níveis; no máximo **três classes não dominadas** ao mesmo tempo.
- Itens marciais: Darkblade e Fury (armas corpo a corpo e armaduras), Guardian (armaduras e escudos), Sharpshooter
  (armas à distância e escudos), Weaponmaster (armas corpo a corpo e escudos).

### Fabula Points, Ultima Points e Bonds (p. 35, 56, 96–101)

- **Fabula Points:** 3 ao criar o personagem; quem começa a sessão com 0 ganha 1. Ganhos com Fumble, Bonds,
  Surrender e outros momentos do livro; gastos para invocar Traits e Bonds, alterar a história e em algumas Skills.
- **Ultima Points:** dos Villains: **Minor** 5, **Major** 10, **Supreme** 15. Gastos para escapar, recuperar e agir.
- **Bonds:** até 6; cada um com até três emoções, uma de cada par (Admiration ou Inferiority, Loyalty ou Mistrust,
  Affection ou Hatred). Força = número de emoções (até 3).

### Identity, Theme e Origin (p. 34, 156–159)

Três Traits em texto livre na ficha. Identity e Theme podem mudar ao subir de nível; Origin quase nunca muda.

### Clocks (p. 52–55)

- Relógios de **4 a 12 seções**, criados e controlados pelo mestre e **visíveis para todos**.
- Avançam por Check: uma seção por sucesso, mais uma se passou por 3 ou mais e mais duas se passou por 6 ou mais;
  Critical pode gastar a Opportunity para mais duas. Relógios de ameaça andam com as falhas, pela mesma conta. Podem
  voltar (apagar seções) do mesmo jeito.
- No conflito, a ação **Objective** avança um Clock.

### Inventário, equipamento e transporte (p. 104, 122–133, 164–165)

- **Zenit.** Na criação: 500 zenit para equipamento básico; o que sobra soma com **2d6 × 10** de dinheiro inicial.
  Personagem acima do nível 5: +50 zenit por nível para o equipamento.
- Equipados: duas mãos (arma de duas mãos, ou arma e escudo, ou duas armas), armadura e acessório; o resto vai para a
  mochila (backpack).
- Armas por categoria (Arcane, Bow, Brawling, Dagger, Firearm, Flail, Heavy, Spear, Sword, Thrown), com Accuracy
  (dois atributos + bônus), dano (HR + n, físico nas armas básicas) e se é de uma ou duas mãos, corpo a corpo ou à
  distância. Armaduras e escudos com Defense, Magic Defense e Initiative. Item marcial só com a classe que libera.
- **Rare Items:** um item base com Qualities (a lista do livro, p. 266–287) e o custo.
- **Transporte e serviços** (p. 124–125): a tabela de custos e capacidade.

### Feitiços e Rituals (p. 112–121)

Das classes que conjuram (Elementalist, Entropist, Spiritist e as dos Atlas): nome, custo de MP, alvo, duração, se é
ofensivo (Magic Check contra Magic Defense) e o efeito. **Rituals** (Free Benefit de algumas classes) com Difficulty e
custo pela área e potência. Arcanos do Arcanist com regras próprias.

### Projects (p. 134–139)

Invenções do Tinkerer (e de quem ajudar): custo em materiais pela área, potência e uso, ingrediente especial para
potência média ou maior, defeito que corta 25% do custo e progresso diário (+1 por PJ, +1 a mais por PJ com Tinkerer)
até um centésimo do custo. O Natural Fantasy acrescenta materiais e fabricação.

### NPCs, Villains e bestiário (p. 100–103, 292–351)

- NPC com nível, Rank **Soldier**, **Elite** (HP em dobro, um poder a mais, dois turnos, +2 de Initiative) ou
  **Champion** (HP × soldados substituídos, MP em dobro, poderes e turnos iguais ao número de soldados, +1 de
  Initiative por soldado), espécie, atributos, afinidades, ataques, NPC Spells, Skills de NPC e **Study** (a ação que
  revela a ficha).
- **Villain** Minor, Major ou Supreme, com Ultima Points.
- **Bestiário** (capítulo 5): Constructs, Demons, Elementals, Beasts, Humanoids, Monsters, Undead e Plants.

## Ficha e motor base (passo 1)

Feito em 15/12/2026. O que ficou valendo:

- **`data` v1:** lido por `lerDados` (zod com `.catch` em cada campo, nunca quebra; a ficha placeholder antiga, só com `version` e `system`, abre com os padrões). Padrões: nível 5, XP 0, atributos d8 (Jack of All Trades), 3 Fabula Points, HP/MP/IP cheios (`current` null = cheio), sem Bonds. Um Bond nunca fica com as duas emoções de um par (a leitura mantém a primeira).
- **Motor (`fu/regras.ts`, funções puras):** dado atual = base menos um tamanho por status (diferentes somam, o mesmo status duas vezes não repete, nunca abaixo de d6); HP máx = nível + 5 × dado base de MIG; MP máx = nível + 5 × dado base de WLP; IP máx = 6; Crisis = metade do HP máx para baixo; Defense = dado atual de DEX; Magic Defense = dado atual de INS; Initiative 0; força do Bond = emoções (0 a 3). Os bônus de classe e equipamento entram pelo parâmetro `Bonus`, vazio até os passos 5 e 6. Subir de nível (`subirDeNivel`) só troca nível e XP (−10 XP); classes e os níveis 20 e 40 chegam no passo 5.
- **Cards:** Traits, Nível e XP (aviso com o botão "Subir de nível" quando há 10 XP; não é obrigatório), Fabula Points, Atributos (dado base pela `Escolha` em botões), Status (seis botões), HP/MP/IP (atual editável, barra, Dano/Cura pelo número, aviso de Crisis), Defesas, Bonds (até 6, cada par de emoções numa `Escolha` em botões desmarcável) e Anotações. Topo fixo do celular: HP, MP, IP e FP. Abas do celular: Personagem, Atributos, HP e MP, Bonds, Anotações. `resumo` do cabeçalho: "Identity · nível N". "Editar personagem": Traits e nível.
- **Mestre e status (decisão do Matheus, 15/12/2026):** o dono e o mestre ligam e desligam os status. Na API, o `PATCH` do mestre só passa quando o corpo é exatamente `{"data":{"statuses":{...}}}` com booleanos (`FichaService.SoOsStatus`); qualquer outra chave continua 403 "só o dono". No front, `useFichaAberta` ganhou `mestre` e `mudarComoMestre`.
- **XP (decisão do Matheus, 15/12/2026):** com 10 XP a ficha só avisa; o botão gasta os 10.
- **Resumo do mestre** na página da campanha: Identity, nível, HP e "Crisis" (`resumoDaFicha.ts`).
- **Limites:** sem classes, equipamento, feitiços, assistente e tour próprio (vale o `character`).

## Sorteador do Fabula Ultima (passo 2)

Feito em 15/12/2026. O que ficou valendo:

- **`check` da rolagem:** `type: "fu_check"`, `key` (os atributos na ordem do livro, ex.: `dex+ins`), `attributes` (os dois, na ordem dos dados) e `dl` (Difficulty Level, opcional, 1 a 99; `difficulty` já é um texto do CoC). O servidor grava `highRoll`, `critical`, `fumble` e, com `dl`, `passed`. A fórmula tem exatamente dois dados de d6 a d12 e, se houver, um modificador (`1d8+1d10+2`; dois dados iguais vão separados, `1d8+1d8`). Contas em `CheckDoFabulaUltima.cs` (API) e `features/rolagens/checkFu.ts` (front): mudou uma, mude a outra.
- **Invocar Trait** (`POST .../rolls/{id}/trait`, `{trait, name?, dice}`): rolagem nova com os dados escolhidos refeitos, quantas vezes o jogador pagar. Guarda `trait`, `rerolledFrom` e, na anterior, `rerolledBy`; mantém a DL, o modificador e o Bond. Só a rolagem mais recente do Check aceita.
- **Invocar Bond** (`POST .../rolls/{id}/bond`, `{name?, strength}`): soma a força (1 a 3) ao total, uma vez por Check, e refaz o `passed`.
- **Bloqueios (409 `cannot_invoke`):** depois de um Fumble, rolagem de outra pessoa, sem ficha, já rolada de novo ou com mais de 7 dias.
- **Fabula Points:** quem muda é a ficha (front): −1 por Trait ou Bond, +1 no Fumble do personagem de jogador. Ficha de NPC não invoca nem ganha.
- **Ficha:** card "Checks" (dois atributos, DL e "Rolar"; Checks frequentes da p. 51 com palavras nossas), com os dados atuais (os status contam). Modificador situacional −2 / +2 no painel ROLAGENS e na bandeja, só para a próxima rolagem.
- **Definição do sistema:** `rolagem: 'fu'`, `testes` (os dez pares), `depoisDeRolar` (Fumble) e `invocacoes` (Traits, Bonds e o gasto do ponto).
- **Para os próximos passos:** Accuracy e Magic Check (6 e 8) usam o mesmo `fu_check` com `checkDoPar`, e o dano sai do `highRoll` gravado.

## Pedido do mestre e Iniciativa (passo 3)

Feito em 16/12/2026. O que ficou valendo:

- **Pedido (`POST /roll-requests`):** `check.type: "fu_check"`, `key` com os dois atributos na ordem do livro (`dex+ins`, o mesmo `key` do Check da ficha) e `label`. Tipos:
  - **Check com Difficulty Level:** `dl` (1 a 99; o formulário oferece 7, 10, 13, 16 ou outra). **Todos veem a DL** (decisão do Matheus, 16/12/2026), a não ser que o mestre ligue **"Esconder a DL"**: aí a DL vai na `dc` (só o mestre recebe) com `check.hiddenDl: true`, os jogadores veem "DL escondida" e rolam sem DL, e o mestre recebe o `success` de cada um (Critical passa, Fumble falha). Vale no Check com DL, no Group Check e na Iniciativa (sem a DL, o card dos jogadores diz "O mestre diz que lado começa"). Sem `hiddenDl`, a `dc` não vale no Fabula Ultima (400).
  - **Open Check:** sem `dl` e sem oposto; o card mostra a faixa de cada um (7+, 10+, 13+, 16+; abaixo de 7 ou Fumble, nenhuma).
  - **Opposed Check:** `opposed` com o mesmo `type` e `key` (os dois lados rolam o mesmo Check, p. 48), sem `dl`. O outro lado pode ser o mestre com uma ficha de NPC. Vence o maior; Fumble é o menor e Critical o maior; dois Critical, dois Fumble ou totais iguais empatam. **Empate:** o pedido encerra com "Empate: repitam o Check" e o mestre tem "Pedir de novo" no histórico curto, que abre o mesmo pedido.
  - **Group Check:** `group: {leaderId}`; o líder é um dos `userIds`, e é preciso pelo menos um apoio. O apoio rola contra 10 e escolhe no card o Bond dele com o líder (`leaderBond`, 1 a 3, gravado na rolagem). O líder rola **sem `dl`** e só depois de todos os apoios (409 `leader_waits`). O card soma: resultado do líder + 1 por apoio que passou + a maior `leaderBond` entre os apoios que passaram, e compara com a DL (Critical do líder sempre passa, Fumble sempre falha).
  - **Iniciativa do conflito:** `initiative: true`, com `group` e `dl` (a maior Initiative entre os adversários, que o mestre digita) e `key` `dex+ins`. Pode ter só o líder. Todos somam o modificador de Initiative (`regras.initiative`, ainda 0 até o equipamento) na fórmula. O card diz "Os PJs começam cada rodada" quando o líder passa e "Os adversários começam cada rodada" quando falha.
- **Resposta (`POST /rolls` com `rollRequestId`):** a `dl` da rolagem precisa ser a esperada (a do pedido; no Group Check, 10 para o apoio e nenhuma para o líder), senão 400 `check_mismatch`. Só o apoio manda `leaderBond`; fora da resposta a um Group Check, 400.
- **Fabula Points:** todo Fumble de personagem de jogador dá 1 Fabula Point (p. 40), também no Support Check (decisão do Matheus: seguir o livro; o Support Check só não gera Opportunity). Traits e Bonds continuam pelo alerta (a rolagem nova vira a resposta).
- **Contas no front:** `web/src/features/rolagens/pedidoFu.ts` (tipo do pedido, DL da resposta, faixa do Open, vencedor do Opposed, conta do Group e da Iniciativa), usadas no card (`CardDoPedidoFu.tsx`) e no histórico curto. O servidor só confere o contrato e sorteia.
- **Formulário:** `PedirCheckDoFu.tsx`, na aba "Pedir teste" da bandeja do mestre: tipo (Check, Open, Opposed, Group, Iniciativa), um dos dez pares, quem rola, o líder, a DL ou a Initiative dos adversários e o pedido cego.
- **Sem migration:** tudo no JSON do pedido e da rolagem.
- **Limites:** sem ataque e dano (passos 6 e 8) e sem Clocks (passo 10). O modificador de Initiative passa a ter valor com armadura, escudo e Skills (passos 5 e 6).

## Classes do livro básico (passo 4)

Feito em 16/12/2026. O que ficou valendo:

- **Listas (`fu/classes/`, um arquivo por classe, e `fu/heroicas.ts`):** as 15 classes (p. 176–219) com `id` (kebab-case do nome em inglês, gravado no `data`; nunca muda), nome em inglês, página, uma frase nossa, Free Benefits (`hp`, `mp`, `ip`, `martial`, `rituals`, `projects`) e as cinco Skills (`id`, nome, SL máximo e resumo nosso). As 31 Heroic Skills (p. 232–241): 5 para qualquer personagem e 26 com classe dominada, com `classes` (dominar uma delas), `skill` (Skill exigida: Heroic Companion, Perfect Aim, Pillage) e `vezes` (Chimeric Mastery, até 2).
- **SL máximo:** o da edição brasileira, que é a nossa fonte. Dois diferem do original em inglês: Spellblade (Lâmina Mágica, até 4; em inglês 3) e Condemn (Condenar, até 4; em inglês 6).
- **Regras (`fu/niveis.ts`, funções puras):** cada nível numa classe do catálogo é uma Skill (nova ou +1 SL, até o máximo), então o nível da classe é a soma dos SL. Classe com nível 10 é dominada e não recebe mais níveis. No máximo três classes não dominadas. Uma Heroic Skill por classe dominada; a lista mostra o motivo de cada bloqueio ("requer dominar Fury ou Weaponmaster", "requer a Skill Warning Shot", "já escolhida").
- **Card "Classes"** (`cards/Classes.tsx`, aba "Classes" no celular): a soma dos níveis nas classes contra o nível do personagem (só avisa, não bloqueia); cada classe com nível ou "Dominada", o "i" com a frase e os Free Benefits, as Skills com SL (`SL 2/6`) e o "i" do resumo, "−" para tirar um nível de uma Skill, e "Pôr um nível" escolhendo a Skill (as cheias aparecem desligadas, "no limite"). Classe nova: escolhe a classe e logo a Skill do primeiro nível. Heroic Skills no fim do card: aviso "Classe dominada: escolha uma Heroic Skill" e a lista com as bloqueadas desligadas.
- **Classe livre** (`catalog` null): nome, nível (1 a 10) e Skills escritos à mão; o `catalog` de cada Skill guarda o nome escrito. **Heroic Skill livre:** nome e "o que ela faz" (`notes`).
- **Sem mudança no formato do `data`** nem na API.
- **Limites:** os Free Benefits e as Skills ainda não mudam HP, MP, IP, Defense nem Initiative, e o "Subir de nível" ainda não pede a classe (passo 5). Feitiços das classes no passo 8; classes dos Atlas nos passos 13, 14 e 16.

## Motor das classes e subir de nível (passo 5)

Feito em 16/12/2026. O que ficou valendo:

- **Condicionais (decisão do Matheus, recomendada no passo 5):** o motor aplica sozinho quando o estado está na ficha (Crisis, status, equipamento); senão, a Skill vira lembrete. Os limites ficam em `limites-do-motor.md`.
- **Motor (`fu/motor.ts`, funções puras):** `parcelasDaFicha` devolve as parcelas de HP, MP, IP, Defense, Magic Defense e Initiative com a origem; `bonusDaFicha` soma. Entram: os Free Benefits de HP, MP e IP de cada classe do catálogo que o personagem tem (somam entre classes), Fortress (+SL × 3 HP), Focused (+SL × 3 MP), Dodge (+SL na Defense sem escudo nem armadura marcial equipados), Extra HP e Extra MP (+10, +20 a partir do nível 40) e Extra IP (+4). Classe livre não dá Free Benefits.
- **`regras.ts`:** o `bonus` de cada conta (HP, MP, IP, Crisis, Defense, Magic Defense, Initiative, dano e cura) agora tem como padrão `bonusDaFicha(d)`; os cards, o topo do celular, o resumo do mestre e o card do pedido passam a ver os números com as classes sem mudar nada. O equipamento entra no mesmo `Bonus` no passo 6.
- **Dica com a origem:** o máximo de HP, MP e IP mostra a conta no `title` ("nível 5 + 5 × d6 (MIG) · +5 · Weaponmaster"); Defense, Magic Defense e Initiative mostram as parcelas na linha de baixo ("DEX d10 · +1 · Dodge") e no `title`.
- **Checks:** Adversity (com algum status) soma +1 em todo Check, já na fórmula (`checkDoPar`, via `comSituacional`).
- **Para os passos 6 e 8:** `bonusDoAtaque(d, {distancia, crisis})` (Melee ou Ranged Weapon Mastery no Accuracy; Powerful Strike ou Shot, Adrenaline em Crisis e Adversity no dano) e `bonusDoFeitico(d, {armaArcane, crisis})` (Magic Artillery no Magic Check; Powerful Spell, Adrenaline e Adversity no dano), as duas com parcelas. Itens marciais: `marciaisLiberados(d)` e `podeEquiparMarcial(d, tipo)`; `fazRituals` e `fazProjects`. `armaduraMarcialEquipada` devolve false até o catálogo de armaduras (passo 6).
- **Lembretes (`lembretesDe(d, 'crisis')`):** em Crisis, o card HP, MP e IP lista as Skills do personagem que valem em Crisis (Adrenaline, Dark Blood, Emergency Arcanum, Emergency Item, Heart of Darkness).
- **Card Classes:** a marca "no motor" nas Skills e Heroic Skills que o motor soma (a dica diz o quê) e a linha "Pelas classes: equipa armaduras e escudos marciais · faz Rituals".
- **Subir de nível (`niveis.ts`, `subirDeNivel` e `faltaNaSubida`; janela `cards/SubirDeNivel.tsx`):** o botão do card Nível e XP abre a janela: gasta 10 XP, +1 nível; a classe do nível (uma que já tem, não dominada e com Skill que aceita mais, ou uma nova do catálogo, só com vaga entre as três não dominadas: a lista mostra a quarta desligada, "já são 3 não dominadas"); a Skill do nível (as cheias desligadas); os Free Benefits da classe nova; nos níveis 20 e 40, um atributo base sobe um tamanho (d12 desligado; se os quatro já são d12, não pede); Identity e Theme (podem mudar); se a classe chega ao nível 10, a Heroic Skill (com os requisitos da classe dominada e da Skill exigida, ou livre). A janela mostra o que falta e a prévia ("+1 HP · +6 MP · +1 Defense"). HP e MP atuais não mudam. Classe livre que já existe sobe um nível e a Skill se escreve no card.
- **Sem mudança no formato do `data`** nem na API.
- **Limites:** ver `limites-do-motor.md`.

## Equipamento e inventário (passo 6)

Feito em 16/12/2026. O que ficou valendo:

- **Decisões do Matheus (16/12/2026):** alvos do conflito na bandeja (1C), dano gravado na rolagem (2A), comprar/adicionar sem custo/vender pela metade (3A), item de IP em mim ou em outra criatura (4A). Detalhes no relatório `passos/passo-6.md`.
- **Listas (`fu/equipamento.ts`):** Basic Weapons (20, mais o Unarmed Strike), Basic Armor (8) e Basic Shields (2), com custo, Accuracy (dois atributos + bônus), dano (HR + n, physical), uma ou duas mãos, corpo a corpo ou à distância, Defense fixa ou bônus, Magic Defense, Initiative e marcial; os 5 itens de IP (Elixir, Remedy, Tonic, Elemental Shard, Magic Tent). Sem acessórios básicos (todos são raros, p. 126): o espaço de acessório recebe item livre.
- **Regras (`fu/motor.ts`, `fu/inventario.ts`):** item do catálogo lê os números do catálogo; item livre, os de `stats`. Item marcial só vale com a classe que libera (sem ela: não compra nem equipa; pode carregar). Arma de duas mãos só na mão principal e ocupa as duas; escudo na secundária (nas duas com Dual Shieldbearer); mão vazia ataca com Unarmed Strike. Defense = Defense fixa da armadura marcial ou dado atual de DEX, + armadura leve, escudos, acessório e Skills; Magic Defense = dado atual de INS + armadura, escudos, acessório; Initiative = armadura + escudos + acessório. Ambidextrous: +2 Defense com duas armas sem categoria em comum. Vender devolve metade do preço, para baixo. Recarregar IP: 10 zenit por ponto, até o máximo.
- **Ataque:** `ataqueDaArma` monta o `fu_check` com os atributos da arma (dados atuais), o bônus da arma, Weapon Mastery e Adversity; o "n" do dano soma o da arma, Powerful Strike/Shot, Adrenaline em Crisis e Adversity. Vai com `weapon` e, contra um alvo do conflito, `targetId` (senão, `dl` = Defense digitada, opcional). O ataque não responde a pedido de teste.
- **API:** `campaigns.conflict_targets` (JSONB, migration `AlvosDoConflitoFu`); `PUT /api/campaigns/{id}/tray/targets` (mestre); evento `TrayTargetsChanged`; `tray.targets` no detalhe (sem as defesas escondidas para os jogadores). No `fu_check`, `weapon` e `targetId`; a resposta traz `weapon.total` e `attackTarget`. Escondida, a rolagem não grava a `dl`.
- **Cards:** Equipamento, Ataques e Inventário (aba "Equipamento" no celular); "Alvos do conflito" na aba "Pedir teste" da bandeja do mestre.
- **Limites:** sem Custom Weapons (Atlas), ataque com duas armas (p. 69) e afinidades no dano (passo 9).

## Rare Items (passo 7)

Feito em 17/12/2026. O que ficou valendo:

- **Decisões do Matheus (17/12/2026):** (1) o jogador cria o item na própria ficha **e** o mestre pode pôr o item direto na ficha do jogador; (2) além do criador, a lista dos exemplos do livro; (3) a regra opcional "Comprar características" (p. 267) entra como "Encomendar Quality", ligada (o interruptor vai para as regras da mesa no passo 18).
- **Qualities (`fu/qualidades.ts`):** as 24 do livro (p. 269, 280 e 284), com id, nome em inglês (glossário, "incerto"), custo, grupo (defensiva, ofensiva, de melhoria), as tabelas em que aparecem (arma; armadura e escudo; acessório), o resumo nosso, a escolha que pedem (status, tipo de dano, uma ou duas espécies, corpo a corpo ou à distância) e o efeito que o motor soma. **Uma Quality por item** (p. 267). Quality própria: nome, custo e efeito escritos.
- **Criador (`fu/raros.ts`, janela `cards/ItemRaro.tsx`):**
  - **Arma** (p. 268): uma Basic Weapon como base (sem Unarmed Strike e improvisadas); tipo de dano diferente de physical +100 z; **uma** mudança: vira de uma mão (−4 de dano, só de duas mãos), vira de duas mãos (+4, não em Dagger, Thrown e Brawling), +1 no Accuracy (+100 z, só se a base não tem +1), +4 de dano (+200 z) ou outros atributos no Accuracy (+50 z se for o mesmo atributo duas vezes); a Quality soma o custo dela. Dano final 10 ou mais vira **marcial**.
  - **Armadura e escudo** (p. 280): Basic Armor ou Shield + uma Quality.
  - **Acessório** (p. 284): só a Quality; o custo é o dela.
  - A janela mostra os números, a Quality e a conta do custo ("Bronze Sword 200 z · dano fire +100 z · Bulwark +800 z").
- **Exemplos do livro (p. 270–287):** 176 itens prontos (113 armas, 22 armaduras, 12 escudos, 29 acessórios), com custo e números do livro. Quando o efeito bate com uma Quality da lista, ela é usada (e o motor soma); senão, o efeito é texto nosso. Marcial: dano 10+, as categorias marciais da base (Firearm, Flail, Spear, Sword), Defense fixa nas armaduras e os escudos que somam Magic Defense.
- **Formato do `data`:** `inventory.items[].rare` (null = item comum): `{ base, example, quality }`, e `quality` = `{ catalog, name, cost, option, notes }` (`catalog` null = própria; `option` = a escolha, ex.: `fire,ice`). Os números do Rare Item ficam em `stats`, como no item livre (`catalog` null). Ficha antiga lê `rare: null`.
- **Comprar, adicionar e dar:** "Rare Item…" no card Equipamento: **Comprar** (desconta o custo; marcial sem a classe não compra), **Adicionar sem custo** (loot) e, para o mestre na ficha do jogador, **Dar Rare Item…** (só põe o item na mochila).
- **Encomendar Quality (p. 267):** em arma, armadura ou escudo do catálogo (ou Rare Item desses tipos), Quality da lista padrão do tipo de até 1.000 z, paga o custo dela. Troca a Quality que havia; o valor do item sobe pela nova e desce pela antiga.
- **Motor (`fu/motor.ts`):** as Qualities dos itens equipados que valem (mãos, armadura, acessório) somam com a origem na dica: Bulwark +1 Defense, Amulet +1 Magic Defense, Omnishield os dois, Initiative Up +4, Accuracy Up +1 nos ataques, Damage Up +5 de dano corpo a corpo ou à distância, Magic Up +1 e Spellcasting Up +5 nos feitiços (passo 8, via `bonusDoFeitico`), Damage Change troca o tipo de dano das armas, Magical faz a arma mirar a Magic Defense. O resto (resistências, imunidades, status no alvo, Hunter, Piercing, multi, curas) aparece como texto no item e na linha do ataque.
- **API:**
  - `PATCH /api/characters/{id}` do mestre também passa com o corpo exatamente `{"data":{"inventory":{"items":[...]}}}` (lista de objetos) numa ficha de Fabula Ultima (`data.system` = `fu`). Zenit, equipamento e o resto continuam só do dono.
  - `check.weapon.magic: true` (arma Magical): contra um alvo do conflito vale a Magic Defense dele; sem ela cadastrada, 400 `target_without_magic_defense`. A resposta traz `weapon.magic`; o alerta diz "Magic Defense".
- **Limites:** sem Artefatos e Custom Weapons dos Atlas; a orientação do livro de no máximo dois itens que melhoram Accuracy, Magic, Defense ou Magic Defense não é imposta; afinidades no dano e imunidade a status ficam para o passo 9.

### Classificação das Skills (75) e das Heroic Skills (31)

Automática = o motor soma o número; lembrete = texto no "i" (e, quando vale em Crisis, aparece no card HP, MP e IP).

| Classe       | Skill                 | Como o motor trata                                                                                                         |
| ------------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Arcanist     | Arcane Circle         | Lembrete (texto do "i")                                                                                                    |
| Arcanist     | Arcane Regeneration   | Lembrete (texto do "i")                                                                                                    |
| Arcanist     | Bind and Summon       | Lembrete (texto do "i")                                                                                                    |
| Arcanist     | Emergency Arcanum     | Lembrete em Crisis: Invocar um Arcano custa SL × 5 MP a menos.                                                             |
| Arcanist     | Ritual Arcanism       | Lembrete (texto do "i")                                                                                                    |
| Chimerist    | Consume               | Lembrete (texto do "i")                                                                                                    |
| Chimerist    | Spell Mimic           | Lembrete (texto do "i")                                                                                                    |
| Chimerist    | Feral Speech          | Lembrete (texto do "i")                                                                                                    |
| Chimerist    | Pathogenesis          | Lembrete (texto do "i")                                                                                                    |
| Chimerist    | Ritual Chimerism      | Lembrete (texto do "i")                                                                                                    |
| Darkblade    | Agony                 | Lembrete (texto do "i")                                                                                                    |
| Darkblade    | Heart of Darkness     | Lembrete em Crisis: Uma vez por cena, ao entrar em Crisis: Bond de Hatred com uma criatura que você vê.                    |
| Darkblade    | Shadow Strike         | Lembrete (texto do "i")                                                                                                    |
| Darkblade    | Painful Lessons       | Lembrete (texto do "i")                                                                                                    |
| Darkblade    | Dark Blood            | Lembrete em Crisis: Resistant a dano dark e poison.                                                                        |
| Elementalist | Cataclysm             | Lembrete (texto do "i")                                                                                                    |
| Elementalist | Elemental Magic       | Lembrete (texto do "i")                                                                                                    |
| Elementalist | Magic Artillery       | **Automática**: +SL × 2 no Magic Check dos feitiços ofensivos com arma Arcane. Aparece na ficha com os feitiços (passo 8). |
| Elementalist | Ritual Elementalism   | Lembrete (texto do "i")                                                                                                    |
| Elementalist | Spellblade            | Lembrete (texto do "i")                                                                                                    |
| Entropist    | Absorb MP             | Lembrete (texto do "i")                                                                                                    |
| Entropist    | Entropic Magic        | Lembrete (texto do "i")                                                                                                    |
| Entropist    | Lucky Seven           | Lembrete (texto do "i")                                                                                                    |
| Entropist    | Ritual Entropism      | Lembrete (texto do "i")                                                                                                    |
| Entropist    | Stolen Time           | Lembrete (texto do "i")                                                                                                    |
| Fury         | Adrenaline            | **Automática**: Em Crisis, +SL × 2 de dano (ataques e feitiços). Aparece na ficha com o equipamento (passo 6).             |
| Fury         | Indomitable Spirit    | Lembrete (texto do "i")                                                                                                    |
| Fury         | Frenzy                | Lembrete (texto do "i")                                                                                                    |
| Fury         | Provoke               | Lembrete (texto do "i")                                                                                                    |
| Fury         | Withstand             | Lembrete (texto do "i")                                                                                                    |
| Guardian     | Dual Shieldbearer     | Lembrete (texto do "i")                                                                                                    |
| Guardian     | Fortress              | **Automática**: +SL × 3 no HP máximo.                                                                                      |
| Guardian     | Bodyguard             | Lembrete (texto do "i")                                                                                                    |
| Guardian     | Defensive Mastery     | Lembrete (texto do "i")                                                                                                    |
| Guardian     | Protect               | Lembrete (texto do "i")                                                                                                    |
| Loremaster   | Flash of Insight      | Lembrete (texto do "i")                                                                                                    |
| Loremaster   | Focused               | **Automática**: +SL × 3 no MP máximo (o +SL nos Open Checks de INS + INS fica como lembrete).                              |
| Loremaster   | Knowledge Is Power    | Lembrete (texto do "i")                                                                                                    |
| Loremaster   | Quick Assessment      | Lembrete (texto do "i")                                                                                                    |
| Loremaster   | Trained Memory        | Lembrete (texto do "i")                                                                                                    |
| Orator       | Unexpected Ally       | Lembrete (texto do "i")                                                                                                    |
| Orator       | Condemn               | Lembrete (texto do "i")                                                                                                    |
| Orator       | My Trust In You       | Lembrete (texto do "i")                                                                                                    |
| Orator       | Encourage             | Lembrete (texto do "i")                                                                                                    |
| Orator       | Persuasive            | Lembrete (texto do "i")                                                                                                    |
| Rogue        | High Speed            | Lembrete (texto do "i")                                                                                                    |
| Rogue        | Dodge                 | **Automática**: +SL na Defense sem escudo nem armadura marcial equipados.                                                  |
| Rogue        | Cheap Shot            | Lembrete (texto do "i")                                                                                                    |
| Rogue        | Soul Steal            | Lembrete (texto do "i")                                                                                                    |
| Rogue        | See You Later         | Lembrete (texto do "i")                                                                                                    |
| Sharpshooter | Barrage               | Lembrete (texto do "i")                                                                                                    |
| Sharpshooter | Crossfire             | Lembrete (texto do "i")                                                                                                    |
| Sharpshooter | Hawkeye               | Lembrete (texto do "i")                                                                                                    |
| Sharpshooter | Ranged Weapon Mastery | **Automática**: +SL nos Accuracy Checks à distância. Aparece na ficha com o equipamento (passo 6).                         |
| Sharpshooter | Warning Shot          | Lembrete (texto do "i")                                                                                                    |
| Spiritist    | Healing Power         | Lembrete (texto do "i")                                                                                                    |
| Spiritist    | Ritual Spiritism      | Lembrete (texto do "i")                                                                                                    |
| Spiritist    | Spiritual Magic       | Lembrete (texto do "i")                                                                                                    |
| Spiritist    | Support Magic         | Lembrete (texto do "i")                                                                                                    |
| Spiritist    | Vismagus              | Lembrete (texto do "i")                                                                                                    |
| Tinkerer     | Potion Rain           | Lembrete (texto do "i")                                                                                                    |
| Tinkerer     | Gadgets               | Lembrete (texto do "i")                                                                                                    |
| Tinkerer     | Secret Formula        | Lembrete (texto do "i")                                                                                                    |
| Tinkerer     | Emergency Item        | Lembrete em Crisis: Uma vez por conflito, uma ação a mais no turno, só para a ação Inventory.                              |
| Tinkerer     | Visionary             | Lembrete (texto do "i")                                                                                                    |
| Wayfarer     | Faithful Companion    | Lembrete (texto do "i")                                                                                                    |
| Wayfarer     | Resourceful           | Lembrete (texto do "i")                                                                                                    |
| Wayfarer     | Tavern Talk           | Lembrete (texto do "i")                                                                                                    |
| Wayfarer     | Treasure Hunter       | Lembrete (texto do "i")                                                                                                    |
| Wayfarer     | Well-Traveled         | Lembrete (texto do "i")                                                                                                    |
| Weaponmaster | Bladestorm            | Lembrete (texto do "i")                                                                                                    |
| Weaponmaster | Counterattack         | Lembrete (texto do "i")                                                                                                    |
| Weaponmaster | Bone Crusher          | Lembrete (texto do "i")                                                                                                    |
| Weaponmaster | Melee Weapon Mastery  | **Automática**: +SL nos Accuracy Checks corpo a corpo. Aparece na ficha com o equipamento (passo 6).                       |
| Weaponmaster | Breach                | Lembrete (texto do "i")                                                                                                    |

| Heroic Skill       | Como o motor trata                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ambidextrous       | **Automática**: +2 na Defense e +5 de dano no segundo ataque do turno com duas armas de categorias diferentes. Aparece na ficha com o equipamento (passo 6). |
| Extra HP           | **Automática**: +10 no HP máximo (+20 a partir do nível 40).                                                                                                 |
| Extra IP           | **Automática**: +4 no IP máximo.                                                                                                                             |
| Extra MP           | **Automática**: +10 no MP máximo (+20 a partir do nível 40).                                                                                                 |
| Extra Spells       | Lembrete (texto do "i")                                                                                                                                      |
| Adversity          | **Automática**: Com algum status: +1 em todos os Checks e +2 de dano por status.                                                                             |
| Arcane Echoes      | Lembrete (texto do "i")                                                                                                                                      |
| Chimeric Mastery   | Lembrete (texto do "i")                                                                                                                                      |
| Comet              | Lembrete (texto do "i")                                                                                                                                      |
| Deep Pockets       | Lembrete (texto do "i")                                                                                                                                      |
| Disarming Rhetoric | Lembrete (texto do "i")                                                                                                                                      |
| Heartbreaker       | Lembrete (texto do "i")                                                                                                                                      |
| Heroic Companion   | Lembrete (texto do "i")                                                                                                                                      |
| Hope               | Lembrete (texto do "i")                                                                                                                                      |
| Mathemagic         | Lembrete (texto do "i")                                                                                                                                      |
| Monkey Grip        | Lembrete (texto do "i")                                                                                                                                      |
| Perfect Aim        | Lembrete (texto do "i")                                                                                                                                      |
| Pillage            | Lembrete (texto do "i")                                                                                                                                      |
| Powerful Shot      | **Automática**: +5 de dano nos ataques à distância (+10 a partir do nível 40). Aparece na ficha com o equipamento (passo 6).                                 |
| Powerful Spell     | **Automática**: +5 de dano nos feitiços (+10 a partir do nível 40). Aparece na ficha com os feitiços (passo 8).                                              |
| Powerful Strike    | **Automática**: +5 de dano nos ataques corpo a corpo (+10 a partir do nível 40). Aparece na ficha com o equipamento (passo 6).                               |
| Predictable!       | Lembrete (texto do "i")                                                                                                                                      |
| Rampart            | Lembrete (texto do "i")                                                                                                                                      |
| Repetition         | Lembrete (texto do "i")                                                                                                                                      |
| Revelation         | Lembrete (texto do "i")                                                                                                                                      |
| Status Immunity    | Lembrete (texto do "i")                                                                                                                                      |
| Tempest Strike     | Lembrete (texto do "i")                                                                                                                                      |
| Unbreakable        | Lembrete (texto do "i")                                                                                                                                      |
| Upgrade            | Lembrete (texto do "i")                                                                                                                                      |
| Vanish             | Lembrete (texto do "i")                                                                                                                                      |
| Volcano            | Lembrete (texto do "i")                                                                                                                                      |

## Feitiços e Rituals (passo 8)

Feito em 17/12/2026. O que ficou valendo:

- **Decisões do Matheus (17/12/2026):** (1A) feitiço com vários alvos: um Magic Check só e, contra os alvos do conflito, o servidor marca quem foi atingido; o dano é o mesmo para todos e cada um aplica à mão; (2A) custo "× alvo": o jogador diz quantos alvos e a ficha desconta; (3A) Arcanos: a ficha guarda os vinculados e o invocado, e o que é número entra no motor; (4A) Rituals: o jogador escolhe disciplina, potência e área, a ficha mostra MP e Difficulty, desconta e rola; (5) **os nomes dos feitiços e dos Arcanos ficam em português, como no livro da Jambô** (o inglês só no glossário).
- **Listas:**
  - `fu/feiticos.ts`: os 38 feitiços do livro básico (Elementalist 13, Entropist 12, Spiritist 13; p. 188–199), com `id` (kebab-case do nome em inglês; nunca muda), classe, nome, MP (`porAlvo` no "× A"; `mpAte` no Apostar, de 10 em 10 até 20), alvo, até quantos alvos, duração, ofensivo, dano (HR + n e o tipo) e o resumo nosso.
  - `fu/arcanos.ts`: os 9 Arcanos (p. 181–183), com domínios, fundir, dispensar (o dano já pelo nível: 30, 40 a partir do 20, 50 a partir do 40; a cura do Carvalho 40/50/60) e o efeito no motor.
  - `fu/rituais.ts`: as disciplinas (Ritualism pelo Free Benefit; Arcanism, Chimerism, Elementalism, Entropism e Spiritism pela Skill "Ritual …"), com o par do Magic Check (Arcanism WLP + WLP; Chimerism INS + WLP ou MIG + WLP; o resto INS + WLP), as potências (20/30/40/50 MP, DL 7/10/13/16, Clock de 4/6/6/8 seções) e as áreas (×1 a ×4).
- **Aprender:** pelo "Aprender feitiço…", um feitiço da classe por SL de Elemental Magic, Entropic Magic ou Spiritual Magic; a Heroic Skill Extra Spells dá mais 2 numa lista só (a primeira que passar do SL). Os bloqueados aparecem desligados com o motivo. **Feitiço livre** (Chimerist, dado pelo mestre, criado pelo grupo): nome, MP, alvo, duração, ofensivo, dano (HR + n e o tipo) e o efeito escritos.
- **Lançar:** abre o painel do feitiço: quantos alvos (no "× alvo"), o MP (no Apostar), os alvos do conflito (até o máximo do feitiço) ou a Magic Defense digitada; mostra o custo e o MP atual. Ofensivo: rola o **Magic Check** (INS + WLP com os dados atuais; Magic Artillery com arma Arcane, Magic Up e Adversity) e, se rolou, desconta o MP; o dano soma o do feitiço, Powerful Spell, Spellcasting Up, Adrenaline em Crisis e Adversity. Não ofensivo: desconta o MP e mostra o efeito (sucesso automático, p. 115). Sem MP suficiente, o botão fica desligado.
- **Rituals (card Rituals):** disciplina, par de atributos (Chimerism), potência, área e ingrediente raro (MP pela metade, para baixo). Mostra MP, Difficulty e as seções do Clock num conflito (o Clock em si é o passo 10). "Fazer o Ritual" rola o Magic Check contra a Difficulty e desconta o MP se rolou.
- **Arcanos (card Arcanos):** vincular do livro ou um Arcano do grupo (nome, domínios, fundir e dispensar escritos); invocar desconta 40 MP (menos SL × 5 em Crisis com Emergency Arcanum) e cura SL × 5 HP (Arcane Regeneration); um por vez. Fundido, o motor soma: Roda +1 Defense, Portão +1 Magic Defense, Grimório o dado de INS um tamanho maior (até d12, antes dos status) e Espada +5 de dano nos ataques. "Dispensar" mostra o efeito de dispensar; "Sem efeito" é a dispensa que não dispara (fim de cena, desmaio).
- **API:**
  - `check.spell` (`{ name, damage?, damageType? }`, só no `fu_check`, não junto da `weapon`) e `check.targetIds` (1 a 20 alvos do conflito, sem repetir, só com `spell`, sem `dl` e fora da resposta a pedido). Alvo que não existe: 400 `target_not_found`; sem Magic Defense: 400 `target_without_magic_defense`.
  - A resposta traz `spell` (com `total` = HR + n quando há dano) e `spellTargets` (`{ id, name, hidden, magicDefense?, hit }`): atingido com Magic Defense igual ou menor que o total; Critical atinge todos e Fumble nenhum. Alvo escondido: a Magic Defense não fica gravada. Trait e Bond refazem o `hit` (o escondido com a Magic Defense de agora).
  - Sem `targetIds`, o feitiço ofensivo vai com a `dl` = Magic Defense digitada (opcional) e o `passed` de sempre.
  - O feitiço e o ataque não respondem a pedido de teste.
  - Sem migration.
- **Formato do `data`:** `spells[]` ganhou `damage` e `damageType` (feitiço livre); chave nova `arcana` = `{ bound: { id, catalog, name, domains, merge, dismiss }[], summoned }`.
- **Limites:** Spellblade e Cataclysm continuam lembretes (o Magic Check não troca de fórmula nem soma MP extra); efeitos de feitiço na ficha do alvo (cura, status, Resistance, Defense 12 da Barreira) e as Opportunities ficam como texto; o dano sem tipo do Arcano da Espada não muda o tipo mandado; Rituals sem Group Check; Arcanos sem o Arcane Circle automático.

## Conflito na ficha (passo 9)

Feito em 17/12/2026. O que ficou valendo:

- **Decisões do Matheus (17/12/2026):** (1A) Surrender e Sacrifice só na ficha; (2A) afinidades automáticas (Rare Items equipados, Arcano fundido, Dark Blood em Crisis, Guard) e uma lista escrita para o resto; (3A) "Tomar dano" marca os status do efeito na própria ficha, respeitando as imunidades; (4A) a Opportunity do Critical fica gravada na rolagem; (5A) Surrender marca "Rendido", dá +2 Fabula Points (p. 89) e tem "Próxima cena"; Sacrifice marca "Sacrificado" e dá para desfazer.
- **Afinidades (`fu/conflito.ts`, p. 68 e 92):** fontes por tipo de dano (Resistance, Dual Resistance, Bladebreaker e Immunity nos itens equipados; Arcano fundido: Forja, Geada, Carvalho, Céu, Portão; Dark Blood em Crisis; Guard; escrita na ficha). Absorb vence todas; Immune vence Resistant e Vulnerable; Vulnerable e Resistant se anulam. Dano recebido: Vulnerable o dobro, Resistant a metade para baixo, Immune zero, Absorb cura o que perderia. "Ignora Resistance" tira as Resistances da conta.
- **Imunidade a status (`fu/motor.ts`, p. 94):** Antistatus e Perfect Health equipados, Arcano fundido (Geada enraged, Roda slow, Carvalho poisoned) e a lista escrita. O status a que o personagem é imune não pega na janela "Tomar dano", aparece "imune" no card Status, não baixa dado e não conta para Adversity.
- **Guard (p. 70):** `conflict.guard`, ligado e desligado à mão; Resistant a todo dano no motor; +2 nos Opposed Checks e a cobertura como lembrete; lembretes de Bodyguard, Withstand e Hawkeye.
- **Zero HP (p. 88–89):** com 0 HP e sem escolha, o card mostra Surrender (+2 Fabula Points, `conflict.surrendered`, desliga o Guard) e Sacrifice (janela com as três condições, `conflict.sacrificed`). "Próxima cena" tira o Rendido e põe o HP no limite de Crisis (se estiver abaixo). Ficha de NPC: só "0 HP".
- **Descanso (p. 90, 104):** "Descansar" e "Magic Tent (4 IP)": HP e MP cheios, status limpos, Guard desligado; aviso da cena de descanso (Bond). A Magic Tent "em mim" do card Inventário faz o mesmo.
- **Ações de conflito (p. 66–73):** card com Attack, Skill, Spell, Study, Guard, Hinder, Objective, Inventory e Equipment (resumos nossos).
- **Opportunity (p. 41):** `POST /api/campaigns/{id}/rolls/{rollId}/opportunity` (`{ choice, notes? }`), só no Critical de quem rolou, trocável enquanto o Check for o mais recente; `check.opportunity` na rolagem; 409 `cannot_choose_opportunity`. No front, botão "Opportunity" no alerta e no histórico da ficha de PJ; a linha mostra "Opportunity: Afflict (detalhe)". Ids em `CheckDoFabulaUltima.Oportunidades` e `OPORTUNIDADES` (`features/rolagens/checkFu.ts`).
- **Cards:** Conflito e Ações de conflito; aba do celular "HP e conflito".
- **Formato do `data`:** chaves novas `affinities`, `statusImmunities` e `conflict`. Sem migration.
- **Limites:** efeitos só de texto (Perfect Health em Crisis, Rampart, Arcano da Torre, Bodyguard no aliado) pela lista escrita; o dano sem tipo do Arcano da Espada não é automático; o +2 do Guard nos Opposed Checks é lembrete; dano em NPCs no passo 18.

## Clocks compartilhados (passo 10)

Feito em 18/12/2026. O que ficou valendo:

- **Decisões do Matheus (18/12/2026):** (1) chave "Visível para os jogadores", ligada por padrão; o escondido só o mestre vê, na API e no tempo real; (2) sem limite de Clocks; (3) Tipo Progresso/Ameaça só sugere a conta, o mestre escolhe na hora; (4) "Gastar a Opportunity (+2)" vem marcada quando a Opportunity gravada é Progress, no Critical contando o sucesso e no Fumble contando a falha; (5) Preencher ou Apagar; (6) "Aplicar num Clock" na linha do Check, no histórico e na bandeja, só o mestre; (7) para nos limites, "Completo" quando cheio, sem notificação; (8) sem Clock automático nos Rituals.
- **Conta do avanço (p. 52–55):** 1 pelo sucesso (ou pela falha), +1 com margem de 3 ou mais, +2 no lugar com 6 ou mais, +2 com a Opportunity gasta. Check sem DL e sem oposição não tem botão.
- **API:** `api/campaigns/{id}/clocks` (GET membros; POST, PUT, `advance`, `order`, DELETE só o mestre), tabela `campaign_clocks`, evento `ClockChanged`, 409 `clocks_only_fu`.
- **Front:** seção Clocks da campanha, card Clocks da ficha, janela "Aplicar num Clock" (`features/rolagens/clockFu.ts` e `AplicarNoClock.tsx`).
- **Limites:** sem histórico nem descrição; reordenar com ↑↓.

## Assistente de criação (passo 11)

Feito em 18/12/2026. O que ficou valendo:

- **Decisões do Matheus (18/12/2026):** (1) Personagens Clássicos preenchem as escolhas e o jogador revisa; (2) Mago Monstruoso = Chimerist 2 (Spell Mimic, Feral Speech) + Wayfarer 2 (Faithful Companion SL 2) + Weaponmaster 1 (Breach); (3) Gadgets do Tinkerer nas anotações até o campo próprio (passo 12); (4) feitiços pela SL de Elemental, Entropic e Spiritual Magic e o Arcano vinculado (Bind and Summon); Spell Mimic fica para o jogo; (5) "Próximo" travado para o jogador (níveis nas classes = nível, pelo menos duas classes); NPC sem trava de classes nem de zenit; (6) nível inicial de 5 a 50, +50 zenit por nível acima de 5; (7) Rare Items na criação pela regra da mesa `fu.rareItemsAtCreation`, desligada por padrão; transporte fica de fora; (8) os 10 Temas sugeridos e as tabelas de Identidade, sorteáveis (d6 + d20).
- **Passos:** Traits e nível → Atributos (Jack of All Trades, Average, Specialized; subidas nos níveis 20 e 40) → Classes → Bonds (opcional) → Feitiços (se alguma classe lança) → Equipamento (orçamento, 2d6 × 10 rolado no servidor) → Nome e retrato → Resumo pelo motor.
- **Ficha criada:** `exp` 0, 3 Fabula Points, HP/MP/IP cheios, zenit = o que sobrou do orçamento + o dinheiro rolado; anotações em `notes.text`.
- **Front:** `fu/criacao/` (`Assistente.tsx`, `PassosDaCriacao.tsx`, `Resumo.tsx`, `estado.ts`, `passos.ts`, `classicos.ts`, `identidade.ts`) e `fu/regrasDaMesa.ts`. Os passos de classes, Bonds, feitiços e equipamento usam os cards da ficha sobre o rascunho, com `naCriacao` escondendo as ações de jogo.
- **Limites:** sem Atlas; "Comprar do livro" só com armas, armaduras e escudos básicos. Os Gadgets passaram a ter campo próprio no passo 12.

## Projects, Gadgets e serviços (passo 12)

Feito em 18/12/2026. Livro básico p. 124–125 e 134–139 (Gadgets, p. 207–211). O que ficou valendo:

- **Decisões do Matheus (18/12/2026):** (1) card Projects com calculadora (potência × área × uso), com a opção de digitar o custo à mão; (2) botão "Dia de trabalho" que soma o progresso, com a opção de digitar; (3) o card aparece para qualquer ficha, com "Adicionar Project"; (4) Gadgets em campo próprio; (5) serviços e transporte na tabela do Inventário com "Pagar"/"Comprar"; (6) ingrediente especial em texto livre.
- **Conta (p. 134–135):** custo = potência (Menor 100, Média 200, Maior 400, Extrema 800 zenit) × área (Individual ×1, Pequena ×2, Grande ×3, Enorme ×4) × uso (Consumível ×1, Permanente ×5); o defeito corta 25%; o Visionary da ficha paga até SL × 100 zenit. Progresso pedido = custo (com o defeito, antes do Visionary) ÷ 100, para cima, mínimo 1. Potência média ou maior pede um ingrediente que não se compra e não paga o custo.
- **Dia de trabalho:** +1 por PJ que trabalhou, +1 por PJ com Tinkerer, + SL de Visionary (soma de quem tem) e +1 por ajudante contratado (p. 134 e 137). Cada ajudante custa metade do custo total (só informado). Passou do pedido: o Project fica pronto (progresso trava no pedido).
- **Pagar:** desconta o custo (já com o Visionary) do zenit da ficha e marca "Custo pago"; "Marcar como pago" vale para material ou pagamento do grupo.
- **Gadgets** (`gadgets`: `alchemy`, `infusions`, `magitech`, de 0 a 3 = nenhum, básico, avançado, superior): um degrau por SL de Gadgets, sempre um sobre o outro do mesmo tipo; o card mostra "usados / SL" e o que cada degrau dá numa dica. Os Personagens Clássicos Alquimista, Pistoleiro e Tecnomágico preenchem o campo (as Magisferas do Tecnomágico ficam nas anotações). Fica na ficha dentro do card Projects e no passo Classes do assistente.
- **Serviços e transporte:** tabela de consulta no Inventário (recarga de IP, descanso, viagens; montarias e veículos com custo, passageiros e Viagem ×N). "Pagar" desconta o zenit; "Comprar" desconta e põe o veículo na mochila como item livre. Recarga de IP continua nos botões do Inventário.
- **Guia de dano, cura e proteção** por potência e nível (p. 136) numa seção recolhida do card.
- **Front:** `fu/projetos.ts`, `fu/gadgets.ts`, `fu/servicos.ts`, `fu/cards/Projects.tsx` (card `projects`, na aba Classes do celular) e a seção em `fu/cards/Inventario.tsx`. API sem mudança.
- **Limites:** a ação Inventory dos Gadgets (rolar a poção, infusão, magicanhão, magisferas) não é automática; Fórmula Secreta e Potion Rain seguem nas Skills; Projects de outros PJs não somam sozinhos (o jogador informa o dia); sem Fabricação do Natural Fantasy nem veículos (passos 15 e 17).

## Atlas High Fantasy (passo 13)

Feito em 20/12/2026. Atlas High Fantasy (Jambô, PT-BR), p. 106–152. Decisões do Matheus (20/12/2026) e do que ficou em aberto em `passos/passo-13.md`.

- **Classes e Heroic Skills:** Chanter (Virtuoso), Commander, Dancer e Symbolist sempre disponíveis (19 classes no total), cada uma com Free Benefits e 5 Skills. 24 Heroic Skills novas, lembretes, agrupadas como "Atlas High Fantasy" na lista; `minimo` (dominar N entre as classes) e `nivel` (exigência de nível) no catálogo. Dancer: o +5 de HP ou MP fica em `classes[].choice` (`hp` padrão ou `mp`) e o motor soma o escolhido.
- **Regras da mesa (independentes):** `fu.quirks`, `fu.zeroPowers`, `fu.customWeapons`. Só as seções do card Atlas (Peculiaridade, Poder Zero) e o botão de arma personalizada dependem delas.
- **Card "Atlas High Fantasy"** (`atlas`, na aba Classes do celular): Danças (limite = SL de Dance), Símbolos (2 × SL de Symbolism), escalas e tons do Magicanto (SL + 1, juntos) e o montador de Versos (volume, escala, tons); Peculiaridade (catálogo ou própria); Poder Zero (estopim, efeito, nome, Relógio Zero ±, Poder Desperto e Aposta de 3d6).
- **Motor:** só o que é certo: Revenant (imune a dark e poison, vulnerável a light, imune ao status poisoned), Robot (imune a poison, resistente a earth, imune a poisoned), Elemental Core e Arboreal (afinidades pela escolha) entram em `fontesDeAfinidade`/imunidades; Defense e Magic Defense Boost das armas personalizadas equipadas somam; Mirage e Siren's Song liberam rituais. O resto (Heroic Skills, Danças, Símbolos, Zero Powers) é texto de consulta.
- **Armas personalizadas** (`atlas/armasPersonalizadas.ts`): 3 personalizações (Quick conta 2; marcial = Magic Defense Boost, Powerful, Quick), dano 5 (+5 Powerful, +7 se Heavy, +2 Elemental), custo 300 (+100 Shifting). Shifting vira dois itens ligados com "Trocar de forma". 14 exemplos do livro (7 famílias, básica e rara).
- **Personagens Clássicos do Atlas** (`criacao/classicosAtlas.ts`): 18 (14 de p. 132–134 e a Banda de p. 135), no mesmo seletor do assistente, com o rótulo "Atlas High Fantasy"; preenchem classes, `learned` e a arma personalizada equipada (decisão: nenhum outro passo do roteiro cobria os Clássicos do Atlas).
- **Dados:** `learned: { id, kind, catalog }[]`, `quirk`, `zeroPower`, `inventory.items[].custom` e `classes[].choice`; fichas antigas leem com os padrões (sem migração na API).
- **Limites:** o assistente de criação não oferece Peculiaridade, Poder Zero nem arma própria (ficam no card e no inventário, pela regra da mesa); Poderes Zero Combinados e a Magia de NPC do Arbóreo não existem; Quick e Powerful validados só pelas regras da forma; as Heroic Skills do Atlas são lembretes.

## Ficha na ordem da oficial (18/12/2026)

Feito em 18/12/2026, depois do passo 10. Grade padrão e abas seguem a ficha oficial (Fabula-Ultima-Character-Sheet.pdf), mais os campos que faltavam:

- **Pronomes:** `traits.pronouns` (texto livre, até 40), no card Traits e em "Editar personagem". Não é um Trait que se invoca.
- **XP:** o card Nível e XP e a dica trazem a regra da oficial (+5 XP no fim da sessão; + Fabula Points gastos pelo grupo ÷ número de PJs; + Ultima Points gastos pelos Villains; com 10+ XP, perde 10 e sobe 1 nível). Só texto, sem conta automática.
- **Fabula Points:** o card e a dica listam os ganhos (+1 sem nenhum no começo da sessão, +1 no Fumble, +1 quando um Villain entra em cena, +2 ao se render) e os usos (invocar Trait, invocar Bond um por Check, alterar a história com permissão).
- **"Pode equipar (marciais)"** (armadura, escudo, corpo a corpo, à distância) também no card Equipamento; o card Classes continua mostrando.
- **Grade padrão (12 colunas, 6 + 6):** esquerda Traits → Bonds → Fabula Points → Nível e XP → Equipamento → Ataques → Inventário → Anotações; direita Atributos → Status → HP, MP e IP → Defesas → Classes → Feitiços → Rituals; depois Arcanos e os cards só do site (Checks, Ações de conflito, Conflito e Clocks ao lado).
- **Abas do celular:** Personagem (Traits, Bonds, Fabula Points, Nível e XP), Atributos (Atributos, Status, Defesas, Checks), HP e conflito (HP/MP/IP, Conflito, Ações, Clocks), Classes, Equipamento (Equipamento, Ataques, Inventário), Magia, Anotações.
- Quem já salvou a própria grade mantém o arranjo; o padrão novo vale para fichas novas e para "Restaurar layout". Disciplinas de Ritual continuam saindo das classes.

## Formato do `data` da ficha (versão 1)

Confirmado no passo 1 (código em `web/src/features/fichas/sistemas/fu/dados.ts`; todas as chaves já existem, com padrão vazio, e os passos seguintes só preenchem). Chaves em inglês, como no D&D e no CoC.

| Chave                | O que guarda                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`, `system`  | `1` e `"fu"`                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `kind`               | `player` (padrão) ou `npc` (ficha simplificada, passo de NPCs)                                                                                                                                                                                                                                                                                                                                                                          |
| `traits`             | `identity`, `theme`, `origin` (texto livre), `pronouns` (texto livre, até 40)                                                                                                                                                                                                                                                                                                                                                           |
| `level`, `exp`       | nível (5 a 50) e XP                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `attributes`         | `dex`, `ins`, `mig`, `wlp`: o dado base (`6`, `8`, `10` ou `12`)                                                                                                                                                                                                                                                                                                                                                                        |
| `statuses`           | `slow`, `dazed`, `weak`, `shaken`, `enraged`, `poisoned` (booleanos)                                                                                                                                                                                                                                                                                                                                                                    |
| `hp`, `mp`, `ip`     | `{ current }`; null = cheio (o máximo calculado)                                                                                                                                                                                                                                                                                                                                                                                        |
| `fabulaPoints`       | número                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `bonds`              | `{ id, name, admiration, inferiority, loyalty, mistrust, affection, hatred }` (até 6; no máximo um de cada par)                                                                                                                                                                                                                                                                                                                         |
| `classes`            | `{ id, catalog, name, level, skills: { catalog, level }[] }` (`catalog` null = classe livre; nível 10 = dominada)                                                                                                                                                                                                                                                                                                                       |
| `heroicSkills`       | `{ id, catalog, name, notes }`                                                                                                                                                                                                                                                                                                                                                                                                          |
| `equipment`          | `{ mainHand, offHand, armor, accessory }`: ids de itens do inventário (ou null)                                                                                                                                                                                                                                                                                                                                                         |
| `inventory`          | `zenit` e `items`: `{ id, catalog, kind, name, cost, qualities, notes, stats, rare }` (`kind`: weapon, armor, shield, accessory, other; `stats` = números do item livre: `category`, `accuracy`, `accuracyBonus`, `damage`, `damageType`, `twoHanded`, `ranged`, `martial`, `defenseFixed`, `defense`, `magicDefense`, `initiative`; `rare` = Rare Item: `{ base, example, quality: { catalog, name, cost, option, notes } }`, passo 7) |
| `spells`             | `{ id, catalog, className, name, mp, target, duration, offensive, notes, damage, damageType }` (passo 8; `damage`/`damageType` só no feitiço livre)                                                                                                                                                                                                                                                                                     |
| `arcana`             | `{ bound: { id, catalog, name, domains, merge, dismiss }[], summoned }`: Arcanos vinculados (`catalog` null = Arcano do grupo) e o id do invocado (passo 8)                                                                                                                                                                                                                                                                             |
| `affinities`         | `{ physical, air, bolt, dark, earth, fire, ice, light, poison }`: a afinidade escrita à mão (`vulnerable`, `resistant`, `immune`, `absorb` ou null); as dos itens, Arcanos, Dark Blood e Guard o motor soma (passo 9)                                                                                                                                                                                                                   |
| `statusImmunities`   | `{ slow, dazed, weak, shaken, enraged, poisoned }`: imunidades a status escritas à mão (booleanos); as dos itens e Arcanos o motor soma (passo 9)                                                                                                                                                                                                                                                                                       |
| `conflict`           | `{ guard, surrendered, sacrificed }`: em Guard, rendido (até a próxima cena) e sacrificado (passo 9)                                                                                                                                                                                                                                                                                                                                    |
| `projects`           | `{ id, name, manual, cost, potency, area, use, ingredient, gotIngredient, flaw, flawText, helpers, paid, progress, notes }`; `cost` só vale com `manual` (passo 12)                                                                                                                                                                                                                                                                     |
| `gadgets`            | `{ alchemy, infusions, magitech }`: 0 a 3 (nenhum, básico, avançado, superior) (passo 12)                                                                                                                                                                                                                                                                                                                                               |
| `quirk`, `zeroPower` | `quirk`: `{ id, catalog, name, option, notes }`; `zeroPower`: `{ trigger, effect, name, option, notes, awakening, awakened, clock }` (0 a 6); null quando a mesa não usa (passo 13)                                                                                                                                                                                                                                                     |
| `learned`            | `{ id, kind (dance, symbol, scale, tone), catalog }[]` do Atlas (passo 13)                                                                                                                                                                                                                                                                                                                                                              |
| `quirk` (passo 14)   | ganhou `counter` (0 a 99) e `used` (booleano): contadores (Awakened, Mysterious Grimoire, Reluctant Heir, A Long Dream) e o uso único até descansar                                                                                                                                                                                                                                                                                     |
| `garden`             | `{ known: string[], planted, clock (0 a 4), thumbUsed, greaterUsed }`: o jardim do Floralist (passo 14)                                                                                                                                                                                                                                                                                                                                 |
| `recipes`            | `{ ingredients: { id, name, flavor }[], combos: { id, key, effect (d12), option }[], rodizioUsed, house: { flavors, effects, options } }`: as receitas do Gourmet (passo 14)                                                                                                                                                                                                                                                            |
| `invoker`            | `{ springs: string[], inner }`: mananciais da cena (até 2) e o Manancial Interior (passo 14)                                                                                                                                                                                                                                                                                                                                            |
| `commerce`           | `{ points, trueTreasureUsed, settlements: { id, name, prosperity }[] }`: Pontos de Comércio do Merchant (passo 14)                                                                                                                                                                                                                                                                                                                      |
| `materials`          | `{ id, name, value, qty, note }[]`: materiais da ficha (até 60 tipos, 999 unidades cada); a API também mexe (entrega e recolhe do mestre, aprovação de fabricação) (passo 15)                                                                                                                                                                                                                                                           |
| `crafting`           | `{ groupLevel }`: o maior nível do grupo para o teto do esboço (null = o nível da ficha) (passo 15)                                                                                                                                                                                                                                                                                                                                     |
| `mentalClock`        | 0 a 4: o Relógio Mental do Esper (zera no fim da cena) (passo 16)                                                                                                                                                                                                                                                                                                                                                                       |
| `mutant`             | `{ active: string[], extended }`: terioformas manifestadas e se foram estendidas além da cena (passo 16)                                                                                                                                                                                                                                                                                                                                |
| `technospheres`      | `{ profile (none, full, mnemo, hoplo), mnemospheres: { id, name, classCatalog, skills: { catalog, level }[], heroic, notes }[], hoplospheres: { id, catalog, notes }[], slots: { [itemId]: { space (alpha, beta, gamma, delta), spheres: string[] } }, integrated: string[] }`; a API também mexe (baú do grupo) (passo 16)                                                                                                             |
| `vehicle`            | `{ frame (exoskeleton, mecha, mount ou null), piloting, present, damaged, heart (damage, shield ou null), modules: { id, catalog, name, active, hand (main, off ou null), option, rare: { type, change, attributes, quality } ou null, notes }[] }`: o Veículo Pessoal do Pilot (passo 17)                                                                                                                                              |
| `learned` (passo 16) | ganhou os tipos `gift` (Dons Psíquicos) e `therioform` (terioformas)                                                                                                                                                                                                                                                                                                                                                                    |
| `camp`               | `{ chosen: string[], active: { id, activity, from, note, used }[], done }`: Atividades de Acampamento, benefícios ativos até o descanso (passo 14)                                                                                                                                                                                                                                                                                      |
| `notes.text`         | anotações (como no D&D e no CoC)                                                                                                                                                                                                                                                                                                                                                                                                        |

O número de ataque, dano, Defense, HP máximo e afins sai sempre do motor; o `data` só guarda escolhas e valores atuais.
Os Clocks compartilhados não ficam na ficha: são da campanha (ver o passo deles).

## O que o sorteador precisava ganhar

Feito nos passos 2 e 3, menos o dano (passos 6 e 8).

- **Check de dois dados de tamanhos diferentes:** a fórmula `1d8+1d10` (com modificador) já é aceita; falta o
  `check` saber que é um Check do Fabula Ultima (os dois atributos e, quando houver, a Difficulty ou a Defense alvo).
- **Gravado pelo servidor:** o HR, se foi **Critical Success** (dois dados iguais, 6 ou mais) e se foi **Fumble** (dois
  1), e, com Difficulty, se passou. Mesmas contas no front e no back (como `NivelDeSucesso.cs` do CoC).
- **Rolar de novo invocando um Trait:** um ou os dois dados, quantas vezes quiser, gravado com o original (como o
  Forçar do CoC); a ficha desconta 1 Fabula Point por vez. Bloqueado depois de Fumble.
- **Somar um Bond:** +força ao resultado, uma vez por Check, gravado na rolagem.
- **Dano:** HR + n, calculado pelo front a partir do HR gravado (sem nova rolagem).
- Pedido do mestre: Check com Difficulty, Opposed (empate repete) e Group (Support Checks contra 10).

## O que reaproveitar do CoC

- **Definição do sistema** (`registro.ts`, `DefinicaoDeSistema`): cards, layout, abas do celular, `testes`,
  `depoisDeRolar`, `variante` para a ficha simplificada de NPC.
- **Assistente de criação** no mesmo molde (só na memória, "Próximo" mostra o que falta, passos anteriores clicáveis).
- **Bandeja e pedido de teste** (`PedirTesteDoD100.tsx` e `CardDoPedido.tsx` como molde para o pedido de Check, oposto
  e de grupo), alerta e histórico.
- **Regras da mesa** com chaves em `rule_options.optionalRules` (`fu.*`), sem migration.
- **Ficha simplificada de NPC** pela `variante`.
- **Tour próprio** (id novo na API, como o `character_coc`).
- **Avisos em `/creditos`**, numa seção própria.

## Atlas Natural Fantasy (classes e opções) (passo 14)

Feito em 20/12/2026. Atlas Natural Fantasy (Jambô, PT-BR), p. 109–169 do livro (PDF + 2). Decisões e pendências em `passos/passo-14.md`.

- **Classes e Heroic Skills:** Floralist, Gourmet, Invoker e Merchant sempre disponíveis (23 classes no total). 21 Heroic Skills novas (`livro: 'natural-fantasy'`), lembretes, com os ids das classes do Techno reservados (`esper`, `mutant`, `pilot`; os requisitos passam a valer no passo 16). `HeroicSkill.skills` aceita várias Skills exigidas (For a Better Future).
- **Regras da mesa:** novo `fu.campActivities`. Peculiaridades seguem em `fu.quirks`. O card Acampamento aparece com a regra ou com a Peculiaridade Big Bro.
- **Card "Atlas Natural Fantasy"** (`natural`, aba Classes): Jardim (20 magissementes, plantar por 20 MP, Relógio de Germinação de 4 seções, fim do turno com o efeito exato, Graft, Dedo Verde, remover com Tree of Life), Receitas (ingredientes com sabor sorteado no servidor ou digitado, compra a 10 ou 20 z, 15 combinações descobertas pelo d12, preparar iguaria de 2 ou 3 ingredientes, Rodízio e Especialidade da Casa), Invocações (mananciais da cena marcados pelo jogador, invocações liberadas pelo NP, 5 MP + 10 por alvo extra, bônus dos níveis 20 e 40) e Comércio (Pontos de Comércio, assentamentos e prosperidade).
- **Card "Atividades de Acampamento"** (`acampamento`, aba HP e conflito): as 15 atividades, "Fazer" aplica o que a ficha sabe (Colheita dá ingredientes, Exploração dá IP e zenit) e guarda o benefício ativo até Descansar; com alvo aliado, `POST /api/characters/{id}/camp-benefits` grava o benefício na ficha dele.
- **Motor:** a magissemente plantada soma Resistências, imunidade a status e dado um tamanho maior; Precise Dosage deixa HP e MP irem até 150% (volta ao máximo no "Fim da cena"); Wall of Thorns e Inner Wellspring dão Resistências; Survivor (+5 PV e PM, itens marciais ou +2 PI) e Talking Beast (+2 Defense e Magic Defense sem armadura) entram nas contas; Descansar limpa os benefícios de acampamento e os usos únicos; "Fim da cena" limpa jardim, mananciais e Rodízio.
- **Peculiaridades:** 10 novas no catálogo (Ancient Weapon, Awakened, Talking Beast, Mysterious Grimoire, Reluctant Heir, Big Bro, Traveling Workshop, Fey Outcast, Survivor, A Long Dream), com contadores e escolhas; as outras cinco do capítulo (Cursed, Arboreal, Elemental Core, Robot, Flight) já existiam.
- **Armas personalizadas:** 7 famílias (14 armas) do Natural Fantasy no mesmo seletor; o tipo de dano das raras agora vem do exemplo.
- **Assistente:** 18 Personagens Clássicos do Natural Fantasy e um passo "Natural Fantasy" (10 ingredientes aleatórios do Gourmet, magissementes, 2 atividades de acampamento) só quando a classe ou a regra está ativa; Merchant começa com 2 Pontos de Comércio.
- **API:** `GET /api/campaigns/{id}/camp-allies` e `POST /api/characters/{id}/camp-benefits`.

## Atlas Techno Fantasy: classes e opções (passo 16)

- **Classes:** Esper, Mutant e Pilot (`classes/esper.ts`, `mutant.ts`, `pilot.ts`; `livro: 'techno-fantasy'`) e 18 Heroic Skills novas. O Pilot traz só o texto: o Veículo Pessoal (módulos e estrutura) fica para o passo 17.
- **Card "Atlas Techno Fantasy"** (`cards/Techno.tsx`): Dons Psíquicos do Esper (9 dons, custo 5 MP × seções do Relógio Mental, mínimo 5; "Usar" cobra o MP e avança o relógio) e terioformas do Mutant (12 formas, manifestar custa um terço dos PV atuais, até 2 ou 3 com Greater Theriomorphosis, estender por 10 MP, encerrar). O Relógio Mental e as terioformas ativas zeram no fim da cena (estendidas ficam).
- **Peculiaridades novas** (11, em `atlas/peculiaridades.ts`) e **14 armas personalizadas** do Techno (7 famílias, básica e rara) em `atlas/armasPersonalizadas.ts`.
- **Tecnosferas (regra da mesa):** modo único em Regras da mesa: Desligado, Completo, Integradas, Só mnemosferas ou Só hoplosferas (chaves `fu.technospheres.*`); mais uma classe liberada além da lista recomendada (`fu.technospheres.extraClass:<id>`). Funções puras em `techno/tecnosferas.ts`.
- **Card "Tecnosferas"** (`cards/Tecnosferas.tsx`): mnemosferas (classe da lista recomendada ou a extra, poderes até nível 5, Heroic Skill ao dominar), hoplosferas (36 do catálogo), espaços α/β/γ/δ dos itens com encaixe, integradas (1 + nível/15) e avisos. No modo restrito, o equipar bloqueia arma que não é personalizada e escudo; o que já estava equipado só recebe aviso.
- **No motor:** mnemosferas dos itens equipados e das integradas somam SL e Heroic Skills; hoplosferas somam Defense, Magic Defense, Initiative, Accuracy, imunidades, afinidades, dado maior e tipo de dano da arma; modos Completo e Só mnemosferas dão +5 PV e PM; Completo e Só hoplosferas liberam armas marciais de corpo a corpo e à distância.
- **Baú do grupo:** tabela `campaign_technospheres`; o mestre guarda e apaga esferas; mestre e jogador passam esferas entre o baú e a ficha (jogador só a própria). Detalhes em `api/README.md`.
- **Fora deste passo:** Veículo Pessoal do Pilot e Familiar do Diabolista.

## Veículos (Techno Fantasy) (passo 17)

- **Veículo Pessoal** (`techno/veiculo.ts`, `cards/Veiculo.tsx`, dentro do card "Atlas Techno Fantasy"): estrutura Exoesqueleto, Mecha ou Montaria (escolhida uma vez, travada com módulos), módulos de armadura (4), arma (17, com o Escudo) e suporte (14) mais 14 exemplos raros (p. 86 a 87; o brief falava em 16), versão rara de módulo de arma e armadura (+100 z por tipo de dano, +100 z de Accuracy, +4 de dano por +200 z, atributos de Accuracy, Quality), veículos prontos (8 da p. 164). Limites: 1 + 2 × NP módulos e 3 + NP ativos (só avisam). Suporte do mesmo nome não repete; Aéreo conta 2; arma exclusiva trava as outras; Escudo só em Exoesqueleto e Mecha.
- **Pilotando** (interruptor manual): o módulo de armadura ativo define Defense e Magic Defense, os módulos de arma ocupam as mãos (itens virtuais `vm:<id>` no motor, nunca gravados em `equipment`) e entram nos Ataques com Accuracy e dano da ficha; suportes dão +2 (Mira Avançada), Defense (Aerowitzer), resistência (Antielemento) e lembretes. Sem HP próprio: "danificado", Consertar custa 100 × NP z.
- **Poderes do Pilot** (os cinco do passo 16): Compressão Tecnológica (2 IP, grátis no Exoesqueleto), Configuração Flexível (painel "Trocar módulos", até SL de cada lado), Coração no Motor (10 MP, grátis na Montaria; mais dano, menos dano ou sair de slow/weak), Pulso Firme (MIG no lugar do menor dado nas armas do veículo) e Veículo Pessoal.
- **Veículo de Grupo** (API): tabela `campaign_vehicles` (migration `VeiculosDoGrupo`), até 5 por campanha, nível de 5 a 60; qualquer membro cria e edita, o mestre atualiza no porto (nível = maior nível do grupo), liga o modo veículo e apaga. Em batalha: PV máximo = PV da ficha × tripulantes, Crisis na metade, rende com 0 PV; cada jogador marca tripulante (`crew`) ou individual (`solo`, só Pilot). PM e IP saem da ficha de quem controla. Seção "Veículos" na campanha e bloco "Veículo de Grupo" no card Techno da ficha.
- **Modelo de NPC simplificado** (`fu/npc/`): `modelo.ts` (atributos, PV, PM, Defense, afinidades, ataques, feitiços, regras; perfis comum e de veículo), `FichaDeNpc.tsx` (editor e resumo) e o modelo Gladsheimr. O passo 18 reaproveita (ver a seção NPCs e Vilões).
- **Naves** (p. 79): serviços interplanetário (60 z) e interestelar (100 z) e 4 transportes espaciais em `servicos.ts`. Comprar nave não cria Veículo de Grupo. Veículos inimigos: passo 18 (NPC construto).

## NPCs e Vilões (passo 18)

Feito em 20/12/2026. Decisões, pulos e pendências em `passos/passo-18.md`.

- **NPC da campanha** = ficha do mestre com `data.kind = 'npc'` e o bloco `npc` (`fu/npc/ficha.ts` lê a ficha como o modelo de NPC de `npc/modelo.ts`). Variante da definição (`index.ts`, `variante`): cards NPC, Traços e espécie, Vilão e Pontos de Ultima, HP e MP, Ataques e feitiços, Status, Conflito (o mesmo do passo 9: Receber dano, afinidades da espécie e da ficha, status e imunidades), Atributos, Defesas, Checks, Clocks, Anotações. "Duplicar" cria outra ficha igual.
- **Estudar:** chave de rolagem `study` (INS + INS, Check aberto), preso ao NPC (`studyNpc`). O servidor grava o NPC na rolagem e devolve só o que a faixa libera: 7+ posto, espécie, PV e PM; 10+ Traços, atributos, Defense, M. Defense e afinidades; 13+ ataques e feitiços básicos. Fumble não revela nada. Só NPC com `npc.inScene` pode ser estudado; quem rolou e o mestre leem o resultado. Escalonar (ou mudar a ficha) sobe `studyEpoch` e libera um novo Estudo.
- **Vilão:** `npc.villain.tier` (menor 5, maior 10, supremo 15 Pontos de Ultima, que não recarregam), `ultima` (null = cheios) e `spent` (contador da sessão, só do mestre, vale XP). Evocar Traço (4 Traços, `npc.traits`) gasta 1 ponto e refaz os dados; Fuga e Recuperação (limpa condições, +50 PM) gastam 1. Com 0 pontos vira NPC comum até escalonar (menor → maior → supremo, devolve os pontos). Escalonar e "Vilão entra em cena" dão +1 Fabula Point em cada ficha de jogador.
- **Espécies** (`npc/especies.ts`): construto, demônio, elemental, fera, humanoide, monstro, morto-vivo e planta, com afinidades, imunidades e escolhas (`npc.choices`) do livro, p. 304–305.
- **Posto:** Campeão tem "soldados substituídos" (`npc.replaces`); PV, PM, poderes, turnos e Iniciativa saem da conta. Aumento de atributo em 20/40/60 (`npc.raises`), um passo de dado.
- **Catálogo** (`npc/catalogo.ts`): 16 poderes e 15 feitiços de NPC do livro-base, com resumo nosso; criador livre continua.
- **Familiar do Diabolist** (`familiar`, `familiarHp`): bloco no card Techno quando a Peculiaridade é Diabolist; demônio nível 5, sem Iniciativa, 2 ataques, +3 em Accuracy e Magic, PV 5 × dado de MIG + metade do nível do dono, poder extra em 20 e 40.
- **Veículo inimigo:** NPC construto marcado `npc.vehicle`; criado pelo "Novo NPC" do mestre (assistente com a escolha NPC/Vilão, veículo ou ficha completa).
- **API:** `RollsController` `GET campaigns/{id}/rolls/{rollId}/study`; `CharactersController` `GET campaigns/{id}/study-targets` e `POST campaigns/{id}/villain-enters` (só o mestre); Traço 4 (`extra`) nas rolagens do Fabula Ultima.
- **Regras da mesa novas** (`rule_options.optionalRules`): `fu.buyFeatures` (botão Encomendar), `fu.failEvoke` (+1 Fabula Point, uma vez por cena, `conflict.failEvoked`), `fu.initialBonds` (Bond inicial de uma emoção no assistente) e `fu.costlySuccess` (lembrete nos Checks).

## Bestiário pronto (passo 19)

Feito em 20/12/2026. Decisões, pulos e pendências em `passos/passo-19.md`.

- **Catálogo** (`fu/bestiario/`, dados em TypeScript): 56 criaturas do livro básico (`criaturas1.ts`, `criaturas2.ts`), 2 Exemplos de Chefes (`chefes.ts`: Ângela com duas lanternas e o relógio "Do pó viemos"; Tubarão-espinho) e os 15 vilões dos Atlas (`viloes-high.ts`, `viloes-natural.ts`, `viloes-techno.ts`), com todas as fichas de cada grupo (fases, aliados, partes) e os relógios. Só nomes e números; efeitos e descrições em texto nosso, termos de regra em inglês no código e nomes de criaturas como no livro em PT-BR. Os Antagonistas Ambientais do Natural Fantasy não entram.
- **Tela:** botão "Bestiário" na seção Fichas da campanha (só o mestre, só `fu`), com as abas Criaturas, Chefes e Vilões, busca por nome e filtro por espécie e nível. "Criar" faz a cópia na campanha (`criar.ts`): ficha de NPC comum, sem ligação com o modelo; criatura nasce Soldado (o mestre promove no controle do passo 18); chefe e vilão criam todas as fichas do grupo e os relógios. O vilão leva o tipo (menor 5, maior 10, supremo 15 Pontos de Ultima) só na ficha principal; as outras trazem um lembrete da reserva compartilhada. O jogador só vê o que estudar (passo 18).
- **Números do livro:** os PV, PM, Iniciativa, Defesa e Defesa Mágica do livro já trazem poderes e equipamento. O NPC ganhou `npc.adjust` (`hp`, `mp`, `initiative`, `defense`, `magicDefense`, somados à conta do passo 18; no `EstudoDeNpc.cs` também) e o feitiço ganhou `accuracy` (bônus no Magic Check). Ao criar, o ajuste é "valor do livro − conta do modelo", e a ficha bate com o livro e continua editável (campo "Ajustes de poderes e equipamento" no editor do NPC). A cópia não recalcula nada do nível.
- **PV e PM máximos (ajustes):** `npc.adjust.powerHp` e `powerMp` (poderes do NPC) somam antes de a patente multiplicar; `hp` e
  `mp`, no valor final. `maxAdjust` (`hp`, `mp`) guarda mudanças permanentes do personagem. O motor soma o Anel de Cebolas e
  o Oricalco pelo `rare.example`. Subir de nível grava os PV e PM atuais: só os máximos sobem.

## Materiais e fabricação (Atlas Natural Fantasy) (passo 15)

Feito em 20/12/2026. Decisões, pulos e pendências em `passos/passo-15.md`.

- **Regra da mesa** `fu.materials` (desligada por padrão): o card "Materiais e fabricação" some quando desligada.
- **Materiais:** itens de uso único, 500 a 3.000 zenit (aviso, não bloqueio, fora disso). Compra pelo valor cheio, venda pela metade, uso pelo valor total (por inteiro, a sobra se perde). Duas formas: na ficha de cada PJ (`data.materials`) e no estoque da campanha (tabela `campaign_materials`); o mestre move entre os dois pela API (`give` e `take`). Sem materiais para NPC.
- **Gerador:** Natureza animal (d10) ou Outra natureza (d10), Descritor elemental (d6) e Outros descritores (d10); o servidor rola cada tabela (histórico) e sugere o nome; o valor é digitado. Listas em português escritas pelo projeto (palavras soltas), não o texto exato do Atlas.
- **Outras fontes:** "Destruir item e receber material" (valor = custo do item) e "Criar material" (teto nível × 30 z). Pontos de Comércio não são controlados.
- **Projects:** "Pagar com materiais" (valor total) e material como ingrediente especial (não paga o custo).
- **Fabricação de itens raros:** precisa de artesão NPC (cobra 10% do custo em zenit), artefato ou PJ inventor ou com ofício (aviso sem Tinkerer). Esboço pelo criador de Rare Item (e Arma Personalizada), custo até 60 × o maior nível dos PJs (acima só avisa). Materiais com valor total ≥ custo (menor bloqueia; a sobra se perde, com aviso). O jogador envia um pedido; o mestre aprova (materiais e taxa saem, o item entra na mochila com "Fabricado com ...") ou recusa na tela.
- **API:** `materials` (CRUD, `give`, `take`) e `crafting-requests` (listar, pedir, `approve`, `reject`, cancelar); tempo real `MaterialsChanged` e `CraftingRequestChanged`.

## Tour, celular, créditos, docs finais e PR (passo 20)

Feito em 20/12/2026. Relatório em `passos/passo-20.md`.

- **Tour:** id `character_fu` na API (`RPGuild.Domain.Tours.Tour.FichaFu`, sem migration: a lista é fixa no código) e em `NomeDoTour`. Definição em `web/src/features/tours/definicoes/characterFu.ts`: `tourDaFichaDoFu` (16 passos: Atributos, Checks, histórico e invocações, topo do celular, HP e MP, Bonds, Classes, Equipamento, Feitiços, Conflito, Clocks, lápis, Organizar ficha, "i", bandeja e documentos) e `tourDoNpcDoFu` (11 passos: ficha do NPC, Villain e Ultima Points, ataques e feitiços, HP e MP, Conflito, Clocks e os cinco passos comuns). Os dois usam o mesmo id e a versão 1 (ver um conta como ver o outro). Cards com `tour`: `fu-atributos`, `fu-checks`, `fu-medidas`, `fu-bonds`, `fu-classes`, `fu-equipamento`, `fu-feiticos`, `fu-conflito`, `fu-clocks` e, no NPC, `fu-npc`, `fu-vilao`, `fu-acoes-npc`. Passo sem alvo é pulado (topo só no celular; Feitiços só com classe que os ensina).
- **Celular (375 px):** abas, topo fixo, alerta da rolagem, assistente e Clocks conferidos em claro e escuro, sem rolagem horizontal. O topo da ficha de NPC não mostra mais IP e FP (que o NPC não tem): mostra "UP" (Ultima Points) quando é Villain.
- **`/creditos`:** seção "Fabula Ultima" em inglês com o aviso da seção 6 ("RPGuild is an independent production by The RPGuild Team…"), "RPGuild requires the Fabula Ultima Core Rulebook." e o link do PDF da licença; parágrafo em português. Sem aviso de conteúdo de IA (decisão do Matheus, mesmo com a licença pedindo). Sem logo "Fabula Ultima Mod".
- **Limites:** nada de regra nova. O formato do `data` não mudou.

## O que ficou de fora dos passos 6 a 19

Feito em 20/12/2026. Lista, decisões e pendências em `passos/passo-pendencias.md` (respostas do Matheus: 1 B, 2 A, 3 A, 4 A, 5 A).

- **`data` novo:** `settlement` (povoado atual e Prosperidade), `recipes.received` (iguarias enviadas por outra ficha), `npc.villain.sharedWith`, `sharedUltima` e `owed` (Pontos de Ultima compartilhados), `npc.environmental`, `invoker.boost` (Five Wellsprings), `gadgets.magispheres` e `familiarMp`.
- **API:**
  - `POST characters/{id}/delicacies` (iguaria do Gourmet), `GET campaigns/{id}/zero-partners` e `POST characters/{id}/zero-combined` (Poderes Zero Combinados).
  - Na arma do ataque: `noHighRoll` (duas armas, HR 0 no dano) e `untyped` (Arcano da Espada).
- **Front:**
  - `fu/acoes.ts` e `cards/AcoesDasSkills.tsx`: Skills de ação do livro básico e as ações dos Gadgets.
  - `natural/comercio.ts`: `custoEmZenit`.
  - `npc/ficha.ts`: Ultima compartilhado.
  - `bestiario/criar.ts`: `criarAntagonistaAmbiental`.

## Passos

Roteiro concluído em 20/12/2026 (PR #54 para a `main`). Cada passo coube numa conversa; dividir não cortou escopo.
Modelo padrão: Sonnet 5.5, esforço médio.

| Passo | Objetivo                                                                                                                                                                                        | Fica fora                               | Depende de | Modelo                                                              | Situação |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------- | ------------------------------------------------------------------- | -------- |
| 0     | Branch, sistema `fu` ativo, ficha placeholder, esta especificação                                                                                                                               | Ficha real                              | —          | Sonnet                                                              | Feito    |
| 0b    | Especificação conferida com o livro básico, inclusões no roteiro, glossário PT-BR ↔ inglês                                                                                                      | Código                                  | 0          | Sonnet                                                              | Feito    |
| 1     | Ficha e motor base: Traits, nível e XP, atributos com status, HP/MP/IP (atuais e máximos sem classe), Defense e Magic Defense sem equipamento, Fabula Points, Bonds, anotações; cards e celular | Classes, equipamento, rolagens novas    | 0b         | Sonnet                                                              | Feito    |
| 2     | Sorteador: Check de dois dados no servidor (HR, Critical, Fumble, Difficulty gravados), rolar pela ficha, alerta e histórico, invocar Trait (rolar de novo) e Bond                              | Pedido do mestre                        | 1          | Sonnet                                                              | Feito    |
| 3     | Bandeja e pedido do mestre: Check com Difficulty, Opposed e Group pelo card do pedido; Initiative do conflito                                                                                   | Combate                                 | 2          | Sonnet                                                              | Feito    |
| 4     | Lista das 15 classes do livro básico: Free Benefits, as cinco Skills de cada uma com limite e Heroic Skills (dados em TypeScript); card de classes na ficha                                     | Efeito das Skills nos números           | 1          | Sonnet                                                              | Feito    |
| 5     | Motor das classes: Free Benefits e Skills que mudam números (HP, MP, IP, Defense, Initiative, Accuracy), subir de nível (XP, níveis 20 e 40, limite de três classes), Mastery e Heroic Skill    | Classes dos Atlas                       | 4          | Opus: muita regra cruzada entre classes, Skills e números derivados | Feito    |
| 6     | Equipamento e inventário: Basic Weapons, Armor, Shields, acessórios, zenit, itens de IP, equipar (marcial pela classe), Accuracy e dano rolados pela ficha                                      | Rare Items                              | 2, 5       | Sonnet                                                              | Feito    |
| 7     | Rare Items: item base + Qualities do livro, custo, efeitos simples no motor                                                                                                                     | Custom Weapons                          | 6          | Sonnet                                                              | Feito    |
| 8     | Feitiços: listas do Elementalist, Entropist e Spiritist, custo de MP, Magic Check e dano, Rituals; Arcanos do Arcanist                                                                          | Feitiços dos Atlas                      | 2, 5       | Sonnet                                                              | Feito    |
| 9     | Conflito na ficha: Crisis, Surrender e Sacrifice, descanso, itens de IP, status pela ficha, afinidades no dano, Opportunities                                                                   | Clocks                                  | 6, 8       | Sonnet                                                              | Feito    |
| 10    | Clocks compartilhados: Clocks da campanha (4 a 12 seções), criados e avançados pelo mestre, vistos por todos em tempo real (API, migration, SignalR e um card na campanha e na ficha)           | Clocks automáticos pelos Checks         | 2          | Sonnet                                                              | Feito    |
| 11    | Assistente de criação: Traits, atributos (três perfis), duas ou três classes e Skills até o nível 5, Bonds, equipamento com 500 zenit e 2d6 × 10, resumo                                        | Atlas                                   | 5, 6, 8    | Sonnet                                                              | Feito    |
| 12    | Projects do livro básico (custos, ingrediente, defeito, progresso diário) e transporte/serviços                                                                                                 | Fabricação do Natural Fantasy, veículos | 6          | Sonnet                                                              | Feito    |
| 13    | Atlas High Fantasy: Chanter, Commander, Dancer, Symbolist, Heroic Skills novas, Quirks, Zero Powers, Custom Weapons                                                                             | Outros Atlas                            | 5, 6       | Sonnet                                                              | Feito    |
| 14    | Atlas Natural Fantasy: Floralist, Gourmet, Invoker, Merchant, Heroic Skills novas, Quirks, Camp Activities                                                                                      | Materiais e fabricação                  | 13         | Sonnet                                                              | Feito    |
| 15    | Natural Fantasy: materiais e fabricação, com o gerador de materiais                                                                                                                             | —                                       | 12, 14     | Sonnet                                                              | Feito    |
| 16    | Atlas Techno Fantasy: Esper, Mutant, Pilot, Heroic Skills novas, Quirks, Technospheres                                                                                                          | Veículos                                | 13         | Sonnet                                                              | Feito    |
| 17    | Veículos do Techno Fantasy: veículos do Pilot, batalhas em escala de veículo e Veículo de Grupo                                                                                                 | —                                       | 16, 10     | Sonnet                                                              | Feito    |
| 18    | NPCs e Villains: ficha simplificada, Rank (Soldier, Elite, Champion), espécies, afinidades, NPC Spells e poderes de NPC, Study, Ultima Points; regras da mesa (`fu.*`)                          | Bestiário pronto                        | 9          | Sonnet                                                              | Feito    |
| 19    | Bestiário pronto: criaturas do capítulo 5, Exemplos de Chefes e os vilões dos três Atlas, para o mestre criar NPC na campanha                                                                   | —                                       | 18         | Sonnet                                                              | Feito    |
| 20    | Tour próprio da ficha, celular revisado, `/creditos` com os avisos, docs finais e PR para a `main`                                                                                              | —                                       | todos      | Sonnet                                                              | Feito    |

## Roteiro de conferência

**Sistema inteiro (passo 20; no PC e em 375 px, claro e escuro):**

1. Criar uma campanha de Fabula Ultima; ligar as regras da mesa desejadas (Rare Items na criação, Materiais, Tecnosferas, Quirks, Zero Powers, Atividades de Acampamento).
2. Criar um personagem pelo assistente (com e sem Personagem Clássico) e conferir o resumo: HP, MP, IP, Defense, Magic Defense e Initiative.
3. Abrir a ficha: o tour abre sozinho uma vez; o botão "Tour" o repete. No celular, ele troca de aba sozinho.
4. Rolar Checks pela ficha (com DL, Checks frequentes), invocar Trait e Bond no histórico; rolar pela bandeja; pedido do mestre (DL, Open, Opposed, Group) e Iniciativa.
5. Subir de nível (classe nova, Skill, Mastery no 10 com Heroic Skill; atributo no 20 e no 40).
6. Equipamento: comprar, equipar, atacar um alvo do conflito; Rare Item pelo criador e por encomenda; itens de IP.
7. Feitiços: aprender, lançar um ofensivo em dois alvos; Ritual; Arcanos.
8. Conflito: Tomar dano com afinidade, status do efeito, Crisis, Surrender, Sacrifice, Guard e descanso.
9. Clocks: o mestre cria, avança e esconde; a ficha do jogador vê mudar na hora; "Aplicar num Clock" pelo histórico.
10. Projects e Gadgets; serviços e transporte.
11. Atlas: classes do High (Chanter, Commander, Dancer, Symbolist), do Natural (Floralist, Gourmet, Invoker, Merchant, Materiais e fabricação, Acampamento) e do Techno (Esper, Mutant, Pilot com veículo, Tecnosferas); Veículo de Grupo.
12. NPCs: "Novo NPC" (NPC ou Vilão, veículo inimigo, ficha completa); Rank, espécie, Villain com Ultima Points; "Vilão entra em cena"; Estudar pelo jogador; Bestiário (criatura, chefe e vilão com relógios).
13. `/creditos`: a seção Fabula Ultima com o aviso em inglês, a linha "requires" e o link da licença.

**Passo 2 (Checks):**

1. Rolar Checks pela ficha com e sem DL: HR no alerta e, com DL, se passou.
2. Invocar Trait duas vezes no mesmo Check e um Bond: 1 Fabula Point por vez; o Bond só uma vez.
3. Rolar pela bandeja "Da ficha", com DL e com +2.
4. Conferir no histórico da campanha o HR e o resultado.

**Passo 3 (pedido do mestre):**

1. Mestre e dois jogadores na mesma campanha de Fabula Ultima.
2. Pedido simples (DL 13), Open, Opposed contra um NPC do mestre e Group com dois apoios (um com Bond): o card soma certo; o líder espera os apoios.
3. Empate no Opposed: "Empate: repitam o Check" e "Pedir de novo" no histórico.
4. Iniciativa do conflito com um NPC de Initiative 12: o card diz que lado começa.

**Passo 5 (classes no motor e subir de nível):**

1. Recriar à mão um Personagem Clássico do livro (ex.: Apostador, p. 172: Entropist 2, Rogue 2 com Dodge, Weaponmaster 1, DEX d10, MIG d6, INS d8, WLP d8) e comparar: HP 40, MP 50, IP 8, Defense 11 (sem equipamento), Initiative 0.
2. Subir de nível três vezes, uma delas com classe nova (a quarta classe não dominada aparece desligada).
3. Levar uma classe ao 10 e ver a Heroic Skill; do 19 para o 20, a janela pede o atributo.

## Verificação

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build`.
- API: testes unitários e de integração (Docker) a cada passo.
- Teste ajustado no passo 0: `SistemasTests.ListarSistemas` agora espera o Fabula Ultima ativo.
