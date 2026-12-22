# Call of Cthulhu (7ª edição) no RPGuild

Especificação viva do sistema. Cada passo atualiza a seção dele e a tabela de andamento.
Branch: `feature/call-of-cthulhu` (saiu da `main` em 09/12/2026). Commits a cada avanço; PR só no fim.

## Decisões

| Assunto        | Decisão                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Edição         | 7ª edição, com a tradução em português do livro básico como fonte (nomes de perícias, ocupações e armas).                                           |
| Slug           | `coc` (já existia em `game_systems`, inativo). Ativado na migration `CallOfCthulhuETemaDoSistema`.                                                  |
| Nome na tela   | "Call of Cthulhu".                                                                                                                                  |
| Escopo         | Sistema completo: ficha, motor, rolagens d100, criação, sanidade, saúde, combate, magia, fase de desenvolvimento, regras da mesa, NPCs e criaturas. |
| Fora do escopo | Perseguições, regras do Pulp Cthulhu e qualquer texto copiado do livro.                                                                             |
| Motor          | Igual ao D&D: as contas ficam no front (`web/src/features/fichas/sistemas/coc/`); o servidor só sorteia os dados.                                   |
| Dados          | O sorteador da API ganha o d100 com dados de bônus e de penalidade (passo 2).                                                                       |
| Tema           | Nenhum: o CoC usa o visual padrão do site (decisão de 09/12/2026). O tema dossiê saiu no passo 4.                                                   |

## Conteúdo e licença

O Call of Cthulhu não tem conteúdo aberto (não há SRD). Usamos regras, números, nomes e custos, que não
são texto do livro, e nunca copiamos descrições.

- **Perícias:** nome e valor base.
- **Ocupações:** nome, perícias da ocupação, faixa de Crédito e fórmula de pontos.
- **Armas:** lista pronta com nome e números (dano, alcance, ataques por rodada, munição, falha).
- **Magias:** nome, custos (PM, Sanidade, POD), tempo de conjuração e um resumo curto do efeito, escrito com
  palavras próprias.
- Jogador e mestre podem colar qualquer texto nas próprias fichas: isso fica com eles, não no catálogo.
- A página `/creditos` traz o aviso exigido pela Política de Material de Fã da Chaosium (passo 7). A política não cobre
  "software, apps e virtual tabletops" baixados ou instalados; fichas e geradores pela web são permitidos (ver o relatório
  do passo 7). Decisão do Matheus (11/12/2026): o RPGuild segue como está, por ser um site gratuito em que nada é
  baixado nem instalado.

## Ficha (passo 1)

Código em `web/src/features/fichas/sistemas/coc/` (registrado em `sistemas/registro.ts`).

### Formato do `data` (versão 1)

| Chave                                 | O que guarda                                                                                                                      |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `identity`                            | `occupation`, `age` (ou null), `gender`, `residence`, `birthplace`                                                                |
| `characteristics`                     | `str`, `con`, `siz`, `dex`, `app`, `int`, `pow`, `edu` (0 a 999; ficha nova: 50)                                                  |
| `hp.current`, `magic.current`         | os atuais; null = cheio (o máximo calculado)                                                                                      |
| `sanity.current`, `sanity.starting`   | atual e inicial; null = o POD                                                                                                     |
| `sanity.dayStart`, `sanity.lossToday` | SAN no começo do dia de jogo (null = não começou) e a perda do dia (passo 4)                                                      |
| `sanity.episodes`                     | surtos e delírios, texto livre (passo 4)                                                                                          |
| `luck.current`                        | a Sorte (0 a 99)                                                                                                                  |
| `skills`                              | perícias da ficha padrão por chave: `{ value, improve }`; `value` null = a base                                                   |
| `otherSkills`                         | especializações e incomuns: `{ id, group, name, base, value, improve }`                                                           |
| `status`                              | `majorWound`, `unconscious`, `dying`, `stabilized`, `dead`, `temporaryInsanity`, `indefiniteInsanity`, `permanentInsanity`        |
| `finances`                            | `cash`, `assets`, `spendingLevel` (texto livre; a tabela da época aparece como sugestão)                                          |
| `possessions`                         | `{ id, name, notes }`                                                                                                             |
| `weapons`                             | armas: `{ id, catalog, name, skill, damage, db, impale, range, attacks, capacity, loaded, malfunction, jammed, notes }` (passo 5) |
| `armor`                               | `{ points, name }` (passo 5)                                                                                                      |
| `spells`                              | feitiços: `{ id, catalog, name, mp, san, pow, castingTime, summary, notes, cast }` (passo 5)                                      |
| `backstory`                           | os dez campos dos antecedentes e `keyConnection` (o campo marcado como conexão-chave)                                             |

