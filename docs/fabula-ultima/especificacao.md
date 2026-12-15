# Fabula Ultima no RPGuild

Especificação viva do sistema. Cada passo atualiza a seção dele e a tabela de andamento.
Branch: `feature/fabula-ultima` (saiu da `main` em 15/12/2026). Commits a cada avanço; PR para a `main` só no fim.

## Decisões

| Assunto      | Decisão                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sistema      | Fabula Ultima. Slug `fu` (novo em `game_systems`, id 6), ativado na migration `FabulaUltimaAtivo`.                                                              |
| Nome na tela | "Fabula Ultima".                                                                                                                                                |
| Escopo       | Livro básico + os três Atlas (High Fantasy, Techno Fantasy, Natural Fantasy).                                                                                   |
| Idioma       | Termos do jogo em inglês (classes, Skills, armas, armaduras, feitiços, atributos, status); interface, dicas e explicações em português.                         |
| Licença      | Fabula Ultima Third-Party Tabletop License 1.0 (ver "Conteúdo e licença").                                                                                      |
| Motor        | Igual ao D&D e ao CoC: as contas ficam no front (`web/src/features/fichas/sistemas/fu/`); o servidor só sorteia os dados.                                       |
| Listas       | Classes, Skills, equipamento e feitiços ficam no front (TypeScript), sem catálogo no back, como no CoC.                                                         |
| Tema         | Nenhum: visual padrão do site.                                                                                                                                  |
| Seletores    | Nunca `<select>` nativo; seletor novo usa o componente `Escolha`.                                                                                               |
| Avisos       | Em `/creditos`, em inglês: não afiliação com Need Games e Rooster Games, "requer o Fabula Ultima Core Rulebook" e link da licença. Sem aviso de conteúdo de IA. |

## Escopo

**Entra:** tudo o que a ficha, a mesa e o mestre usam do livro básico (atributos, status, HP/MP/IP, Defense, Magic
Defense, Initiative, Checks, níveis, as 15 classes com Skills e Heroic Skills, equipamento básico, Rare Items, feitiços,
Fabula Points, Ultima Points, Bonds, Identity/Theme/Origin, Clocks, NPCs e Villains) e as opções de personagem dos
Atlas:

- **High Fantasy:** as classes novas (Chanter, Commander, Dancer, Symbolist), Heroic Skills novas, Custom Weapons,
  Quirks, Zero Powers e Rare Items.
- **Natural Fantasy:** as classes novas (Floralist, Gourmet, Invoker, Merchant), Heroic Skills novas, Custom Weapons,
  Quirks, Camp Activities e Rare Items.
- **Techno Fantasy:** as classes novas (Esper, Mutant, Pilot), Heroic Skills novas, Custom Weapons, Quirks,
  Technospheres e Rare Items.

Os nomes das classes dos Atlas acima são os da edição em inglês; os PDFs que temos são da tradução brasileira
(Jambô), então cada nome em inglês é conferido no passo que trouxer o conteúdo.

**Fica fora:** cenários, locais e facções dos Atlas (capítulo "O Mundo"), os vilões prontos dos Atlas e do livro,
bestiário pronto (o mestre preenche os NPCs), batalhas de veículos e Veículo de Grupo (Techno), gerador de materiais e
fabricação (Natural), Artefatos, regras de viagem e de mapa, e qualquer texto copiado dos Atlas.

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
  Skills das classes, Heroic Skills, Rare Item Qualities e NPC Spells podem usar o texto e a terminologia exatos.
- **O resto do livro básico** (feitiços dos jogadores fora das Skills, regras gerais): regras, números e nomes, com
  explicações em palavras nossas.
- **Atlas:** só nomes, números e custos, com resumos escritos com palavras próprias (como no CoC).
- Jogador e mestre podem colar qualquer texto nas próprias fichas: isso fica com eles, não nas listas.
- **`/creditos`** (passo final): o aviso da seção 6 em inglês, "requires the Fabula Ultima Core Rulebook" e o link
  da licença. Sem o aviso de conteúdo de IA (decisão do Matheus).

## Regras centrais que o motor vai cobrir

Resumo para orientar os passos; em dúvida, vale o livro básico. As páginas entram em cada passo.

### Atributos e status

- Quatro atributos: **Dexterity (DEX)**, **Insight (INS)**, **Might (MIG)** e **Willpower (WLP)**, cada um com um
  dado: d6, d8, d10 ou d12. Na criação: Jack of All Trades (d8, d8, d8, d8), Average (d10, d8, d8, d6) ou
  Specialized (d10, d10, d6, d6).
