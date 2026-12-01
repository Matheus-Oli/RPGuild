# Glossário do contrato da API em inglês

Levantamento do contrato atual (develop depois do PR #13) e o nome em inglês de cada campo, parâmetro e valor. É a base do T2, que aplica a tradução no código.

**Muda:** nomes dos campos do JSON (corpo e resposta), parâmetros de query, valores fixos (enums), chaves de extensão dos ProblemDetails, payloads dos eventos SignalR, tipos e chaves de `dados` das notificações e das atividades, e o JSON que a API devolve do banco como está (`resultados` e `teste` das rolagens, `teste` do pedido).

**Não muda:** rotas e nomes de eventos e métodos do hub, tabelas e colunas do banco, classes e métodos C#, `title`/`detail` dos erros (PT-BR), textos de e-mail, nomes gerados para o usuário (pasta "Documentos - ex player {nick}") e o JSON livre do usuário (`dados` e `anotacoes` da ficha, `layout`, `conteudo` do documento: só o nome do campo muda, o conteúdo não).

**Convenções:** campos em camelCase; valores fixos em snake_case; mestre → `gm`, jogador → `player`, ficha → `character`, sessão → `session`, campanha → `campaign`, bandeja → `tray`, pedido de teste → `rollRequest`, convidados → `invitees`. Os nomes marcados com **(?)** têm uma alternativa na seção [Dúvidas](#dúvidas); a tabela mostra a recomendada.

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
| `DELETE` de campanha e de ficha | `confirmacaoNome` / `confirmacaoFrase` | `confirmName` / `confirmPhrase` **(?)** |
| Ficha, documento | `podeEditar` | `canEdit` |
| Sessão, card do convite | `podeResponder` | `canRespond` **(?)** |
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
| Item (`GET /notifications`, `NotificationCreated`) | `lida` | `isRead` **(?)** |
| `GET /notifications/unread-count`, `UnreadCount` | `total` | igual |
| `NotificationRead`, `NotificationDeleted` | `id` | igual |

Tipos e chaves de `dados`: veja [Notificações e atividades](#notificações-e-atividades).

## Campanhas e convites

| Onde | Antigo | Novo |
| --- | --- | --- |
| `GET /systems` | `ativo` | `isActive` **(?)** |
| `POST /campaigns` | `sistema` (slug) | `system` |
| `PUT /campaigns/order` | `campaignIds` | igual |
| Card | `proximaSessao` | `nextSession` |
| Detalhe | `estatisticas` | `stats` |
| `estatisticas` | `sessoesJogadas` | `sessionsPlayed` |
| `estatisticas` | `horasDeMesa` | `hoursPlayed` **(?)** |
| `estatisticas` | `documentos` | `documents` |
| Detalhe | `ondeParamos` | `lastSession` **(?)** |
| `ondeParamos` | `sessionId` | igual |
| `ondeParamos` | `resumo` | `summary` |
| Detalhe | `diario` | `journal` **(?)** |
| Detalhe | `atividadeRecente` | `recentActivity` |
| Atividade | `autor` | `author` |
| Detalhe | `meuPedidoDeSaida` | `myLeaveRequest` |
| Detalhe | `bandeja` | `tray` |
| Próxima sessão (detalhe) | `contagem` | `responseCounts` **(?)** |
| Membro | `entrouEm` | `joinedAt` |
| Membro | `ficha` | `character` |
| Membro | `presenca` | `attendance` **(?)** |
| `presenca` | `foi` | `attended` **(?)** |
| `GET /campaign-invites` (meus convites) | `campanha` | `campaign` |
| Card do convite | `naMesa` | `members` **(?)** |
| Card do convite | `convidadoPor` | `invitedBy` |
| Card do convite | `para` (`{nick}`) | `invitee` **(?)** |
| Extensão do 400 de convite (campanha e sessão) | `convidados` (`[{userId, motivo}]`) | `invitees` (`[{userId, reason}]`) |
| `MemberChanged` | `membro` | `member` |
| `InvitesChanged` | `convite` | `invite` |

## Fichas

| Onde | Antigo | Novo |
| --- | --- | --- |
| `POST /campaigns/{id}/characters`, ficha, `PATCH` (merge patch) | `dados` | `data` (o conteúdo continua livre) |
| idem | `anotacoes` | `notes` (o conteúdo continua livre) |
| Ficha, lista | `npc` | `isNpc` **(?)** |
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
| Sessão | `contagem` (`{vou, talvez, naoVou, pendente}`) | `responseCounts` (`{going, maybe, notGoing, pending}`) **(?)** |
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
| Documento | `diario` (bool) | `isJournal` **(?)** |
| Documento | `pasta` | `folder` |
| Documento | `caminho` | `breadcrumb` **(?)** |
| `PUT /documents/{id}/diario` | `marcado` | `marked` **(?)** |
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
| `POST /rolls`, rolagem, pedido | `teste` (`{tipo, chave}` e `{tipo, chave, rotulo}`) | `check` (`{type, key}` e `{type, key, label}`) **(?)** |
| `POST /rolls` | `pedidoId` | `rollRequestId` |
| Rolagem | `autor` | `author` |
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
| Query do painel | `livre` | `free` **(?)** |
| Query do painel | `teste` (texto na descrição) | `search` **(?)** |
| Query do painel | `dia` | `date` |
| Feed | `rolagem` / `pedido` (campos do item) | `roll` / `rollRequest` |
| Pedido | `chamados` | `targets` **(?)** |
| Chamado | `rolagem` (`{id, total}`) | `roll` |
| Chamado | `sucesso` | `success` |
| Pedido | `cd` | `dc` |
| Pedido | `encerradoEm` | `closedAt` |
| Bandeja (detalhe) | `abertaPor` | `openBy` **(?)** |
| Bandeja (detalhe), `RollRequestChanged` | `pedido` | `rollRequest` |
| `TrayPresenceChanged` | `usuarios` | `users` |
| Extensão do 400 de fórmula | `posicao` / `motivo` | `position` / `reason` |
| Extensão do 429 | `aguardeSegundos` | `retryAfterSeconds` **(?)** |
| Extensão do 400 do pedido | `recusados` | `rejected` |

## Valores fixos

| Onde | Antigo | Novo |
| --- | --- | --- |
| Papel (`papel`), dono na árvore | `mestre`, `jogador` | `gm`, `player` |
| Tipo de upload | `avatar`, `capa`, `banner`, `retrato`, `documento` | `avatar`, `cover`, `banner`, `portrait`, `document` |
| Tour (também na rota `PUT /tours/{tour}`) | `ficha`, `campanha_mestre`, `campanha_jogador`, `agenda` | `character`, `campaign_gm`, `campaign_player`, `schedule` **(?)** |
| Status do convite de campanha | `pendente`, `aceito`, `recusado`, `cancelado` | `pending`, `accepted`, `declined`, `canceled` |
| Motivo do convidado recusado (campanha) | `nao_amigo`, `mestre`, `ja_jogador`, `ja_convidado` | `not_friend`, `gm`, `already_player`, `already_invited` |
| Motivo do convidado recusado (sessão) | `nao_jogador` | `not_player` |
| Motivo do chamado recusado (pedido de teste) | `nao_e_jogador` | `not_player` (o mesmo da sessão) |
| `MemberChanged.tipo` | `entrou`, `saiu` | `joined`, `left` |
| `InvitesChanged.acao` | `criado`, `aceito`, `recusado`, `cancelado` | `created`, `accepted`, `declined`, `canceled` |
| Status da sessão | `agendada`, `cancelada` | `scheduled`, `canceled` |
| Resposta da sessão (e `minhaResposta`, convidados, `contagem`) | `pendente`, `vou`, `nao_vou`, `talvez` | `pending`, `going`, `not_going`, `maybe` |
| `SessionChanged.tipo` | `criada`, `alterada`, `convidados`, `cancelada`, `resposta` | `created`, `updated`, `invitees`, `canceled`, `response` |
| Ação da ficha na remoção | `npc`, `excluir` | `npc`, `delete` |
| Destino dos documentos na remoção (`docs`) | `integrar`, `excluir` | `transfer`, `delete` **(?)** |
| `LeaveRequestChanged.tipo` | `criado`, `cancelado`, `recusado`, `aprovado` | `created`, `canceled`, `declined`, `approved` |
| Resultado da saída (`saida_respondida.resultado`) | `aprovada`, `recusada` | `approved`, `declined` |
| Visibilidade do documento | `privada`, `publica` | `private`, `public` |
| Tipo do item da árvore (`tipo`, `itemTipo`) | `pasta`, `documento` | `folder`, `document` |
| `DocumentChanged.acao` | `criado`, `alterado`, `movido`, `excluido` | `created`, `updated`, `moved`, `deleted` |
| Origem da rolagem | `ficha`, `bandeja` | `character`, `tray` |
| Modo da rolagem | `normal`, `vantagem`, `desvantagem` | `normal`, `advantage`, `disadvantage` |
| Visibilidade da rolagem | `publica`, `oculta_mestre`, (`secreta`, recusada) | `public`, `gm_hidden`, (`secret`) |
| Modo da bandeja | `livre`, `so_quando_pedido`, `pausada` | `free`, `only_on_request`, `paused` **(?)** |
| Tipo do teste do pedido | `pericia`, `atributo`, `salvaguarda`, `iniciativa` | `skill`, `ability`, `saving_throw`, `initiative` |
| Status do pedido de teste | `aberto`, `encerrado` | `open`, `closed` |
| Tipo do item do feed | `rolagem`, `pedido` | `roll`, `roll_request` |
| `code` da rolagem e do pedido | `bandeja_pausada` | `tray_paused` |
| idem | `fora_do_pedido` | `not_requested` **(?)** |
| idem | `pedido_encerrado` | `roll_request_closed` |
| idem | `nao_chamado` | `not_targeted` **(?)** |
| idem | `ja_rolou` | `already_rolled` |
| idem | `pedido_sem_ficha` | `character_required` |
| idem | `teste_diferente` | `check_mismatch` |
| idem | `pedido_publica` | `roll_request_must_be_public` |
| idem (429) | `aguarde` | `retry_later` **(?)** |

Valores que **não** mudam: os slugs dos sistemas (`dnd2024`, `ordem2`, `t20`, `coc`, `deadlands`), as frases de confirmação ("desejo excluir a campanha", "desejo excluir a ficha"; veja [Dúvidas](#dúvidas)) e as chaves dos testes (`percepcao`...), que vêm do front.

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

## Dúvidas

Cada uma com as opções e a recomendada (a que está nas tabelas).

| Antigo | Opções | Recomendo | Por quê |
| --- | --- | --- | --- |
| `podeResponder` | `canRespond`, `canReply`, `canAnswer` | `canRespond` | "Respond" é o verbo de convite e RSVP (`myResponse`, `respondedAt`); "reply" lembra mensagem. |
| `contagem` (`{vou, talvez, naoVou, pendente}`) | `counts`, `responseCounts`, `rsvpCounts` | `responseCounts` | `counts` sozinho não diz do quê; RSVP é sigla, menos claro para quem lê o JSON. |
| `presenca` / `foi` / `total` | `attendance` + `attended`/`total`; `presence` + `went`/`total` | `attendance` + `attended` | "Attendance" é o termo de presença em sessões; "presence" lembra online/offline (e a bandeja já tem presença). |
| `ondeParamos` | `lastSession`, `whereWeLeftOff`, `recap` | `lastSession` | O objeto é a última sessão jogada (`{sessionId, title, start, summary}`); "whereWeLeftOff" é o rótulo da tela, não o dado. |
| `atividadeRecente` | `recentActivity`, `activityFeed`, `activities` | `recentActivity` | Tradução direta e já diz que são só as últimas. |
| `horasDeMesa` | `hoursPlayed`, `tableHours`, `playHours` | `hoursPlayed` | Combina com `sessionsPlayed`; "tableHours" é tradução literal estranha em inglês. |
| `meuPedidoDeSaida` | `myLeaveRequest`, `pendingLeaveRequest` | `myLeaveRequest` | A rota já é `leave-requests`; "my" deixa claro que é de quem pede (na prévia, que é do mestre, fica `pendingLeaveRequest`). |
| `chamados` (pedido de teste) | `targets`, `calledPlayers`, `players`, `requested` | `targets` | É o nome da tabela (`roll_request_targets`) e curto; `players` confundiria com os jogadores da campanha. Por coerência, o erro `nao_chamado` vira `not_targeted`. |
| `abertaPor` (bandeja) | `openBy`, `users`, `presentUsers` | `openBy` | No detalhe, `tray.openBy` lê bem ("aberta por"). O evento continua `users`, como já é `usuarios` hoje. Alternativa: `users` nos dois, para ficar igual ao evento. |
| `diario` | `journal`, `diary`, `chronicle`, `log` | `journal` | "Campaign journal" é o termo usado em ferramentas de RPG; "diary" soa pessoal, "log" técnico. No documento, o booleano vira `isJournal`. **Atenção:** a rota `PUT /documents/{id}/diario` é a única rota em português. A regra diz que as rotas não mudam; trocar para `/journal` fica a seu critério. |
| `marcado` (`PUT .../diario`) | `marked`, `isJournal`, `value` | `marked` | Mantém o sentido "marcar ou desmarcar"; `isJournal` no corpo também funcionaria. |
| `confirmacaoNome` / `confirmacaoFrase` | `confirmName`/`confirmPhrase`, `nameConfirmation`/`phraseConfirmation` | `confirmName` / `confirmPhrase` | Mais curtos e no mesmo padrão verbo + objeto. **Atenção:** o valor da frase ("desejo excluir a campanha"/"a ficha") é o que o usuário digita na tela em PT-BR; recomendo deixar em português, como as mensagens. |
| `lida`, `ativo`, `npc`, `diario` (booleanos de estado) | com `is` (`isRead`, `isActive`, `isNpc`, `isJournal`) ou sem (`read`, `active`, `npc`, `journal`) | com `is` | `isGm` e `isPast` já foram decididos com `is`; `npc` e `journal` sem prefixo pareceriam objeto, não booleano. Os booleanos de permissão ficam com `can` (`canEdit`, `canRespond`). |
| `naMesa` (card do convite) | `members`, `atTable`, `table` | `members` | É a lista do mestre e dos jogadores; "members" é o termo da rota `/members`. |
| `para` (card do convite, `{nick}`) | `invitee`, `for`, `to` | `invitee` | Diz para quem é o convite; `for` é palavra reservada em JS e atrapalha no front. Na Taberna, `de`/`para` dos pedidos de amizade ficam `from`/`to`, que são naturais ali. |
| `caminho` (documento) | `breadcrumb`, `path`, `ancestors` | `breadcrumb` | `path` já é o caminho do arquivo no storage (uploads); `breadcrumb` é exatamente o uso na tela. |
| `teste` (rolagem e pedido) | `check`, `test` | `check` | "Ability check", "skill check" são os termos do D&D em inglês. `rotulo` → `label`, `chave` → `key`. |
| Chaves dos testes (`percepcao`...) | deixar como o front manda; traduzir (`perception`) | deixar | A API não valida a chave: ela vem do front e vai virar o slug do Conteúdo D&D. Vale decidir no módulo do Conteúdo. |
| `livre` (query do painel) | `free`, `noCharacter`, `withoutCharacter` | `free` | Mantém o termo "rolagem livre" (`free roll`). |
| `teste` (query do painel, texto na descrição) | `search`, `check`, `q` | `search` | O filtro é uma busca de texto, não um teste; `check` enganaria. |
| `livre` (modo da bandeja) | `free`, `open` | `free` | `open` confundiria com bandeja aberta (`OpenTray`, `openBy`). |
| `fora_do_pedido` | `not_requested`, `outside_request`, `roll_request_only` | `not_requested` | Diz o motivo do 409 ("essa rolagem não foi pedida"). |
| `nao_chamado` | `not_targeted`, `not_called`, `not_requested_player` | `not_targeted` | Coerente com `targets`. |
| `aguarde` / `aguardeSegundos` | `retry_later` / `retryAfterSeconds`; `wait` / `waitSeconds` | `retry_later` / `retryAfterSeconds` | Espelha o header `Retry-After`, que já vai junto. |
| `integrar` (documentos na remoção) | `transfer`, `integrate`, `keep` | `transfer` | O que acontece é passar os documentos para o mestre; "integrate" não é natural em inglês. |
| `agenda` (tour) | `schedule`, `calendar`, `agenda` | `schedule` | É a tela de sessões marcadas; `calendar` também serviria (a tela usa FullCalendar). |
| `cancelado`/`cancelada` | `canceled`, `cancelled` | `canceled` | Grafia americana, a mais comum em APIs; uma só em todo o contrato. |
| `recusado`/`recusada` | `declined`, `rejected`, `refused` | `declined` | As rotas já usam `decline`. Só a extensão `recusados` do pedido vira `rejected`, porque ali é recusa de validação, não resposta de alguém. |
| `descartado` (dado) | `dropped`, `discarded` | `dropped` | "Drop lowest" é o termo usual de rolagem de dados (`kh`/`kl` = keep/drop). |
| `dados` (lista de dados do termo) | `dice`, `rolls` | `dice` | Evita confundir com `data` (o `dados` das notificações) e com `rolls`. |
| `pedidoId` nas notificações | `friendRequestId`/`leaveRequestId`; `requestId` | separados | Hoje o mesmo `pedidoId` é pedido de amizade (nº 5) ou de saída (nº 14, 15); com nomes diferentes o front não precisa olhar o tipo para saber de qual se trata. |
| `sessao_removido` | `session_uninvited`, `session_removed` | `session_uninvited` | O aviso é "você saiu da lista de convidados"; "removed" pareceria a sessão excluída. |
| `saida_respondida` | `leave_request_answered`, `leave_request_responded` | `leave_request_answered` | Mais natural em inglês. |
| Valores no banco (colunas de texto como `status`, `modo`, `visibilidade`, `origem`, `tour`) | migrar os valores para o inglês; manter em português no banco e converter na API | migrar | A regra só fixa os nomes de tabelas e colunas. Migrando, o texto do banco é o mesmo da API (menos conversão para manter), e o JSON gravado (notificações, atividades, rolagens) precisa de migration de qualquer jeito. |

## Impacto

**Testes** (hoje: 173 métodos unitários e 323 de integração, com os `[Theory]` dão 370 + 368 casos):

- **Integração: quase todos.** Cerca de 280 dos 323 métodos falham até ajustar, porque usam o contrato pelos helpers compartilhados: cadastro e login (`senha`, `nome`), criação de campanha, ficha, sessão e documento, e os records de resposta dos testes (`DetalheResponse`, `PerfilResponse`, `CardDoConviteResponse`...), que têm os nomes em português. Ficam de fora só Health, Configuração, Persistência e alguns de Auth que só olham o status.
- **O trabalho fica concentrado:** cerca de 52 dos 109 arquivos de integração têm `GetProperty("...")` (74 ocorrências), objetos anônimos no corpo ou records de contrato. Ajustando os helpers e os records em `Infra/` e nos `*DeTeste`, a maior parte volta sem mexer em cada teste.
- **Unitários: cerca de 22 métodos em 4 arquivos**: `MatrizDeNotificacoesTests` e `NotificadorTests` (tipos e `dados`), `TourTests` (ids dos tours) e `AssinarUploadRequestValidatorTests` (tipos de upload). Os outros testam regras pelos nomes C#, que não mudam.
- **Total estimado:** cerca de 300 dos 496 métodos precisam de ajuste, a maioria indiretamente.

**Dados gravados que precisam de migration de dados** (SQL na migration do T2, sem mudar colunas):

1. `notifications`: `tipo` (todos os valores) e as chaves de `dados` (JSONB), inclusive o valor `resultado` (`aprovada`/`recusada`) do nº 15. A API devolve os dois como estão.
2. `campaign_activities`: `tipo` e as chaves de `dados`, inclusive `autor: {nome, nick}`.
3. `dice_rolls`: as chaves de `resultados` (`notacao`, `lados`, `dados`, `valor`...) e de `teste` (`{tipo, chave}`). Guardadas só 7 dias, mas a migration precisa converter as que existirem.
4. `roll_requests`: as chaves e o valor de `teste` (`{tipo, chave, rotulo}` e `pericia`... → `skill`...).
5. **Se a recomendação de migrar os valores das colunas de texto for aceita** (veja [Dúvidas](#dúvidas)): `campaigns.modo_bandeja`, `dice_rolls.origem`/`modo`/`visibilidade`, `roll_requests.status`, `documents.visibilidade`, `session_invites.status`, `game_sessions.status`, `campaign_invites.status`, `campaign_leave_requests.status`, `friendships.status` e `user_tours.tour`. Os índices únicos parciais com filtro no texto (`status = 'aberto'`, `status = 'pendente'`) precisam ser recriados com o valor novo. Se não for aceita, essas colunas ficam como estão e a API converte.

**Fora do banco:** os jobs do Hangfire não guardam nada do contrato (os e-mails da fila são texto em PT-BR, e os lembretes só levam ids). Ainda não há front ligado na API (Fase 3), então nenhum cliente quebra.
