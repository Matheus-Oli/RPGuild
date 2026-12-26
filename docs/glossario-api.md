# Glossário do contrato da API em inglês

A referência do contrato da API em inglês: o nome antigo (em português) e o novo de cada campo, parâmetro e valor. **Aplicado no PR do módulo "Contrato da API em inglês"**, com as migrations `ContratoEmInglesValores` e `ContratoEmInglesJson`, que convertem os dados já gravados.

**Muda:** nomes dos campos do JSON (corpo e resposta), parâmetros de query, valores fixos (enums), chaves de extensão dos ProblemDetails, payloads dos eventos SignalR, tipos e chaves de `dados` das notificações e das atividades, e o JSON que a API devolve do banco como está (`resultados` e `teste` das rolagens, `teste` do pedido). Os valores das colunas de texto do banco também passaram para o inglês (os nomes de tabelas e colunas não mudam).

**Não muda:** rotas (menos `PUT /documents/{id}/diario`, que virou `/journal`) e nomes de eventos e métodos do hub, tabelas e colunas do banco, classes e métodos C#, `title`/`detail` dos erros (PT-BR), textos de e-mail, nomes gerados para o usuário (pasta "Documentos - ex player {nick}") e o JSON livre do usuário (`dados` e `anotacoes` da ficha, `layout`, `conteudo` do documento: só o nome do campo muda, o conteúdo não).

**Convenções:** campos em camelCase; valores fixos em snake_case; mestre → `gm`, jogador → `player`, ficha → `character`, sessão → `session`, campanha → `campaign`, bandeja → `tray`, pedido de teste → `rollRequest`, convidados → `invitees`.

## Comuns

Aparecem em vários módulos: cada um está listado só aqui.