- O dado "base" fica na ficha; o "atual" é o base menos os status: **Slow** (DEX), **Dazed** (INS), **Weak** (MIG),
  **Shaken** (WLP), **Enraged** (DEX e INS) e **Poisoned** (MIG e WLP). Cada status baixa um tamanho, nunca abaixo
  de d6; dois status no mesmo atributo somam.
- Alguns níveis (marcos de nível) deixam subir um atributo um tamanho (até d12).

### HP, MP, IP, Defense e Initiative

- **HP** máximo = 5 × o tamanho do dado base de MIG + nível + bônus de classe/Skills. **Crisis** com HP na metade ou
  menos. HP 0: o personagem cai (Surrender ou Sacrifice).
- **MP** máximo = 5 × o tamanho do dado base de WLP + nível + bônus.
- **IP** (Inventory Points) máximo = 6 + bônus; gastos ao usar itens (Elixir, Remedy, Tonic etc.).
- **Defense** = o tamanho do dado atual de DEX + bônus da armadura e do escudo (armaduras pesadas dão valor fixo);
  **Magic Defense** = o tamanho do dado atual de INS + bônus.
- **Initiative:** modificador da armadura e do escudo (e Skills); o lado que age primeiro sai de um Check de grupo.

### Checks

- Um **Check** rola os dados de **dois atributos** (podem ser o mesmo, ex.: MIG + MIG) e soma modificadores; passa
  com resultado maior ou igual à **Difficulty** (7 fácil, 10 normal, 13 difícil, 16 muito difícil).
- **High Roll (HR):** o maior dos dois dados; soma no dano dos ataques e dos feitiços ofensivos.
- **Critical Success:** os dois dados com o mesmo número, 6 ou mais: sucesso automático e uma **Opportunity**.
- **Fumble:** os dois dados em 1: falha automática; o mestre ganha uma Opportunity.
- **Opposed Check:** os dois lados rolam; vence o maior; empate empata (ou repete, conforme o caso).
- **Group Check:** um líder rola; cada apoio que passa numa Difficulty dá +1 ao líder.
- **Open Check:** sem Difficulty; o resultado diz o quanto foi bem.
- **Accuracy Check** (ataque) contra Defense e **Magic Check** (feitiço) contra Magic Defense; dano = HR + o dano da
  arma ou do feitiço, com tipo (physical, air, bolt, dark, earth, fire, ice, light, poison) e afinidades
  (vulnerável, resistente, imune, absorve).
- **Fabula Point:** invocar um Trait (Identity, Theme, Origin) ou um Bond para rolar de novo um ou os dois dados.

### Níveis, classes e Skills

- Nível do personagem de 5 a 50 (começa no 5); o nível é a soma dos níveis de classe.
- Cada classe vai até o nível 10; cada nível de classe dá uma Skill (ou um nível a mais numa Skill que acumula).
- Ao começar uma classe: o bônus livre (HP, MP ou IP) e, em algumas, o uso de armas e armaduras marciais ou o Ritual.
- **Heroic Skill:** ao dominar uma classe (nível 10), ganha uma Heroic Skill que cumpra os requisitos.
- Experiência: XP por sessão; a cada 10 XP, um nível.

### Fabula Points, Ultima Points e Bonds

- **Fabula Points:** começam em 3 a cada sessão (ou o que sobrou, se maior); ganhos com Bonds, Fumbles do mestre,
  Surrender; gastos para rolar de novo, invocar Traits e Bonds e algumas Skills.
- **Ultima Points:** dos Villains (5, 10 ou 15 por escala: minor, major, supreme), para escapar, recuperar e agir.
- **Bonds:** até 6; cada um com até três emoções, uma de cada par (Admiration ou Inferiority, Loyalty ou Mistrust,
  Affection ou Hatred). A força do Bond é o número de emoções (soma no Check ao invocar).

### Identity, Theme e Origin

Três Traits em texto livre na ficha. São o que o jogador invoca com Fabula Points.

### Clocks

Relógios de 4, 6, 8, 10 ou 12 seções, preenchidos pela mesa (progresso de cena, perigo, objetivos dos Villains).

### Inventário e equipamento