As anotações ficam em `notes.text`, como no D&D.

### Motor (`regras.ts`)

- Metade e um quinto de tudo (testes Difícil e Extremo).
- PV máximo = (CON + TAM) / 10; PM máximo = POD / 5; Sanidade máxima = 99 − Mythos; Sanidade inicial = POD.
- Dano Extra e Corpo pela Tabela 1 (FOR + TAM), com +1D6 e +1 de Corpo a cada 80 acima de 524.
- MOV 7, 8 ou 9 (FOR, DES e TAM), −1 por década a partir dos 40 anos.
- Bases: Esquivar = metade da DES; Língua (Nativa) = EDU.
- Usar Computadores e Eletrônica só aparecem na era moderna (ou se já têm valor).
- Finanças pela Tabela II (dinheiro em mãos, patrimônio e nível de gastos por Nível de Crédito e época).
- Saúde e Sanidade: ver o passo 4.

### Cards

Características, Sorte e magia, Pontos de vida, Sanidade, Combate (Dano Extra, Corpo, MOV, Esquivar,
Lutar), Perícias (com busca e marca de melhoria), Especializações e outras perícias, Finanças,
Equipamento e pertences, Antecedentes e anotações. No celular: Investigador, Saúde, Perícias,
Pertences e História.

Tudo rola 1d100 contra o valor; os níveis de sucesso vêm do passo 2.

### Época

`ruleOptions.era` da campanha (`"1920s"` ou `"modern"`; null = anos 1920), escolhida pelo mestre nas
Regras da mesa. Só o Call of Cthulhu mostra o seletor; o 4d6 e o PV rolado aparecem só no D&D.

## Rolagens d100 (passo 2)

Decisões do Matheus: o nível de sucesso é gravado com a rolagem (o front manda o valor, o servidor
grava o nível a partir do d100 que ele sorteou, com as mesmas contas do front); o teste oposto é um
pedido do mestre com dois lados; o combinado é um pedido com duas perícias; Forçar tem o campo
"como forçou". Nada muda no D&D.

### API (sem migration: tudo no JSONB `teste`)

- `POST /rolls`: `bonusDice` / `penaltyDice` (0 a 2; um anula o outro) no único `1d100`, que vira
  `1d100bX` / `1d100pX`. Cada dado de `dice` é uma dezena somada às unidades; fica a menor (bônus) ou
  a maior (penalidade). O termo traz `bonusDice` / `penaltyDice`.
- `check.target` (o valor): o servidor grava `check.level` (`critical`, `extreme`, `hard`, `regular`,
  `failure`, `fumble`). `check.second` = combinado (o nível na segunda perícia também).
- Forçar: `pushedFrom` + `pushNote`; a original ganha `pushedBy` (`RollUpdated`). 409 `cannot_push`.
- Gastar Sorte: `POST /campaigns/{id}/rolls/{rollId}/luck {points}` → `luckSpent`,
  `levelBeforeLuck` e o novo `level` (nunca crítico), com o `RollUpdated`. 409 `cannot_spend_luck`.
- Pedido: tipos `luck` e `sanity`; `difficulty` (todos veem); `second` (combinado); `opposed:
{userId, type, key, label}` (o outro lado, jogador ou o mestre com NPC). O chamado traz
  `roll.check` (com valor e nível) e `roll.characterName`.
- Código: `FormulaDeDados.cs` (bX/pX), `NivelDeSucesso.cs`, `RolagemService.cs` (forçar, Sorte),
  `PedidoDeTesteService.cs` e `ContratosDaBandeja.cs`; testes em `D100DoCocTests.cs`.