| Onde | Antigo | Novo |
| --- | --- | --- |
| Pessoa em todo lugar (`{userId, nome, nick, avatarUrl}`), sistema, pasta, ficha, campanha | `nome` | `name` |
| Pessoa em todo lugar, `PerfilResponse`, convites, sessões, documentos, rolagens | `userId`, `nick`, `avatarUrl`, `id` | iguais |
| Perfil, `PUT /me`, ficha (`retratoPath`), campanha (`capaPath`, `bannerPath`) | `avatarPath` | igual |
| Sessão, próxima sessão, onde paramos, diário, documento, conflito, notificações, atividades | `titulo` | `title` |
| Campanha, sessão, rolagem | `descricao` | `description` |
| Convites, notificações, pedidos de amizade e de saída, documentos, fichas | `criadoEm` | `createdAt` |
| Campanha (`criadaEm`), atividade, rolagem | `criadaEm` | `createdAt` |
| Ficha, documento, prévia da remoção | `atualizadoEm` | `updatedAt` |
| Convites, sessões, pedido de teste, card do convite | `status` | igual (os valores mudam: veja [Valores fixos](#valores-fixos)) |
| Resposta da sessão, recusa da saída, `convidados`/`recusados` dos erros, notificações | `motivo` | `reason` |
| Notificações, atividades, eventos (`MemberChanged`, `SessionChanged`, `LeaveRequestChanged`), nós da árvore, item do feed | `tipo` | `type` |
| Eventos de campanha e ficha, ficha, rolagem, notificações | `campanhaId` | `campaignId` (os eventos que já usam `campaignId` ficam como estão) |
| Notificações, conflito de horário, `CampaignDeleted` | `campanhaNome` | `campaignName` |
| Card e detalhe da campanha, convites, sessão | `mestre` | `gm` |
| Card e detalhe da campanha | `jogadores` | `players` |
| Pedido de saída, prévia da remoção | `jogador` | `player` |
| Campanha (criação), sessão (criação e resposta), próxima sessão | `convidados` | `invitees` |
| Convite da campanha, `InvitesChanged` | `convidado` | `invitee` |
| Ficha, lista de fichas, documento, dono na árvore | `dono` | `owner` |
| Membro, dono dos documentos (`mestre`/`jogador`) | `papel` | `role` |
| Sessão, próxima sessão, conflito, notificações, onde paramos | `inicio` | `start` |
| Sessão, próxima sessão, conflito | `fim` | `end` |
| Sessão, próxima sessão, notificações | `duracaoMin` | `durationMin` |
| Listas paginadas (notificações, rolagens) | `itens` | `items` |
| Listas paginadas | `proximoCursor` | `nextCursor` |
| Query das listas paginadas | `cursor` | igual |
| Query das notificações (`limite`) | `limite` | `limit` (as rolagens já usam `limit`) |
| `UnreadCount`, `presenca` | `total` | igual |
| Notificações, atividades | `dados` | `data` |
| Card e detalhe da campanha, convites | `capaUrl` | `coverUrl` |
| Campanha | `capaPath` | `coverPath` |
| Campanha, `CampaignUpdated` | `bannerUrl`, `bannerPath` | iguais |
| Ficha, lista de fichas, prévia | `retratoUrl` / `retratoPath` | `portraitUrl` / `portraitPath` |
| Campanha (resposta), convites, `CampaignUpdated` | `sistema` (`{slug, nome}`) | `system` (`{slug, name}`) |
| Pedido de saída, `meuPedidoDeSaida`, `saida_solicitada` | `mensagem` | `message` |
| Eventos (`InvitesChanged`, `DocumentChanged`) | `acao` | `action` |
| Convites, convidados da sessão, pedido de teste | `userIds` | igual |
| `DELETE` de campanha e de ficha | `confirmacaoNome` / `confirmacaoFrase` | `confirmName` / `confirmPhrase` |
| Ficha, documento | `podeEditar` | `canEdit` |
| Sessão, card do convite | `podeResponder` | `canRespond` |
| Erros (ProblemDetails) | `codigo` | `code` |
| Erros (ProblemDetails) | `title`, `detail`, `status`, `errors` | iguais (as chaves de `errors` seguem os nomes novos dos campos) |

## Auth e Perfil

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /auth/register`, `/auth/login`, `PUT /me/email` | `senha` | `password` |
| `POST /auth/reset-password` | `novaSenha` | `newPassword` |
| `POST /auth/reset-password`, `POST /me/email/confirm` | `token` | igual |
| `POST /auth/login`, `/auth/refresh` (resposta) | `accessToken`, `expiresAt` | iguais |
| `PUT /me/email` | `novoEmail` | `newEmail` |
| `PUT /me/password` | `atual` / `nova` | `currentPassword` / `newPassword` |
| `GET /me`, `PUT /me`, register (resposta) | `email` | igual |
| `GET /me` (resposta) | — (novo) | `preferences` (`{diceColor, trayColor, customDice, savedDice}`) |
| `GET /me`, `PUT /me`, `GET /users/{nick}` | — (novo) | `bio`, `playsAs`, `favoriteSystems`, `memberSince` |
| `GET /users/{nick}` | — (novo) | `diceColor`, `trayColor` |
| `GET /users/{nick}/roll-stats` | — (novo) | `system` (`{slug, name}`), `total`, `criticals`, `fumbles` |
| `PUT /me/preferences` | — (novo) | `diceColor`, `trayColor` |
| `GET /me` (resposta) | — (novo) | `hasPassword`, `hasGoogle` |
| `POST /auth/google`, `DELETE /me` | — (novo) | `idToken` |
| `POST /auth/google` (resposta sem conta) | — (novo) | `needsNick`, `signupToken`, `name`, `email` |
| `POST /auth/google/complete` | — (novo) | `signupToken`, `nick`, `name` |
| `POST /me/password/set` | — (novo) | `newPassword` |

## Uploads

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /uploads/sign` | `tipo` | `type` (comum) |
| `POST /uploads/sign` | `contentType` | igual |
| `POST /uploads/sign` (resposta) | `uploadUrl`, `path`, `publicUrl` | iguais |

## Tours

| Onde | Antigo | Novo |
| --- | --- | --- |
| `GET /tours`, `PUT /tours/{tour}` (resposta) | `tour` | igual (os valores mudam, inclusive na rota) |
| `PUT /tours/{tour}`, resposta | `versao` | `version` |
| Resposta | `vistoEm` | `seenAt` |

## Taberna

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /friends/requests` | `emailOuNick` | `emailOrNick` |
| `GET /friends/requests` | `recebidos` / `enviados` | `received` / `sent` |
| Pedido recebido | `de` | `from` |
| Pedido enviado, `POST /friends/requests` (resposta) | `para` | `to` |
| `GET /friends` | `campanhasEmComum` | `campaignsInCommon` |
| `GET /friends` | `amigosDesde` | `friendsSince` |

## Notificações

| Onde | Antigo | Novo |
| --- | --- | --- |
| `GET /notifications` (query) | `naoLidas` | `unread` |
| Item (`GET /notifications`, `NotificationCreated`) | `lida` | `isRead` |
| `GET /notifications/unread-count`, `UnreadCount` | `total` | igual |
| `NotificationRead`, `NotificationDeleted` | `id` | igual |

Tipos e chaves de `dados`: veja [Notificações e atividades](#notificações-e-atividades).

## Campanhas e convites

| Onde | Antigo | Novo |
| --- | --- | --- |
| `GET /systems` | `ativo` | `isActive` |
| `POST /campaigns` | `sistema` (slug) | `system` |
| `PUT /campaigns/order` | `campaignIds` | igual |
| Detalhe, `PUT /campaigns/{id}/rule-options`, `RuleOptionsChanged` | — (novo) | `ruleOptions` (`{allowRolledAbilities, allowRolledHp, optionalRules, allowHiddenRolls, developmentPhase}`) |
| `PUT /campaigns/{id}/development-phase` (Call of Cthulhu) | `FaseDeDesenvolvimento`, `Aberta` | `developmentPhase`, `open` |
| Card | `proximaSessao` | `nextSession` |
| Detalhe | `estatisticas` | `stats` |
| `estatisticas` | `sessoesJogadas` | `sessionsPlayed` |
| `estatisticas` | `horasDeMesa` | `hoursPlayed` |
| `estatisticas` | `documentos` | `documents` |
| Detalhe | `ondeParamos` | `lastSession` |
| `ondeParamos` | `sessionId` | igual |
| `ondeParamos` | `resumo` | `summary` |
| Detalhe | `diario` | `journal` |
| Detalhe | `atividadeRecente` | `recentActivity` |
| Atividade | `autor` | `author` |
| Detalhe | `meuPedidoDeSaida` | `myLeaveRequest` |
| Detalhe | `bandeja` | `tray` |
| Próxima sessão (detalhe) | `contagem` | `responseCounts` |
| Membro | `entrouEm` | `joinedAt` |
| Membro | `ficha` | `character` |
| Membro | `presenca` | `attendance` |
| `presenca` | `foi` | `attended` |
| `GET /campaign-invites` (meus convites) | `campanha` | `campaign` |
| Card do convite | `naMesa` | `members` |
| Card do convite | `convidadoPor` | `invitedBy` |
| Card do convite | `para` (`{nick}`) | `invitee` |
| Extensão do 400 de convite (campanha e sessão) | `convidados` (`[{userId, motivo}]`) | `invitees` (`[{userId, reason}]`) |
| `MemberChanged` | `membro` | `member` |
| `InvitesChanged` | `convite` | `invite` |
| Link de convite | `Codigo`, `ExpiraEm` | `code`, `expiresAt` |
| `GET /invite-links/{code}` | `Situacao`, `Pessoa`, `TotalDeJogadores` | `status`, `person`, `playerCount` |
| Aviso `friend_request_accepted` | `PeloLink` | `viaLink` |

## Fichas

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /campaigns/{id}/characters`, ficha, `PATCH` (merge patch) | `dados` | `data` (o conteúdo continua livre) |
| idem | `anotacoes` | `notes` (o conteúdo continua livre) |
| Ficha, lista | `npc` | `isNpc` |
| Ficha, lista, criação | `pronta` | `isReady` |
| Personagem pronto | `resumo` · `disponivel` · `visivelPara` · `escolhidaPor` | `summary` · `available` · `viewerIds` · `takenBy` |
| `CharacterUpdated` | `patch` | igual (as chaves de dentro seguem os nomes novos: `name`, `portraitPath`, `data`, `notes`) |
| `CharacterUpdated`, `CharacterDeleted` | `characterId` | igual |
| `GET/PUT /characters/{id}/layout` | `layout` | igual |

## Sessões

| Onde | Antigo | Novo |
| --- | --- | --- |
| `GET /sessions` (query) | `from`, `to` | iguais |
| `GET /campaigns/{id}/sessions` (query) | `upcoming` | igual |
| `POST`/`PUT /sessions` | `resumo` | `summary` |
| Sessão | `campanha` (`{id, nome}`) | `campaign` (`{id, name}`) |
| Sessão | `passada` | `isPast` |
| Sessão | `souMestre` | `isGm` |
| Sessão | `minhaResposta` | `myResponse` |
| Sessão | `conflitoCom` | `conflictsWith` |
| Sessão | `contagem` (`{vou, talvez, naoVou, pendente}`) | `responseCounts` (`{going, maybe, notGoing, pending}`) |
| Convidado da sessão | `respondidoEm` | `respondedAt` |
| `PATCH /sessions/{id}/invite` | `status`, `motivo` | `status`, `reason` |
| `SessionChanged` | `sessionId`, `campaignId` | iguais |

## Saída de player

| Onde | Antigo | Novo |
| --- | --- | --- |
| Prévia | `pedidoPendente` | `pendingLeaveRequest` |
| Prévia | `fichas` | `characters` |
| Prévia | `documentos` | `documents` |
| Prévia | `sessoesFuturas` | `upcomingSessions` |
| `POST .../removal` | `fichas` (`[{id, acao}]`) | `characters` (`[{id, action}]`) |
| `POST .../removal` | `docs` | `documents` |
| `LeaveRequestChanged` | `requestId` | igual |

## Documentos

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /folders` | `parentId` | igual |
| `POST`/`PUT /documents` | `folderId` | igual |
| `PUT /documents/{id}` | `conteudo` | `content` (o conteúdo continua livre) |
| Documento, nó da árvore | `visibilidade` | `visibility` |
| Documento | `visivelPara` | `viewerIds` |
| Nó da árvore | `compartilhado` | `shared` |
| Documento | `diario` (bool) | `isJournal` |
| Documento | `pasta` | `folder` |
| Documento | `caminho` | `breadcrumb` |
| Rota do diário | `PUT /documents/{id}/diario` | `PUT /documents/{id}/journal` (a única rota que mudou) |
| `PUT /documents/{id}/journal` | `marcado` | `marked` |
| `POST .../documents/move` | `item` | igual |
| `POST .../documents/move` | `destino` | `destination` |
| `POST .../documents/move` | `antesDe` | `before` |
| Árvore | `meus` / `outros` | `mine` / `others` |
| Árvore (`outros[]`) | `documentos` | `documents` |
| Nó pasta | `itens` | `items` |
| `DocumentChanged` | `donoId` | `ownerId` |
| `DocumentChanged` | `itemTipo` | `itemType` |
| `DocumentChanged` | `itemId` | igual |

## Rolagens e bandeja

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /rolls`, rolagem | `origem` | `source` |
| `POST /rolls`, rolagem | `formula` | igual |
| Rolagem | `formulaFinal` | `finalFormula` |
| `POST /rolls`, rolagem, `PUT /tray`, `TrayModeChanged`, bandeja | `modo` | `mode` |
| `POST /rolls`, rolagem | `visibilidade` | `visibility` |
| `POST /rolls`, rolagem, pedido | `teste` (`{tipo, chave}` e `{tipo, chave, rotulo}`) | `check` (`{type, key}` e `{type, key, label}`) |
| `POST /rolls` | `pedidoId` | `rollRequestId` |
| Rolagem | `autor` | `author` |
| `POST /rolls` (resposta), `RollCreated` | — (novo; não vai no feed nem nas listas) | `diceColor` |
| Rolagem | `personagem` (`{id, nome}`) | `character` (`{id, name}`) |
| Rolagem | `resultados` | `results` |
| Termo de dado | `notacao` | `notation` |
| Termo de dado, versão oculta | `lados` | `sides` |
| Termo de dado | `dados` (a lista) | `dice` |
| Dado | `valor` | `value` |
| Dado | `descartado` | `dropped` |
| Dado | `explodido` | `exploded` |
| Dado | `rerrolado` | `rerolled` |
| Dado | `valorAntes` | `previousValue` |
| Termo de dado | `subtotal` | igual |
| Número da fórmula | `constante` | `constant` |
| Versão oculta | `quantidade` | `count` |
| Rolagem | `total` | igual |
| Query do painel | `characterId`, `userId` | iguais |
| Query do painel | `livre` | `free` |
| Query do painel | `teste` (texto na descrição) | `search` |
| Query do painel | `dia` | `date` |
| Feed | `rolagem` / `pedido` (campos do item) | `roll` / `rollRequest` |
| Pedido | `chamados` | `targets` |
| Chamado | `rolagem` (`{id, total}`) | `roll` |
| Chamado | `sucesso` | `success` |
| Pedido | `cd` | `dc` |
| Pedido | `encerradoEm` | `closedAt` |
| Bandeja (detalhe) | `abertaPor` | `openBy` |
| Bandeja (detalhe), `RollRequestChanged` | `pedido` | `rollRequest` |
| `TrayPresenceChanged` | `usuarios` | `users` |
| Extensão do 400 de fórmula | `posicao` / `motivo` | `position` / `reason` |
| Extensão do 429 | `aguardeSegundos` | `retryAfterSeconds` |
| Extensão do 400 do pedido | `recusados` | `rejected` |
| `POST /rolls` (Call of Cthulhu) | `DadosDeBonus` / `DadosDePenalidade` | `bonusDice` / `penaltyDice` (também no termo do d100) |
| `POST /rolls` (Call of Cthulhu) | `ForcadaDe` / `ComoForcou` | `pushedFrom` / `pushNote` |
| Teste da rolagem (Call of Cthulhu) | `Alvo`, `Nivel`, `Segundo` | `target`, `level`, `second` |
| Teste da rolagem (Call of Cthulhu) | `Forcada`, `ForcadaPor`, `SorteGasta`, `NivelAntesDaSorte` | `pushed`, `pushedBy`, `luckSpent`, `levelBeforeLuck` |
| `POST /rolls/{rollId}/luck` | `Pontos` | `points` |
| Pedido (Call of Cthulhu) | `Dificuldade`, `Segundo`, `Oposto`, `PerdaDeSanidade` | `difficulty`, `second`, `opposed`, `sanityLoss` |
| `POST /rolls` (Call of Cthulhu) | `PerdaDeSanidade`, `AlvoDeInt` | `sanityLoss`, `intTarget` |
| Teste da rolagem (Call of Cthulhu) | `Perda` (`Formula`, `Lado`, `Pontos`, `Dados`, `Maxima`, `TesteDeInt`) | `sanityLoss` (`formula`, `applied`, `amount`, `dice`, `max`, `intCheck`) |
| Teste da rolagem (Call of Cthulhu) | `Dificuldade` | `difficulty` (passo 5) |
| Teste do pedido (Call of Cthulhu) | `Combate` | `combat` (`attacker`, `defender`; passo 5) |
| Chamado | `Personagem` | `characterName` |
| Evento (Call of Cthulhu) | — (novo) | `RollUpdated` |

## Clocks (Fabula Ultima)

| Onde | Antigo (C#) | JSON |
| --- | --- | --- |
| Clock | `Nome`, `Tipo`, `Secoes`, `Preenchidas`, `VisivelParaJogadores`, `Ordem` | `name`, `type`, `sections`, `filled`, `visibleToPlayers`, `position` |
| `POST /clocks/{clockId}/advance` | `Delta` | `delta` |
| `PUT /clocks/order` | `ClockIds` | `clockIds` |
| Evento | — (novo) | `ClockChanged` (`{campaignId, clockId, action}`) |

## Conversas

| Onde | C# | JSON |
| --- | --- | --- |
| Mensagem | `Texto`, `Foto` (`Path` ou `Url`, `Largura`, `Altura`) | `text`, `image` (`path` ou `url`, `width`, `height`) |
| Grupo | `Membros`, foto | `members`, `imageUrl` |
| Rolagem dentro do cartão da mensagem (`card.roll`) | — (novo; o dado e a bandeja de quem rolou, da hora do envio) | `diceColor`, `trayColor` |
| Mensagem (24/12/2026) | resposta, menções, reações, edição, fixada, cartão | `replyTo`, `mentions`, `reactions`, `editedAt`, `pinnedAt`, `card` |
| Votação do melhor dia | `Enquete`, `DatasDaEnquete`, `EnqueteEncerradaEm`, `VotoNaEnquete` | `poll`, `options`, `closedAt`, `votes` (`yes`, `maybe`, `no`) |
| Conversa silenciada | — (novo) | `isMuted` |
| Apelido de amigo | — (novo) | `alias` |
| Chat da campanha | `CampanhaId` | `campaignId` |
| Rota | — (novo) | `/api/conversations` |
| Eventos | — (novo) | `ConversationMessage`, `ConversationMessageChanged`, `ConversationMessageDeleted`, `ConversationRead`, `ConversationTyping`, `ConversationChanged` |

## Mapas mentais

| Onde | C# | JSON |
| --- | --- | --- |
| Mapa mental | `Nome`, `Travado`, `Versao`, `Nos`, `Ligacoes`, `Apagados` | `name`, `locked`, `version`, `nodes`, `links`, `removed` |
| Item | `Nota`, `Link`, `Imagem` (`Url`, `Largura`, `Altura`) | `note`, `link`, `image` (`url`, `width`, `height`) |
| Comentário | `NoId`, `AutorNome`, `Texto`, `CriadoEm` | `nodeId`, `authorName`, `text`, `createdAt` |
| Versão | `MudadoEm`, `AutorNome`, `QuantosNos` | `changedAt`, `authorName`, `nodeCount` |
| Rota | — (novo) | `/api/campaigns/{id}/mind-maps` |
| Evento | — (novo) | `MindMapChanged` |
| Item do quadro | `Tipo`, `X`, `Y`, `Ordem`, `Largura`, `Altura`, `Forma`, `Tamanho`, `Pontos` | `type`, `x`, `y`, `order`, `width`, `height`, `shape`, `size`, `points` |
| Tipos de item | `Card`, `Texto`, `Forma`, `Desenho`, `Moldura`, `Comentario` | `card`, `text`, `shape`, `drawing`, `frame`, `comment` |
| Ponteiro ao vivo | — (novo) | `MoveMindMapCursor`, `MindMapCursorMoved` |

## Valores fixos

| Onde | Antigo | Novo |
| --- | --- | --- |
| Papel (`papel`), dono na árvore | `mestre`, `jogador` | `gm`, `player` |
| Tipo de upload | `avatar`, `capa`, `banner`, `retrato`, `documento` | `avatar`, `cover`, `banner`, `portrait`, `document` |
| Tour (também na rota `PUT /tours/{tour}`) | `ficha`, `campanha_mestre`, `campanha_jogador`, `agenda` | `character`, `campaign_gm`, `campaign_player`, `schedule` (depois vieram `floating_windows` e `character_coc`, já em inglês) |
| Status do convite de campanha | `pendente`, `aceito`, `recusado`, `cancelado` | `pending`, `accepted`, `declined`, `canceled` |
| Motivo do convidado recusado (campanha) | `nao_amigo`, `mestre`, `ja_jogador`, `ja_convidado` | `not_friend`, `gm`, `already_player`, `already_invited` |
| Motivo do convidado recusado (sessão) | `nao_jogador` | `not_player` |
| Motivo do chamado recusado (pedido de teste) | `nao_e_jogador` | `not_player` (o mesmo da sessão) |
| `MemberChanged.tipo` | `entrou`, `saiu`, `atualizado` | `joined`, `left`, `updated` |
| `InvitesChanged.acao` | `criado`, `aceito`, `recusado`, `cancelado` | `created`, `accepted`, `declined`, `canceled` |
| Status da sessão | `agendada`, `cancelada` | `scheduled`, `canceled` |
| Resposta da sessão (e `minhaResposta`, convidados, `contagem`) | `pendente`, `vou`, `nao_vou`, `talvez` | `pending`, `going`, `not_going`, `maybe` |
| `SessionChanged.tipo` | `criada`, `alterada`, `convidados`, `cancelada`, `resposta` | `created`, `updated`, `invitees`, `canceled`, `response` |
| Ação da ficha na remoção | `npc`, `excluir` | `npc`, `delete` |
| Destino dos documentos na remoção (`docs`) | `integrar`, `excluir` | `transfer`, `delete` |
| `LeaveRequestChanged.tipo` | `criado`, `cancelado`, `recusado`, `aprovado` | `created`, `canceled`, `declined`, `approved` |
| Resultado da saída (`saida_respondida.resultado`) | `aprovada`, `recusada` | `approved`, `declined` |
| Visibilidade do documento | `privada`, `publica` | `private`, `public` |
| Tipo do item da árvore (`tipo`, `itemTipo`) | `pasta`, `documento` | `folder`, `document` |
| `DocumentChanged.acao` | `criado`, `alterado`, `movido`, `excluido` | `created`, `updated`, `moved`, `deleted` |
| Origem da rolagem | `ficha`, `bandeja` | `character`, `tray` |
| Modo da rolagem | `normal`, `vantagem`, `desvantagem` | `normal`, `advantage`, `disadvantage` |
| Visibilidade da rolagem | `publica`, `oculta_mestre`, `escondida`, `cega_mestre`, (`secreta`, recusada) | `public`, `gm_hidden`, `hidden`, `gm_blind` (só na resposta a um pedido cego), (`secret`) |
| Rolagem revelada, pedido cego | `revelada_em`, `cego` | `revealedAt`, `blind`; `POST /campaigns/{id}/rolls/{rollId}/reveal`, `RollRevealed` |
| Modo da bandeja | `livre`, `so_quando_pedido`, `pausada` | `free`, `only_on_request`, `paused` |
| Tipo do teste do pedido | `pericia`, `atributo`, `salvaguarda`, `iniciativa` | `skill`, `ability`, `saving_throw`, `initiative` (e, no Call of Cthulhu, `luck` e `sanity`) |
| Nível de sucesso (Call of Cthulhu) | crítico, extremo, difícil, normal, fracasso, desastre | `critical`, `extreme`, `hard`, `regular`, `failure`, `fumble` |
| Dificuldade do pedido (Call of Cthulhu) | normal, difícil, extremo | `regular`, `hard`, `extreme` |
| Status do pedido de teste | `aberto`, `encerrado` | `open`, `closed` |
| Tipo do item do feed | `rolagem`, `pedido` | `roll`, `roll_request` |
| `code` da rolagem e do pedido | `bandeja_pausada` | `tray_paused` |
| idem | `fora_do_pedido` | `not_requested` |
| idem | `pedido_encerrado` | `roll_request_closed` |
| idem | `nao_chamado` | `not_targeted` |
| idem | `ja_rolou` | `already_rolled` |
| idem | `pedido_sem_ficha` | `character_required` |
| idem | `teste_diferente` | `check_mismatch` |
| idem | `pedido_publica` | `roll_request_must_be_public` |
| idem (429) | `aguarde` | `retry_later` |
| idem (Call of Cthulhu) | — | `target_needs_d100`, `cannot_push`, `cannot_spend_luck` |

Valores que **não** mudam: os slugs dos sistemas (`dnd2024`, `ordem2`, `t20`, `coc`, `deadlands`), as frases de confirmação (o campo é `confirmPhrase`, mas o valor continua "desejo excluir a campanha" e "desejo excluir a ficha", em PT-BR) e as chaves dos testes (`percepcao`...), que ficam como o front mandar.

## Notificações e atividades

**Tipos de notificação** (`notifications.tipo`; os marcados "só e-mail" não vão para o sininho, então não aparecem no contrato, mas mudam junto para o código ficar coerente):

| Nº | Antigo | Novo |
| --- | --- | --- |
| 1 | `boas_vindas` | `welcome` |
| 2 | `redefinicao_senha` (só e-mail) | `password_reset` |
| 3 | `senha_alterada` (só e-mail) | `password_changed` |
| 4 | `email_alterado` (só e-mail) | `email_changed` |
| — | `confirmacao_email` (só e-mail) | `email_confirmation` |
| 5 | `amizade_recebida` | `friend_request_received` |
| 6 | `amizade_aceita` | `friend_request_accepted` |
| 7 | `amizade_recusada` | `friend_request_declined` |
| 9 | `convite_recebido` | `invite_received` |
| 10 | `convite_aceito` | `invite_accepted` |
| 11 | `convite_recusado` | `invite_declined` |
| 12 | `convite_cancelado` | `invite_canceled` |
| 13 | `jogador_entrou` | `player_joined` |
| 14 | `saida_solicitada` | `leave_requested` |
| 15 | `saida_respondida` | `leave_request_answered` |
| 16 | `removido_da_campanha` | `removed_from_campaign` |
| 17 | `campanha_editada` | `campaign_updated` |
| 18 | `campanha_excluida` | `campaign_deleted` |
| 19 | `sessao_convite` | `session_invite` |
| 20 | `sessao_alterada` | `session_updated` |
| 21 | `sessao_cancelada` | `session_canceled` |
| 22 | `sessao_removido` | `session_uninvited` |
| 23 | `sessao_resposta` | `session_response` |
| 24 | `sessao_lembrete_24h` (só e-mail) | `session_reminder_24h` |
| 25 | `sessao_lembrete_1h` (só e-mail) | `session_reminder_1h` |
| 26 | `sessao_conflito` | `session_conflict` |
| 28 | `documento_publicado` | `document_published` |
| 29 | `documento_editado` | `document_updated` |
| — | — (novo) | `conversation_message` |
| — | — (novo) | `conversation_mention` |

**Chaves de `dados` das notificações** (só as que não estão em [Comuns](#comuns)):

| Antigo | Novo | Tipos |
| --- | --- | --- |
| `pedidoId` | `friendRequestId` (amizade) / `leaveRequestId` (saída) | 5 / 14, 15 |
| `deUserId`, `deNome`, `deNick` | `fromUserId`, `fromName`, `fromNick` | 5 |
| `conviteId` | `inviteId` | 9, 10, 11 |
| `mestreNome`, `mestreNick` | `gmName`, `gmNick` | 9, 16, 18, 19 |
| `sessaoId` | `sessionId` | 19 a 26 |
| `resultado` | `result` | 15 |
| `documentoId` | `documentId` | 28, 29 |
| — (novo) | `conversationId`, `groupName` | `conversation_message`, `conversation_mention` |
| `conflitoComId`, `conflitoComTitulo`, `conflitoComCampanhaId`, `conflitoComCampanhaNome`, `conflitoComInicio`, `conflitoComDuracaoMin` | `conflictWithId`, `conflictWithTitle`, `conflictWithCampaignId`, `conflictWithCampaignName`, `conflictWithStart`, `conflictWithDurationMin` | 26 |
| `userId`, `nome`, `nick`, `campanhaId`, `campanhaNome`, `titulo`, `inicio`, `duracaoMin`, `status`, `motivo`, `mensagem` | como em [Comuns](#comuns) | vários |

**Tipos de atividade** (`campaign_activities.tipo`, no `atividadeRecente` do detalhe):

| Antigo | Novo | `dados` antigo → novo |
| --- | --- | --- |
| `sessao_marcada` | `session_scheduled` | `{sessaoId, titulo, inicio}` → `{sessionId, title, start}` |
| `sessao_remarcada` | `session_rescheduled` | `{sessaoId, titulo, inicioAntigo, inicio}` → `{sessionId, title, previousStart, start}` |
| `sessao_cancelada` | `session_canceled` | `{sessaoId, titulo, inicio}` → `{sessionId, title, start}` |
| `documento_publicado` | `document_published` | `{documentoId, titulo}` → `{documentId, title}` |

No banco, a atividade guarda também `autor: {nome, nick}` dentro de `dados` (a API tira e devolve como `autor`): vira `author: {name, nick}`.