- **Zenit** (dinheiro). Começa com 500 menos o equipamento escolhido.
- Mãos (main hand e off hand), armadura e acessório; armas com categoria (arcane, bow, brawling, dagger, firearm,
  flail, heavy, spear, sword, thrown), Accuracy (dois atributos + bônus), dano (HR + n) e tipo; armadura e escudo com
  Defense, Magic Defense e Initiative. Itens marciais pedem a classe que libera.
- **Rare Items:** um item base com uma Quality (a lista do livro) e o custo.
- Itens de IP: Elixir, Remedy, Tonic, Magic Tent etc.

### Feitiços

Das classes que conjuram (Elementalist, Entropist, Spiritist e as dos Atlas): nome, custo de MP, alvo, duração, se é
ofensivo (Magic Check contra Magic Defense) e o efeito. Rituais (Ritualism) e Arcanos (Arcanist) com regras próprias.

### NPCs e Villains

- NPC com Rank: soldier, elite, champion (multiplica HP e ações), atributos, afinidades, ataques, feitiços (NPC
  Spells), Skills de NPC e Study (o Check de INS + INS que revela o NPC).
- Villain com Ultima Points.

## Formato do `data` da ficha (versão 1, proposto)

A confirmar no passo 1. Chaves em inglês, como no D&D e no CoC.

| Chave                | O que guarda                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `version`, `system`  | `1` e `"fu"`                                                                                                                                           |
| `kind`               | `player` (padrão) ou `npc` (ficha simplificada, passo de NPCs)                                                                                         |
| `traits`             | `identity`, `theme`, `origin` (texto livre); `pronouns` opcional                                                                                       |
| `level`, `exp`       | nível (5 a 50) e XP                                                                                                                                    |
| `attributes`         | `dex`, `ins`, `mig`, `wlp`: o dado base (`6`, `8`, `10` ou `12`)                                                                                       |
| `statuses`           | `slow`, `dazed`, `weak`, `shaken`, `enraged`, `poisoned` (booleanos)                                                                                   |
| `hp`, `mp`, `ip`     | `{ current }`; null = cheio (o máximo calculado)                                                                                                       |
| `fabulaPoints`       | número                                                                                                                                                 |
| `bonds`              | `{ id, name, admiration, inferiority, loyalty, mistrust, affection, hatred }` (até 6; um de cada par)                                                  |
| `classes`            | `{ id, catalog, name, level, skills: { catalog, level }[] }` (`catalog` null = classe livre)                                                           |
| `heroicSkills`       | `{ id, catalog, name, notes }`                                                                                                                         |
| `equipment`          | `{ mainHand, offHand, armor, accessory }`: ids de itens do inventário (ou null)                                                                        |
| `inventory`          | `zenit` e `items`: `{ id, catalog, kind, name, cost, quality, notes, ... }` (`kind`: weapon, armor, shield, accessory, other; números do item no item) |
| `spells`             | `{ id, catalog, className, name, mp, target, duration, offensive, notes }`                                                                             |
| `quirk`, `zeroPower` | opções dos Atlas (null quando a mesa não usa)                                                                                                          |
| `notes.text`         | anotações (como no D&D e no CoC)                                                                                                                       |

O número de ataque, dano, Defense, HP máximo e afins sai sempre do motor; o `data` só guarda escolhas e valores atuais.

## O que o sorteador precisa ganhar

- **Check de dois dados de tamanhos diferentes:** a fórmula `1d8+1d10` (com modificador) já é aceita; falta o
  `check` saber que é um Check do Fabula Ultima (os dois atributos e, quando houver, a Difficulty ou a Defense alvo).
- **Gravado pelo servidor:** o HR, se foi **Critical Success** (dois dados iguais, 6 ou mais) e se foi **Fumble** (dois
  1), e, com Difficulty, se passou. Mesmas contas no front e no back (como `NivelDeSucesso.cs` do CoC).
- **Rolar de novo com Fabula Point:** um ou os dois dados, gravado com o original (como o Forçar do CoC), com o
  desconto do ponto feito pela ficha.
- **Dano:** HR + n numa rolagem separada (sem dados), ou já junto do acerto.
- Pedido do mestre: Check com Difficulty, Opposed e Group.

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

## Passos

Roteiro proposto, **a confirmar pelo Matheus**. Cada passo cabe numa conversa; dividir não corta escopo.
Modelo padrão: Sonnet 5.5, esforço médio.