### Front

- `features/rolagens/niveis.ts`: níveis, nomes, dificuldade, vencedor do oposto, quem pode forçar e
  gastar Sorte. `AcoesDoD100.tsx`: os botões e as janelas de Forçar e Gastar Sorte.
- `PedirTesteDoD100.tsx`: o pedido do mestre no CoC. `CardDoPedido.tsx`: dificuldade, nível, ✓/✗,
  quem venceu, NPC do mestre e dados extras.
- Ficha: seletor −2 a +2 no painel ROLAGENS; nível no alerta e no histórico; Forçar e Gastar Sorte
  na última rolagem; marca de melhoria automática (`depoisDeRolar` em `coc/testes.ts`).

### Regras e limites

- Forçar: só perícia e característica, só fracasso (desastre não), uma vez, sem Sorte gasta, não no
  oposto. A consequência do fracasso forçado é do mestre (o app não faz nada).
- Sorte: perícia, característica e ataque (passo 5), depois de um fracasso, uma vez por rolagem, não em crítico,
  desastre ou teste forçado; o resultado não vira crítico. O interruptor da regra é do passo 6.
- Marca de melhoria: só perícia, só sucesso, sem dado de bônus, sem Sorte gasta, fora de Mythos e
  Crédito e fora do oposto (o vencedor marca à mão).
- Oposto: vence o maior nível; empate pelo maior valor; dois fracassos, ninguém vence. No combate (passo 5),
  o empate vai para quem esquiva ou, no contra-ataque, para quem atacou.

## Criação passo a passo (passo 3)

Decisões do Matheus: características roladas no servidor uma vez só (distribuir pontos fica para as
regras opcionais do passo 6); idade aplicada pelo assistente, com as rolagens no servidor; catálogo de
ocupações estático no front; equipamento = dinheiro pela Tabela II e pertences livres; o mestre cria
NPC com "Ocupação livre" e sem travas de pontos sobrando ou de faixa de Crédito; Jornalista e Piloto
seguem o livro original em inglês (na tradução, as perícias delas repetem as de Investigador de polícia
e Parapsicólogo). Sem mudança na API.

### Código

- `coc/ocupacoes.ts`: as 30 ocupações da p. 40–41 (nome, uma frase nossa, Lovecraftiana, época, faixa
  de Crédito, fórmula de pontos e vagas). Vaga = lista para escolher uma, ou `qualquer`. Opção =
  chave da ficha padrão ou `grupo:Especialização` (`grupo:` vazio = qualquer especialização do grupo).
- `coc/criacao/estado.ts`: o estado (só na memória), a tabela de idade, as contas (EDU com melhorias,
  características finais, pontos da ocupação, base de cada perícia, valor final) e `montarFicha`.
- `coc/criacao/passos.ts`: os passos e as pendências. `Assistente.tsx` e um arquivo por grupo de
  passos (`PassoCaracteristicas`, `PassoOcupacao`, `PassoPericias`, `PassoHistoria`, `Resumo`).
- Registrado como `AssistenteDeCriacao` em `coc/index.ts`.

### Regras aplicadas

- Rolagem das características: `POST /rolls` sem ficha, `3d6` (FOR, CON, DES, APA, POD), `2d6` (TAM,
  INT, EDU) e `3d6` (Sorte), na ordem; o front faz × 5 e (2d6 + 6) × 5. Uma vez só.
- Troca de valores: depois de rolar, o jogador clica em dois valores dos mesmos dados e eles trocam de
  lugar (FOR, CON, DES, APA e POD entre si; TAM, INT e EDU entre si; a Sorte não troca). Trocar zera os
  pontos que a idade tira, para escolher de novo.
