# Fabula Ultima — Passo 3: Pedido do mestre e Iniciativa

Feito em 16/12/2026, na branch `feature/fabula-ultima`.

## O que entrou

### API (`RPGuild.Application/Rolagens/`)

- `POST /roll-requests` aceita `check.type: "fu_check"` com `dl` (1 a 99, todos veem), `opposed` (o mesmo Check dos dois lados, sem `dl`), `group: {leaderId}` (líder entre os chamados, com pelo menos um apoio) e `initiative: true` (Group Check de `dex+ins` com a `dl` = maior Initiative dos adversários; pode ter só o líder). A chave tem de ser dois atributos; a `dc` do D&D e os campos do Call of Cthulhu não valem.
- Resposta ao pedido: a `dl` da rolagem tem de ser a esperada (a do pedido; no Group Check, 10 para o apoio e nenhuma para o líder). Só o apoio manda `leaderBond` (1 a 3), gravado na rolagem. O líder que rola antes de todos os apoios recebe 409 `leader_waits`.
- Sem migration: tudo no JSON do pedido e da rolagem.

### Front

- **Pedir teste** (`PedirCheckDoFu.tsx`): Check com DL (7, 10, 13, 16 ou outra), Open, Opposed (contra um jogador ou um NPC do mestre), Group (com o líder) e Iniciativa (com a Initiative dos adversários); pedido cego.
- **Card do pedido** (`CardDoPedidoFu.tsx`): tipo, Check, DL, faixa do Open, papel de cada um (líder, apoio · DL 10), resultado de cada um (total, Critical, Fumble, ✓/✗, faixa, Bond com o líder). O apoio escolhe o Bond dele com o líder; o líder vê "AGUARDANDO OS APOIOS"; a Iniciativa soma o modificador de Initiative; −2 / +2.
- **Contas** em `pedidoFu.ts`: vencedor do Opposed (Fumble menor, Critical maior, empate), conta do Group e da Iniciativa (quem começa), faixa do Open.
- **Histórico curto:** a linha do pedido do Fabula Ultima mostra cada resultado e a conta; num Opposed empatado, o mestre tem "Pedir de novo".

## Perguntas ao Matheus (sem resposta até o fim do passo)

O Matheus aceitou as cinco recomendações (16/12/2026) e pediu dois ajustes, já feitos: seguir o livro no Fumble e deixar o mestre esconder a DL.

- Os apoios respondem pelo card, cada um com a sua ficha.
- O apoio escolhe no card o Bond dele com o líder (a outra opção era o mestre digitar).
- O líder só rola depois de todos os apoios.
- Todos veem a DL (como a dificuldade do CoC, não como a CD do D&D).
- Empate no Opposed: o pedido encerra com "Empate: repitam o Check" e o mestre tem "Pedir de novo" (a outra opção era o servidor reabrir os dois lados no mesmo pedido).
- Fumble do Support Check: segue o livro (p. 40), todo Fumble de PJ dá 1 Fabula Point.
- **Esconder a DL** (pedido do Matheus): opção no pedido; a DL vai na `dc`, só o mestre vê a DL e quem passou.

## Como foi verificado

- API: `dotnet test RPGuild.sln -p:NuGetAudit=false`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Endpoints, por script contra a API local (36 conferências, todas certas): pedidos inválidos (chave, DL, campos do CoC, `dc`, líder fora dos chamados, grupo sem apoio, Iniciativa sem DL ou com outro par, Opposed com DL ou com outro Check); Check ND 13 com dois jogadores (DL errada, sem DL e `leaderBond` recusados); Open; Opposed contra NPC; Group com dois apoios (líder antes dos apoios: 409; apoio com a DL do líder e líder com DL ou `leaderBond`: 400); Iniciativa só com o líder; `leaderBond` fora de pedido: 400.
- Front: `tsc -b`, `eslint .`, `prettier --check .` e os dois `vite build` passando. O prerender falha no Windows (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), como antes.
- DL escondida, por script (10 conferências certas: validações, jogador sem `dc` nem `success`, resposta sem DL, `success` do mestre com Critical e Fumble) e na tela (jogador vê "DL escondida"; mestre vê "DL 13 · só você vê" e ✓).
- Tela (local): mestre no PC, claro, pede Group INS + WLP DL 13 com Ana líder (histórico: "Líder 7 + 1 apoio + Bond 2 = 10 · DL 13 · não passou", conferido com os dados), Opposed DEX + MIG contra o NPC dele rolando pelo card ("Venceu Ficha ana"), um Opposed empatado com "Pedir de novo" abrindo o mesmo pedido e a Iniciativa com Initiative 12. Bia, em 375 px e escuro, respondeu a Iniciativa como apoio escolhendo o Bond com Ana; o histórico deu "Líder 8 + 1 apoio + Bond 2 = 11 · DL 12 · não passou · Os adversários começam cada rodada". As outras respostas saíram por script.

## Decisões tomadas fora da lista

- **O líder rola sem DL** e o card compara a soma com a DL do pedido: assim o alerta do líder não diz "não passou" quando o grupo passa. Recomendo manter.
- **"Líder" e "apoio" em português na tela** (são papéis, não nomes de regra); no glossário entraram Leader, Supporting character e Initiative Check como incertos. Recomendo manter em português.
- **No Opposed, os dois lados rolam o mesmo Check** (o livro diz "o mesmo teste de Atributo", p. 48), então o formulário não pede o Check do outro lado, ao contrário do CoC.
- **Iniciativa pode ter só o líder** (um PJ sozinho); o Group Check comum exige pelo menos um apoio.
- **O rótulo da Iniciativa** é "Iniciativa (DEX + INS)".
- **−2 / +2 no card do pedido**, como na bandeja.
- **"Pedir de novo" fica no histórico curto**, só para o mestre e só em Opposed empatado do Fabula Ultima.

## Pontos de atenção

- Como no CoC, o pedido encerra quando todos rolam e o card some: o resultado final (quem venceu, a conta do grupo, quem começa) fica na linha do histórico curto. Enquanto falta alguém, o card mostra o parcial.
- O modificador de Initiative ainda é 0 para todos (armadura, escudo e Skills chegam nos passos 5 e 6).
- Se um apoio invocar um Trait depois de o líder rolar, a conta muda com a rolagem nova (o card e o histórico recalculam).