| Passo | Objetivo                                                                                                                                                                                        | Fica fora                                   | Depende de | Modelo                                                              | Situação |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------- | ------------------------------------------------------------------- | -------- |
| 0     | Branch, sistema `fu` ativo, ficha placeholder, esta especificação                                                                                                                               | Ficha real                                  | —          | Sonnet                                                              | Feito    |
| 1     | Ficha e motor base: Traits, nível e XP, atributos com status, HP/MP/IP (atuais e máximos sem classe), Defense e Magic Defense sem equipamento, Fabula Points, Bonds, anotações; cards e celular | Classes, equipamento, rolagens novas        | 0          | Sonnet                                                              | A fazer  |
| 2     | Sorteador: Check de dois dados no servidor (HR, Critical, Fumble, Difficulty gravados), rolar pela ficha, alerta e histórico, rolar de novo com Fabula Point                                    | Pedido do mestre                            | 1          | Sonnet                                                              | A fazer  |
| 3     | Bandeja e pedido do mestre: Check com Difficulty, Opposed e Group pelo card do pedido                                                                                                           | Combate                                     | 2          | Sonnet                                                              | A fazer  |
| 4     | Lista das 15 classes do livro básico: benefícios livres, Skills com níveis e Heroic Skills (dados em TypeScript); card de classes na ficha com escolha de Skills                                | Efeito das Skills nos números               | 1          | Sonnet                                                              | A fazer  |
| 5     | Motor das classes: Skills que mudam números (HP, MP, IP, Defense, Initiative, Accuracy), subir de nível, Heroic Skill ao dominar a classe, marcos de atributo                                   | Classes dos Atlas                           | 4          | Opus: muita regra cruzada entre classes, Skills e números derivados | A fazer  |
| 6     | Equipamento e inventário: Basic Weapons, Armor, Shields, acessórios, zenit, itens de IP, equipar (marcial pela classe), Accuracy e dano rolados pela ficha                                      | Rare Items                                  | 2, 5       | Sonnet                                                              | A fazer  |
| 7     | Rare Items: item base + Quality do livro, custo, efeitos simples no motor                                                                                                                       | Custom Weapons                              | 6          | Sonnet                                                              | A fazer  |
| 8     | Feitiços: listas do Elementalist, Entropist e Spiritist, custo de MP, Magic Check e dano, Ritualism; Arcanos do Arcanist                                                                        | Feitiços dos Atlas                          | 2, 5       | Sonnet                                                              | A fazer  |
| 9     | Conflito na ficha: Crisis, Surrender e Sacrifice, recuperar (descanso, itens), status pela ficha, Opportunity, Clocks                                                                           | Clocks compartilhados (se o Matheus quiser) | 6, 8       | Sonnet                                                              | A fazer  |
| 10    | Assistente de criação: Traits, atributos (três arranjos), classes e Skills até o nível 5, Bonds, equipamento com 500 zenit, resumo                                                              | Atlas                                       | 5, 6, 8    | Sonnet                                                              | A fazer  |
| 11    | Atlas High Fantasy: Chanter, Commander, Dancer, Symbolist, Heroic Skills novas, Quirks, Zero Powers, Custom Weapons                                                                             | Outros Atlas                                | 5, 6       | Sonnet                                                              | A fazer  |
| 12    | Atlas Natural Fantasy: Floralist, Gourmet, Invoker, Merchant, Heroic Skills novas, Quirks, Camp Activities                                                                                      | Fabricação                                  | 11         | Sonnet                                                              | A fazer  |
| 13    | Atlas Techno Fantasy: Esper, Mutant, Pilot, Heroic Skills novas, Quirks, Technospheres                                                                                                          | Veículos                                    | 11         | Sonnet                                                              | A fazer  |
| 14    | Regras da mesa (`fu.*`: Atlas e opções ligados por campanha), NPCs e Villains (ficha simplificada, Rank, afinidades, NPC Spells, Study, Ultima Points)                                          | Bestiário pronto                            | 9          | Sonnet                                                              | A fazer  |
| 15    | Tour próprio da ficha, celular revisado, `/creditos` com os avisos, docs finais e PR para a `main`                                                                                              | —                                           | todos      | Sonnet                                                              | A fazer  |

## Roteiro de conferência

(Preenchido nos próximos passos.)

## Verificação

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build`.
- API: testes unitários e de integração (Docker) a cada passo.
- Teste ajustado no passo 0: `SistemasTests.ListarSistemas` agora espera o Fabula Ultima ativo.