- Idade 15 a 90, tabela da p. 32: 15–19 tira 5 de FOR/TAM e 5 de EDU e rola a Sorte de novo (fica a
  maior); 20–39, 1 melhoria; 40+, 2 a 4 melhorias, tira 5/10/20/40/80 de FOR/CON/DES (o jogador
  escolhe de onde) e 5/10/15/20/25 de APA. Melhoria: d100 maior que a EDU atual soma 1d10 (teto 99).
  As rolagens da faixa saem de uma vez (`3d6` ou `1d100+1d10` por melhoria); depois disso a idade só
  muda dentro da faixa. MOV pela idade vem do motor.
- Pontos da ocupação pela fórmula; quando há "ou", usa a maior característica. Vão nas perícias das
  vagas e no Nível de Crédito, que precisa ficar na faixa. Interesse pessoal: INT × 2 em qualquer
  perícia, menos Mythos e Crédito. Nenhuma perícia passa de 99 na criação. Pontos sobrando travam o
  jogador.
- Base das especializações: a das sugestões do livro (`textos.ts`) ou a do grupo (Arte e Ofício 5,
  Sobrevivência 10, as outras 1).

### O que vai para o `data`

`identity` (ocupação, idade, gênero, residência, nascimento), `characteristics` finais,
`sanity.starting` = POD, `luck.current`, `skills` só com as que ganharam pontos (`value` = base +
pontos), `otherSkills` com as especializações da ocupação e as que ganharam pontos (`value` null quando
ficou na base), `finances` com os textos da Tabela II, `possessions` e os seis primeiros campos de
`backstory` com a `keyConnection`. PV, PM e Sanidade atuais ficam null (cheios).

## Sanidade e saúde (passo 4)

Decisões (opções recomendadas; ver o relatório do passo): teste de INT rolado sozinho pelo servidor
quando a perda é de 5 ou mais; "dia de jogo" por contador na ficha com "Novo dia"; venenos fora (o
mestre aplica como dano comum); a preferência de tema saiu da API (migration
`RemovePreferenciasDeTemaNaCampanha`, que apaga `campaign_preferences`).

### Tema removido

Saíram `lib/temaDoSistema.ts`, `styles/temas/coc.css`, a letra Special Elite, o card APARÊNCIA (a
engrenagem do jogador voltou a ser "Sair da campanha"), as cores próprias de dado e bandeja e, na API,
`GET`/`PUT /api/campaigns/{id}/my-preferences` com `PreferenciasNaCampanha`.

### API (sem migration nova para as regras: tudo no JSONB `teste`)

- `POST /rolls`: `check.sanityLoss` ("1/1d6") num teste `sanity` com `target`, e `check.intTarget`.
  O servidor (`PerdaDeSanidade.cs`) rola o lado do nível (passou: esquerda; falhou: direita;
  desastre: o máximo da direita) e grava `check.sanityLoss: {formula, applied, amount, dice, max?,
intCheck?}`. Perda de 5 ou mais com `intTarget`: rola o d100 da INT junto (`intCheck: {target,
rolled, level}`).
- Pedido: `check.sanityLoss` no teste de Sanidade simples; a resposta precisa vir com a mesma perda.
- Testes em `PerdaDeSanidadeTests.cs`.

### Front

- `coc/regras.ts`: `perderSanidade` (desconta até 0, soma na perda do dia, liga temporária quando o
  INT passou, indefinida quando a perda do dia chega a um quinto da SAN do começo do dia, permanente
  em 0), `novoDia`, `mudarMythos` (SAN máxima e atual caem na hora), `sofrerDano`, `curar`,
  `primeirosSocorros`, `medicina`, `falhouMorrendo`, `diaDeRecuperacao`, `semanaDeRecuperacao`.
- `coc/testes.ts`: o teste de Sanidade leva a INT; `depoisDeRolar` aplica `check.sanityLoss` (pela
  ficha, pela bandeja e pelo pedido).
- `coc/cards/Saude.tsx`: PV (dano e cura por número ou fórmula, avisos de lesão grave com "Rolar CON",
  morrendo com "Rolar CON da rodada" e "Primeiros Socorros deram certo", estabilizado com "Rolar CON
  da hora" e "Medicina deu certo", morto; Cuidados: Primeiros Socorros +1, Medicina +1D3, "Passou um
  dia" sem lesão grave, "Fim da semana: CON" com ela) e Sanidade (perda com "TESTE DE SAN" ou "PERDER"
  sem teste, perda de hoje e "Novo dia", avisos de insanidade com "Passou"/"Recuperou-se", surtos e
  delírios). Os avisos usam o `cn-aviso` da ficha do D&D.
