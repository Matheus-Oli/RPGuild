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
| Tema           | Visual próprio (dossiê dos anos 1920) em tudo que é da campanha; cada pessoa pode desligar o dela.                                                  |

## Conteúdo e licença

O Call of Cthulhu não tem conteúdo aberto (não há SRD). Usamos regras, números, nomes e custos, que não
são texto do livro, e nunca copiamos descrições.

- **Perícias:** nome e valor base.
- **Ocupações:** nome, perícias da ocupação, faixa de Crédito e fórmula de pontos.
- **Armas:** lista pronta com nome e números (dano, alcance, ataques por rodada, munição, falha).
- **Magias:** nome, custos (PM, Sanidade, POD), tempo de conjuração e um resumo curto do efeito, escrito com
  palavras próprias.
- Jogador e mestre podem colar qualquer texto nas próprias fichas: isso fica com eles, não no catálogo.
- A página `/creditos` traz o aviso exigido pela Política de Material de Fã da Chaosium (passo 7).

## Tema do sistema

- `web/src/lib/temaDoSistema.ts`: a lista de sistemas com tema e o hook `useTemaDoSistemaNaTela` (no
  `SiteLayout`). Nas rotas `/campanhas/:id/*` ele põe `data-tema-sistema="<slug>"` no `<html>` quando o
  sistema tem tema e a pessoa não o desligou.
- `web/src/styles/temas/coc.css`: troca as variáveis de cor e a letra dos títulos (Special Elite) só em
  `.conteudo-do-site` (o conteúdo da página) e nas janelas presas ao `<body>` (modais, menus suspensos,
  avisos). Menu e rodapé continuam no tema do site. Tem versão clara e escura.
- Interruptor "Usar o visual de Call of Cthulhu", no card APARÊNCIA:
  - mestre: nas Configurações da campanha, abaixo das Regras da mesa;
  - jogador: a engrenagem vira "Configurações", com a Aparência em cima e a saída da campanha embaixo;
  - não aparece em sistema sem tema (o D&D já usa o tema do site).
- API (por pessoa e por campanha, tabela `campaign_preferences`; sem linha = ligado):
  - `GET /api/campaigns/{id}/my-preferences` → `{ useSystemTheme }` (mestre ou jogador; 404 para quem não é da campanha);
  - `PUT /api/campaigns/{id}/my-preferences` com `{ useSystemTheme }` (obrigatório) → as preferências gravadas.

## Ficha (passo 1)

Código em `web/src/features/fichas/sistemas/coc/` (registrado em `sistemas/registro.ts`).

### Formato do `data` (versão 1)

| Chave                               | O que guarda                                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `identity`                          | `occupation`, `age` (ou null), `gender`, `residence`, `birthplace`                                   |
| `characteristics`                   | `str`, `con`, `siz`, `dex`, `app`, `int`, `pow`, `edu` (0 a 999; ficha nova: 50)                     |
| `hp.current`, `magic.current`       | os atuais; null = cheio (o máximo calculado)                                                         |
| `sanity.current`, `sanity.starting` | atual e inicial; null = o POD                                                                        |
| `luck.current`                      | a Sorte (0 a 99)                                                                                     |
| `skills`                            | perícias da ficha padrão por chave: `{ value, improve }`; `value` null = a base                      |
| `otherSkills`                       | especializações e incomuns: `{ id, group, name, base, value, improve }`                              |
| `status`                            | `majorWound`, `unconscious`, `dying`, `temporaryInsanity`, `indefiniteInsanity`, `permanentInsanity` |
| `finances`                          | `cash`, `assets`, `spendingLevel` (texto livre; a tabela da época aparece como sugestão)             |
| `possessions`                       | `{ id, name, notes }`                                                                                |
| `backstory`                         | os dez campos dos antecedentes e `keyConnection` (o campo marcado como conexão-chave)                |

As anotações ficam em `notes.text`, como no D&D.

### Motor (`regras.ts`)

- Metade e um quinto de tudo (testes Difícil e Extremo).
- PV máximo = (CON + TAM) / 10; PM máximo = POD / 5; Sanidade máxima = 99 − Mythos; Sanidade inicial = POD.
- Dano Extra e Corpo pela Tabela 1 (FOR + TAM), com +1D6 e +1 de Corpo a cada 80 acima de 524.
- MOV 7, 8 ou 9 (FOR, DES e TAM), −1 por década a partir dos 40 anos.
- Bases: Esquivar = metade da DES; Língua (Nativa) = EDU.
- Usar Computadores e Eletrônica só aparecem na era moderna (ou se já têm valor).
- Finanças pela Tabela II (dinheiro em mãos, patrimônio e nível de gastos por Nível de Crédito e época).
- Dano de uma vez ≥ metade do PV máximo marca ferimento grave; PV 0 marca morrendo (com ferimento grave)
  ou inconsciente (sem). O resto da saúde e da sanidade vem no passo 4.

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
- Cores: dado em osso envelhecido e bandeja verde para quem nunca escolheu as suas (só com o tema
  ligado).

### Regras e limites

- Forçar: só perícia e característica, só fracasso (desastre não), uma vez, sem Sorte gasta, não no
  oposto. A consequência do fracasso forçado é do mestre (o app não faz nada).
- Sorte: só perícia e característica, depois de um fracasso, uma vez por rolagem, não em crítico,
  desastre ou teste forçado; o resultado não vira crítico. O interruptor da regra é do passo 6.
- Marca de melhoria: só perícia, só sucesso, sem dado de bônus, sem Sorte gasta, fora de Mythos e
  Crédito e fora do oposto (o vencedor marca à mão).
- Oposto: vence o maior nível; empate pelo maior valor; dois fracassos, ninguém vence. O desempate do
  combate é do passo 5.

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

## Passos

| Passo | O que entra                                                                                                                     | Situação |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 0     | Branch, sistema ativo, base do tema por sistema, preferência de tema, esta especificação                                        | Feito    |
| 1     | Ficha e motor (características, derivados, perícias, Crédito, Mitos, antecedentes, equipamento) e o visual completo do tema     | Feito    |
| 2     | Rolagens d100 (servidor, ficha, bandeja, níveis de sucesso, forçar, Sorte, oposto, combinado, pedido do mestre com dificuldade) | Feito    |
| 3     | Criação passo a passo                                                                                                           | Feito    |
| 4     | Sanidade e saúde                                                                                                                | A fazer  |
| 5     | Combate e magia                                                                                                                 | A fazer  |
| 6     | Fase de desenvolvimento, regras da mesa e NPCs/criaturas                                                                        | A fazer  |
| 7     | Tour, celular, `/creditos` e docs finais                                                                                        | A fazer  |

## Verificação

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build`.
- API: testes unitários a cada passo; a suíte de integração (precisa do Docker) roda no PC do Matheus.
- Teste ajustado no passo 0: `SistemasTests.ListarSistemas` agora espera o Call of Cthulhu ativo.
- Conferência na tela: Matheus.