- Lesão grave: dano ≥ metade do PV máximo, arredondando para cima (com 15 PV, 8, como no livro).
- Resumo do mestre na campanha: o estado mais grave depois da SAN.
- Fora: venenos, recuperar Sanidade (passo 6), Sanidade de criaturas (passo 6).

## Combate e magia (passo 5)

Decisões (opções recomendadas, sem resposta até o fim do passo): combate pela ficha e pela bandeja, o
mestre conduz e a ordem sai pela DES; o mestre pede o combate e o defensor responde com Esquivar ou
Contra-atacar; armas e feitiços no front; tomos do Mythos fora.

### Formato

Campos novos no `data` versão 1, com valor padrão (sem mudar a versão): `weapons`, `armor` e `spells`
(ver a tabela do passo 1). `skill` da arma é a chave da perícia ou `grupo:Nome` de uma especialização;
`db` é `full`, `half` ou `none`; `loaded` null = cheia. Custos dos feitiços são fórmulas (`"1d6"`,
`"5"`) ou vazios.

### API (sem migration: tudo no JSONB `teste`)

- d2 e d3 viraram dados válidos (no 3D aparecem como d6). Corrige o "1d3" da Medicina e o "0/1d3" de
  Sanidade do passo 4, que davam 400.
- `check.difficulty` (`regular`, `hard`, `extreme`) no teste enviado pela ficha; precisa de `target`.
  O nível sai normal e o texto diz se passou na dificuldade.
- Pedido: `check.combat` (`attacker` ou `defender`, o papel do lado A) num oposto; a resposta aceita
  `skill` ou `attack` com `target`.
- Ataque não se força (`RegrasDeRolagem.TestesSemForcar`); Sorte pode.
- Testes em `CombateDoCocTests.cs`.

### Front

- `coc/armas.ts`: as armas da Tabela XVII, com nome, perícia, dano, alcance, usos, munição e pane;
  `coc/feiticos.ts`: os feitiços do livro com resumo em palavras nossas e custos.
- `coc/combate.ts`: perícia da arma, faixas de alcance, ajustes do ataque (mirou, queima-roupa, alvo
  cercado, penalidade), dano com metade do Dano Extra, dano extremo (empala: base + máximo; senão o
  máximo), manobra (diferença de Corpo de 3 ou mais não dá), armadura, ordem por DES (+50 com arma de
  fogo pronta), custos e pagamento da conjuração (falta de PM vira dano em PV), +1 PM por hora.
- `coc/testes.ts`: ataque, dano, dano extremo e conjuração; depois do ataque, munição −1, pane quando
  a rolagem chega ao número da arma (só arma de fogo) e marca de melhoria na perícia.
- Cards `Armas e armadura` (`cards/Armas.tsx`) e `Magias` (`cards/Magias.tsx`); dano no card de Saúde
  desconta a armadura. No celular, aba Combate com os dois.
- Bandeja: pedido "Combate" (quem ataca, quem defende, ordem por DES); no card do pedido o jogador
  escolhe a perícia de luta ou Esquivar; o feed diz quem acertou e pede o dano.

### Limites

- O pedido de combate é corpo a corpo; arma de fogo rola pela ficha, sem defesa.
- Rajadas e tiro automático, conjuração forçada (×1D6) e tomos do Mythos ficam fora.
- Sem marca de melhoria no oposto e no combate (o vencedor marca à mão).

## Desenvolvimento, regras da mesa e NPCs (passo 6)

Decisões (Matheus, 11/12/2026): o mestre abre a fase de desenvolvimento e cada jogador rola a sua; o
NPC escolhe "ficha simplificada" ao ser criado; sem catálogo de criaturas (o mestre preenche); regras
opcionais: limite de perícia na criação, Calejado pelo Mythos, Sorte para ficar consciente e os dois
falham no Lutar, além de gastar Sorte, recuperar Sorte e a forma de gerar características.

### Formato

Campos novos no `data` versão 1, com valor padrão (sem mudar a versão):

- `kind`: `investigator` (padrão) ou `creature` (ficha simplificada).
- `creature`: `{ type, hpMax, mpMax, move, damageBonus, build, attacksPerRound, sanityLoss, hidden }`;
  números null = a conta do investigador; `hidden` = características que a criatura não tem.
- `development`: `{ phase, log }`; `phase` é a fase do mestre já feita, `log` guarda até 20 fases
  `{ id, at, text }`.
- `status.mythosHardened` (Calejado) e `status.luckRounds` (rodadas de pé com Sorte).
- `weapons[].chance`: chance própria do ataque (criaturas); null = a perícia.

Regras da mesa em `rule_options.optionalRules` (JSONB, sem migration): `coc.spendLuck`,
`coc.recoverLuck`, `coc.skillCap75`, `coc.mythosHardened`, `coc.luckConscious`, `coc.fightingBothHit` e
`coc.chars.<roll|arrange|pointBuy|quick>` (forma de gerar). Campanha nova de CoC já nasce com as duas
de Sorte.

### API

- `PUT /campaigns/{id}/development-phase` com `{ open }` (só o mestre): grava a hora em
  `ruleOptions.developmentPhase` (ou null) e avisa a mesa como mudança de regras.
- Gastar Sorte responde 409 (`cannot_spend_luck`) quando a mesa não usa `coc.spendLuck`.

### Front

- `coc/regrasDaMesa.ts`: as chaves e `useRegrasDoCoc`. Regras da mesa (página da campanha) ganha os
  chips da forma de gerar, as seis chaves e a linha da fase de desenvolvimento.
- `cards/Desenvolvimento.tsx`: aviso no card de perícias, rolagem das marcadas (1D100, depois 1D10
  das que subiram, 2D6 de Sanidade para quem chega a 90), Sorte junto se a regra estiver ligada, marcas
  apagadas e registro das fases.
- `cards/RecuperarSanidade.tsx`: recompensa, autoajuda (dado de bônus com a conexão-chave),
  psicoterapia e tratamento da insanidade indefinida, sem passar da máxima.
- Saúde: Sorte para ficar de pé (1, 2, 4, 8…); Calejado marca sozinho quando o Mythos passa da SAN e
  corta a perda pela metade (para baixo).
- Bandeja: "os dois falham" no contra-ataque vira os dois acertando.
- Criação: limite de 75 (menos Crédito) e as formas rolar, rolar e distribuir, comprar com pontos e
  valores prontos.
- NPC: escolha do tipo ao criar; a ficha simplificada tem cards próprios (`cards/Criatura.tsx`),
  ataques com chance própria e o botão que leva a perda de SAN para o pedido da bandeja.

### Limites

- Calejado corta a perda na ficha; o teste de INT do surto, no servidor, usa a perda inteira.
- Formas de gerar 1, 2 e 6 do livro, "acostumando-se com o horrível" e locais atingidos ficam fora.

## Tour, celular, créditos e docs (passo 7)

Decisões do Matheus (11/12/2026): tour próprio da ficha do CoC (id novo na API, `character_coc`); PR para a `main`.

### Tour

- API: `character_coc` na lista fixa (`RPGuild.Domain.Tours.Tour.FichaCoc`); sem migration (a coluna já é texto).
- Front: `features/tours/definicoes/characterCoc.ts`, com duas listas e o mesmo id e versão: `tourDaFichaDoCoc`
  (investigador) e `tourDaCriaturaDoCoc` (ficha simplificada, ligada pela `variante`). A definição do sistema ganhou
  `tour` (sem ele, vale o `character` do D&D).
- Passos do investigador: características, perícias, aviso da fase de desenvolvimento (só com a fase aberta),
  bônus/penalidade e histórico, topo fixo (só no celular), PV, Sanidade, armas, magias, editar, organizar, dica,
  bandeja e documentos. Do NPC: ficha simplificada, PV, perda de SAN ao ver, ataques, magias, rolagens, editar,
  organizar, dica, bandeja e documentos. Passo sem alvo é pulado; no celular, o passo troca de aba até achar o alvo.
- Alvos: o campo `tour` dos cards (`coc-caracteristicas`, `coc-pericias`, `coc-pv`, `coc-sanidade`, `coc-armas`,
  `coc-magias`, `coc-criatura`, `coc-horror`), agora também nas abas do celular, e `coc-fase` no aviso da fase.

### Celular e visual

- Conferido em 375 px: as seis abas do investigador e as três do NPC sem rolagem lateral, topo fixo com PV, SAN,
  Sorte (rola ao tocar) e PM, alerta da rolagem com o nível de sucesso legível.
- Assistente de criação: a coluna "Dados" da tabela das características some abaixo de 640 px (estourava a largura
  em 375 px); os dados rolados continuam na lista acima da tabela.
- Visual: o CoC usa só os componentes e as cores do site, em claro e escuro (o tema dossiê saiu no passo 4).

### `/creditos`

Seção "Call of Cthulhu" com o aviso da Política de Material de Fã da Chaosium no texto dela (versão de 13/10/2023,
em inglês, com "website" no lugar do tipo de obra), um parágrafo em português (marca registrada da Chaosium, o que
usamos do livro, link da política) e um título "Dungeons & Dragons" na parte do SRD. É o único lugar do site com o
aviso.

### Roteiro de conferência (CoC inteiro)

Numa campanha de Call of Cthulhu, com um mestre e um jogador amigos:

1. Jogador: Nova ficha → assistente (rolar características, idade, ocupação, pontos, história) → criar.
2. Ficha: rolar uma característica e uma perícia com +1 e −1; forçar um fracasso; gastar Sorte num fracasso.
3. Mestre: na bandeja, pedir um teste com dificuldade Difícil, um oposto contra um NPC e um teste de SAN com perda;
   o jogador responde pelo card do pedido.
4. Jogador: perder Sanidade pela ficha (TESTE DE SAN), tomar dano até a lesão grave, curar, Primeiros Socorros.
5. Combate: mestre pede combate; jogador esquiva ou contra-ataca; atacar com arma de fogo pela ficha e rolar o dano;
   conjurar um feitiço e ver PM e SAN descontados.
6. Mestre: Regras da mesa → abrir a fase de desenvolvimento; jogador faz a fase pelo aviso no card de Perícias.
7. Mestre: Novo NPC → Ficha simplificada; PEDIR TESTE DE SAN pelo card da criatura.
8. Celular (375 px): abas, topo fixo, alerta da rolagem, assistente e tour.
9. Modo claro e escuro na ficha, na campanha e na bandeja.
10. `/creditos`: a seção do Call of Cthulhu.

## Passos

| Passo | O que entra                                                                                                                     | Situação |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 0     | Branch, sistema ativo, base do tema por sistema, preferência de tema, esta especificação                                        | Feito    |
| 1     | Ficha e motor (características, derivados, perícias, Crédito, Mitos, antecedentes, equipamento) e o visual completo do tema     | Feito    |
| 2     | Rolagens d100 (servidor, ficha, bandeja, níveis de sucesso, forçar, Sorte, oposto, combinado, pedido do mestre com dificuldade) | Feito    |
| 3     | Criação passo a passo                                                                                                           | Feito    |
| 4     | Tirar o tema; Sanidade e saúde                                                                                                  | Feito    |
| 5     | Combate e magia                                                                                                                 | Feito    |
| 6     | Fase de desenvolvimento, regras da mesa e NPCs/criaturas                                                                        | Feito    |
| 7     | Tour, celular, `/creditos` e docs finais                                                                                        | Feito    |

## Verificação

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build`.
- API: testes unitários a cada passo; a de integração (Docker) rodou no passo 4 e no passo 7 (435 passando), no ambiente do Claude.
- Teste ajustado no passo 0: `SistemasTests.ListarSistemas` agora espera o Call of Cthulhu ativo.
- Conferência na tela: Claude (local, com Playwright) e Matheus; roteiro na seção do passo 7.
