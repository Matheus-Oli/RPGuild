# api

Back-end ASP.NET Core (.NET 10) do RPGuild: monólito modular em camadas.

## Estrutura

```
api/
  RPGuild.sln
  Directory.Build.props        Configuração comum (net10.0, Nullable, ImplicitUsings, warnings como erro)
  global.json                  Versão do SDK (10.0.x)
  src/
    RPGuild.Api/               Web API: controllers, configuração e composição (DI)
    RPGuild.Application/       Casos de uso, DTOs e interfaces (portas) para a infraestrutura
    RPGuild.Domain/            Entidades, value objects e regras de negócio
    RPGuild.Infrastructure/    Implementações das interfaces: banco, e-mail, storage, jobs
  tests/
    RPGuild.UnitTests/         Testes unitários (xUnit) de Domain e Application + testes de arquitetura
    RPGuild.IntegrationTests/  Testes de integração: API via WebApplicationFactory + Postgres (Testcontainers)
```

Application e Domain são organizados por módulo: `Contas`, `Taberna`, `Campanhas`, `Fichas`, `Rolagens`, `Sessoes`, `SaidaDePlayer`, `Documentos`, `Notificacoes`, `Conversas` e `Conteudo`.

## Regra de dependência

As dependências apontam para dentro, em direção ao Domain:

```
Api ──────────────► Application ──► Domain
 │                      ▲             ▲
 └──► Infrastructure ───┴─────────────┘
```

| Projeto          | Referencia                                                             |
| ---------------- | ---------------------------------------------------------------------- |
| Api              | Application, Infrastructure                                            |
| Application      | Domain                                                                 |
| Infrastructure   | Application, Domain                                                    |
| Domain           | nenhum projeto                                                         |
| UnitTests        | Domain, Application, Infrastructure (só para os testes de arquitetura) |
| IntegrationTests | Api, Infrastructure                                                    |

- O Domain não conhece nenhuma outra camada nem frameworks.
- A Application define as interfaces; a Infrastructure as implementa.
- A Api só compõe as camadas e expõe os endpoints.

## Como rodar

Pré-requisito: SDK do .NET 10 (`dotnet --list-sdks`).

```bash
cd api
dotnet build
dotnet test
dotnet run --project src/RPGuild.Api
```

Os warnings são tratados como erro, então o build só passa limpo.

### Testes

```bash
dotnet test RPGuild.sln                                              # suíte inteira (precisa do Docker)
dotnet test RPGuild.sln --filter "FullyQualifiedName~<ClasseDeTeste>"  # só uma classe, no ciclo de TDD
dotnet test tests/RPGuild.UnitTests                                  # só os unitários, sem Docker
```

- Os testes de integração usam o container `rpguild-tests-db` (Testcontainers), reaproveitado entre execuções em dev, numa porta aleatória que não conflita com o Postgres do compose na 5432. Ao subir, a suíte aplica as migrations pendentes e limpa os dados com Respawn.
- Com `CI=true` o container é sempre novo e removido no fim.
- Para recriar o container: `docker rm -f rpguild-tests-db`.

## Banco local

PostgreSQL 17 pelo `docker-compose.yml` da raiz do monorepo (precisa do Docker rodando). Os comandos abaixo rodam da raiz.

```bash
cp .env.example .env          # Windows: copy .env.example .env
docker compose up -d          # sobe o serviço db; espere ficar "healthy" em docker compose ps
dotnet tool restore           # instala o dotnet-ef do manifesto .config/dotnet-tools.json
dotnet ef database update --project api/src/RPGuild.Infrastructure --startup-project api/src/RPGuild.Api
```

- A connection string de desenvolvimento fica em `appsettings.Development.json` (`ConnectionStrings:Default`). Em produção ela vem da variável de ambiente `ConnectionStrings__Default`; sem ela, a API não sobe.
- As migrations **não** são aplicadas no startup da API: rode o `database update` sempre que entrar migration nova.
- O schema usa snake_case (`EFCore.NamingConventions`) e as migrations ficam em `src/RPGuild.Infrastructure/Persistence/Migrations`.
- O `TimeProvider` da API é o `RelogioEmMicrossegundos`, que trunca o "agora" para a precisão do Postgres. Assim a data que um `POST` devolve é exatamente a que um `GET` lê depois. Nos testes, a `RPGuildApiFactory` embrulha o relógio injetado do mesmo jeito.
- `GET /health` responde `Healthy` (200) com o banco no ar e `Unhealthy` (503) sem ele.

Criar uma migration nova (depois de mudar o modelo):

```bash
dotnet ef migrations add <NomeDaMigration> --project api/src/RPGuild.Infrastructure --startup-project api/src/RPGuild.Api --output-dir Persistence/Migrations
```

O teste `Modelo_SemMudancasPendentes_NaoPrecisaDeNovaMigration` falha se o modelo mudar sem migration.

Resetar o banco (apaga todos os dados do volume `rpguild_pgdata`):

```bash
docker compose down -v
docker compose up -d
dotnet ef database update --project api/src/RPGuild.Infrastructure --startup-project api/src/RPGuild.Api
```

## Idioma do contrato

O contrato da API é em inglês; o código C#, o banco (tabelas e colunas) e as mensagens continuam em português. A lista completa de antigo → novo está no [glossário](../docs/glossario-api.md).

- **Campos** do JSON (corpo, resposta, eventos do SignalR, `data` das notificações e das atividades) e **parâmetros de query** em camelCase: `campaignId`, `createdAt`, `nextCursor`.
- **Valores fixos** em snake_case: `going`, `not_going`, `gm_hidden`, `only_on_request`, `friend_request_received`. Os valores gravados nas colunas de texto do banco são os mesmos.
- **Mestre é `gm`** em todo o contrato (`gm`, `isGm`, `role: "gm"`); jogador é `player`, ficha é `character`, bandeja é `tray`, pedido de teste é `rollRequest`.
- **Booleanos** com `is` (`isGm`, `isPast`, `isNpc`, `isRead`) e permissões com `can` (`canEdit`, `canRespond`).
- **Erros:** `title` e `detail` dos ProblemDetails em PT-BR; as extensões em inglês (`code`, `invitees`, `rejected`, `retryAfterSeconds`, `position`, `reason`), e o `code` em snake_case (`already_rolled`).
- **Não muda:** o JSON livre do usuário (o conteúdo de `data` e `notes` da ficha, de `layout` e de `content` do documento), os textos de e-mail, os nomes gerados para o usuário e as frases de confirmação ("desejo excluir a campanha").
- **No código:** as propriedades C# ficam em português e o `GlossarioDoContrato` (uma `JsonNamingPolicy`) dá o nome do contrato no MVC, no SignalR e no JSON gravado; o `NomesDoContratoNaQuery` faz o mesmo nos parâmetros de query. Os nomes com dois sentidos usam `[JsonPropertyName]` no record.
- **Dados já gravados:** as migrations `ContratoEmInglesValores` (valores das colunas de texto e os três índices parciais com filtro no status) e `ContratoEmInglesJson` (`dados` das notificações e das atividades, `resultados` e `teste` das rolagens, `teste` dos pedidos) converteram tudo, com `Down` para voltar.

## Autenticação

ASP.NET Identity (sem roles) para usuários e senhas, JWT para o access token e refresh token próprio, guardado no banco. Swagger em `/swagger` (só em Development), com o botão **Authorize** para colar o access token.

| Endpoint                             | Entrada                         | Saída                                                                                                                                                                                                                                                           |
| ------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/register`            | `{name, nick, email, password}` | 201 `{id, name, nick, email}`                                                                                                                                                                                                                                   |
| `POST /api/auth/login`               | `{email, password}`             | 200 `{accessToken, expiresAt}` + cookie `rpguild_refresh`                                                                                                                                                                                                       |
| `POST /api/auth/google`              | `{idToken}`                     | 200 `{accessToken, expiresAt}` + cookie (conta ligada ou com o mesmo e-mail) · 200 `{needsNick: true, signupToken, name, email}` (sem conta) · 401 token inválido ou e-mail não verificado · 409 e-mail ligado a outra conta Google · 503 sem `Google:ClientId` |
| `POST /api/auth/google/complete`     | `{signupToken, nick, name}`     | 200 `{accessToken, expiresAt}` + cookie · 400 nick ou nome fora da regra · 401 token de cadastro inválido ou vencido ("Tempo esgotado") · 409 nick em uso, e-mail em uso ou Google já cadastrado · 503                                                          |
| `POST /api/auth/refresh`             | cookie                          | 200 `{accessToken, expiresAt}` + cookie novo                                                                                                                                                                                                                    |
| `POST /api/auth/logout`              | cookie                          | 204, revoga o refresh e apaga o cookie                                                                                                                                                                                                                          |
| `GET /api/auth/nick-available?nick=` | —                               | 200 `{available}` · 400 nick fora da regra (erro em `nick`)                                                                                                                                                                                                     |
| `POST /api/auth/forgot-password`     | `{email}`                       | 204 sempre; manda o link por e-mail só se o e-mail tem conta                                                                                                                                                                                                    |
| `POST /api/auth/reset-password`      | `{token, newPassword}`          | 204 · 400 se o token for inválido, usado ou vencido, ou se a senha não seguir a política                                                                                                                                                                        |

Os endpoints do próprio usuário (`/api/me`) estão em [Perfil](#perfil).

Erros em ProblemDetails: 400 validação (`errors` por campo, em camelCase, inclusive os parâmetros de query e os erros de model binding, pelo `ChavesDeValidacao`) ou token de redefinição inválido · 401 credencial ou sessão inválida (mensagem genérica, sem dizer se foi o e-mail ou a senha) · 409 e-mail ou nick em uso · 423 conta bloqueada.

**Fluxo**

1. **Access token** (JWT HS256, 15 min, claims `sub`, `email`, `nick`, `name` e `sid`): vai no corpo do login/refresh e o front manda no header `Authorization: Bearer`. Validade conferida sem tolerância de relógio.
   - `sid` é a **sessão**: o `family_id` do refresh token. O login cria a família e o refresh mantém o mesmo `sid`. É com ele que a troca de senha e a confirmação de e-mail derrubam "as outras sessões" e mantêm a atual.
2. **Refresh token** (64 bytes aleatórios, 14 dias): vai **só** no cookie `rpguild_refresh` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/auth`), nunca no corpo. No banco (`refresh_tokens`) fica só o hash SHA-256.
3. **Rotação:** cada `refresh` revoga o token usado (`revoked_at`, `replaced_by_id`) e emite outro na mesma família (`family_id`). Cada login começa uma família nova.
4. **Reuso:** se chegar um refresh já revogado, alguém pode ter copiado o cookie. A família inteira é revogada e a resposta é 401: os dois lados precisam entrar de novo.
5. **Lockout:** 5 senhas erradas bloqueiam a conta por 15 minutos (423). A senha atual errada em `PUT /api/me/email` e `PUT /api/me/password` também conta, no mesmo contador do login (`AccessFailedAsync`). Com a conta bloqueada, os dois endpoints respondem 423 como o login, mesmo com a senha certa, e a senha certa zera o contador.
6. **Regras de conta:** nick com 3 a 20 caracteres (`A-Z`, `a-z`, `0-9`, `_`), único sem diferenciar caixa (`nick_normalizado`); e-mail único; senha com 8+ caracteres, uma letra e um número.
7. **Consulta de nick** (`nick-available`, anônimo): para o cadastro e o perfil avisarem enquanto a pessoa digita. Nick fora da regra dá 400 com o erro em `nick`; a comparação é a mesma do cadastro, sem diferenciar caixa. O próprio nick de quem está logado também sai `available: false` (o front trata o nick atual). O 409 do cadastro e do `PUT /api/me` continua valendo.

**Login com Google**

O front usa o Google Identity Services (botão oficial, que devolve um **ID token**); a API valida o token com o `Google.Apis.Auth` (`GoogleJsonWebSignature.ValidateAsync`: assinatura, emissor, validade e `Audience = Google:ClientId`). Não há redirect nem client secret.

1. `POST /api/auth/google` (`GoogleAuthService.EntrarAsync`):
   - Token inválido, de outro Client ID ou com `email_verified` false: 401.
   - Usuário com esse `google_subject`: entra (mesma sessão do login: access token no corpo, refresh no cookie).
   - Senão, usuário com o mesmo e-mail (sem diferenciar caixa): grava o `google_subject`, marca o e-mail como confirmado e entra. Se esse usuário já está ligado a **outra** conta Google, 409.
   - Senão, **não cria a conta**: responde 200 com `{needsNick: true, signupToken, name, email}`.
2. O `signupToken` é um JWT HS256 assinado com a `Jwt:Key`, mas com o público `rpguild-google-signup` (`TokenDeCadastroDoGoogle`): vale **15 minutos**, leva `sub`, `email` e `name` do Google e não serve como Bearer (nem o access token serve como token de cadastro). A validade é conferida pelo `TimeProvider` da API.
3. `POST /api/auth/google/complete` valida o token, o nick (mesmas regras e disponibilidade do cadastro) e o nome, e cria a conta **sem senha** (`password_hash` null), com o e-mail confirmado, sem avatar e com o `google_subject`. Manda o aviso de boas-vindas e entra.
4. **Conta sem senha:** o login por senha dá o mesmo 401 de credenciais inválidas (não revela que a conta é do Google). O "Esqueci a senha" funciona e cria a senha. `POST /api/me/password/set` define a primeira senha (veja [Perfil](#perfil)). Trocar e-mail e trocar senha respondem 400 "Conta sem senha". Trocar o e-mail não mexe no vínculo com o Google.
5. **Sem `Google:ClientId`** os dois endpoints respondem 503 (`TipoErro.Indisponivel`) e o resto da API funciona.
6. **Banco:** `users.google_subject` (`varchar(255)`, nulo, índice único `ix_users_google_subject`; vários null não conflitam). O `password_hash` do Identity já era nulo. Migration `AddLoginComGoogle`.
7. **Nos testes**, a `RPGuildApiFactory` troca o validador por um `FakeValidadorDoGoogle` (`factory.Google.Emitir(identidade)` devolve um "ID token" aceito; `Habilitado = false` simula a API sem Client ID). O `ValidadorDoGoogle` de verdade não tem teste automatizado contra o Google.

**Recuperação de senha**

1. `forgot-password` responde **sempre 204**, para não revelar quais e-mails têm conta. Sem conta, não manda nada: só registra no log (`Information`), com o e-mail mascarado. Com conta, manda o e-mail com o link `{Front:BaseUrl}/redefinir-senha?token=<token>`. O e-mail não vai na URL.
2. O token é opaco: `Base64Url("{userId}:{token do Identity}")`, gerado por `GeneratePasswordResetTokenAsync`. Ele vale **1 hora** (`DataProtectionTokenProviderOptions.TokenLifespan`).
3. **Uso único:** o reset troca o security stamp do usuário, e o token usado (e qualquer outro emitido antes dele) deixa de valer.
4. Depois do reset, **todas as sessões caem**: todos os refresh tokens do usuário são revogados e é preciso entrar de novo. O lockout não muda. A revogação é a mesma da troca de senha e de e-mail (`RefreshTokenService.RevogarOutrasSessoesAsync`), aqui sem sessão atual.
5. As chaves do Data Protection, que assinam o token, ficam no Postgres (`data_protection_keys`, app `RPGuild`). Assim o link continua valendo depois de reiniciar a API.

No front, as chamadas a `/api/auth/*` precisam de `credentials: "include"` para o navegador mandar e receber o cookie. Em produção o site e a API ficam no mesmo endereço (o Cloudflare Pages repassa `/api` e `/hubs`), por isso `SameSite=Lax` basta.

**Configuração**

| Chave                       | Para quê                                                                                                                                              | Dev (`appsettings.Development.json`) | Produção (variável de ambiente)                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------ |
| `Jwt:Key`                   | Chave HS256, mínimo 32 bytes                                                                                                                          | chave fixa de dev                    | `Jwt__Key` (obrigatória; sem ela a API não sobe) |
| `Jwt:Issuer`                | Emissor do token                                                                                                                                      | `rpguild-api`                        | `Jwt__Issuer`                                    |
| `Jwt:Audience`              | Público do token                                                                                                                                      | `rpguild-web`                        | `Jwt__Audience`                                  |
| `Cors:Origins`              | Origens do front (com `AllowCredentials`). **Só em Development**: em produção o Pages repassa `/api` e o front fica no mesmo endereço, sem CORS       | `http://localhost:5173`              | não se usa                                       |
| `Database:MigrateOnStartup` | Aplica as migrations do EF ao subir a API                                                                                                             | `false`                              | `Database__MigrateOnStartup=true`                |
| `Front:BaseUrl`             | Base dos links nos e-mails (obrigatória; sem ela a API não sobe)                                                                                      | `http://localhost:5173`              | `Front__BaseUrl`                                 |
| `Google:ClientId`           | Client ID OAuth ("Aplicativo da Web") do Google, o mesmo do `VITE_GOOGLE_CLIENT_ID` do front. **Opcional:** sem ele, `/api/auth/google*` responde 503 | `.env` (`Google__ClientId`)          | `Google__ClientId`                               |

Nos testes, a `RPGuildApiFactory` define uma chave própria e aceita um `TimeProvider` (por exemplo `FakeTimeProvider`) para controlar o relógio. O helper `CriarUsuarioELogarAsync()` devolve o access token e o cookie de refresh; `LogarAsync(usuario)` abre outra sessão do mesmo usuário e `SessaoContinuaAsync(cookie)` diz se uma sessão ainda renova. O `PedirRedefinicaoAsync()` devolve o token de redefinição que veio no e-mail, e o `PedirTrocaDeEmailAsync(logado)`, o token de troca de e-mail.

## Limite de requisições

Contra abuso (`Http/LimiteDeRequisicoes.cs`, com o rate limiter do ASP.NET). Conta por usuário; sem login, por IP (no IPv6, pela rede /64). Acima do limite: **429** com `Retry-After`, `retryAfterSeconds` e `code: "too_many_requests"`.

| Limite   | Valor                                         | Onde                                                                                  |
| -------- | --------------------------------------------- | ------------------------------------------------------------------------------------- |
| Geral    | 300 pedidos de uma vez, e mais 10 por segundo | toda a API, inclusive abrir conexão nos `/hubs`; menos o `/health`                    |
| `Senha`  | 20 por minuto                                 | login, Google, `reset-password`, trocar a senha e confirmar e-mail                    |
| `Email`  | 30 por hora                                   | cadastro (também pelo Google), `forgot-password`, trocar o e-mail e pedido de amizade |
| `Upload` | 200 por hora                                  | `POST /api/uploads/sign`                                                              |

- As mensagens dentro de um WebSocket já aberto não contam. O 429 da [bandeja](#rolagens) e o das [conversas](#conversas) são à parte e continuam valendo.
- Pedido que chega sem o IP da pessoa (o endereço dos Workers da Cloudflare, como na prévia do link de convite) não tem limite por IP: contar por ele juntaria todo mundo.
- A contagem fica na memória da API e zera quando ela reinicia.
- Desliga com `LimiteDeRequisicoes:Habilitado=false`. Nos testes já vem desligado; o `LimiteDeRequisicoesTests` liga.

## Perfil

Endpoints do usuário logado. Todos exigem `Authorization: Bearer`, menos o `confirm`, que é anônimo porque o link chega por e-mail.

| Endpoint                     | Entrada                                          | Saída                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/me`                | —                                                | 200 `{id, name, nick, email, avatarPath, avatarUrl, memberSince, bio, playsAs, favoriteSystems, preferences: {diceColor, trayColor, customDice, savedDice}, hasPassword, hasGoogle}`                                                                                                         |
| `PUT /api/me`                | `{name, nick, avatarPath?, bio?, playsAs?, favoriteSystems?}`                    | 200 com o perfil · 400 avatar fora da pasta do usuário · 409 nick em uso                                                                                                                                                  |
| `PUT /api/me/preferences`    | `{diceColor, trayColor, savedDice?}`             | 200 `{diceColor, trayColor, customDice, savedDice}` · 400 formato inválido                                                                                                                                                                       |
| `PUT /api/me/email`          | `{newEmail, password}`                           | 202 e manda a confirmação para o novo endereço · 400 senha incorreta ou mesmo e-mail · 409 e-mail em uso · 423 conta bloqueada                                                                                            |
| `POST /api/me/email/confirm` | `{token}` (anônimo; Bearer opcional)             | 204 · 400 token inválido, usado ou vencido · 409 e-mail tomado depois do pedido                                                                                                                                           |
| `PUT /api/me/password`       | `{currentPassword, newPassword}`                 | 204 · 400 senha atual incorreta, nova fora da política ou conta sem senha · 423 conta bloqueada                                                                                                                           |
| `POST /api/me/password/set`  | `{newPassword}`                                  | 204 · 400 fora da política · 409 a conta já tem senha                                                                                                                                                                     |
| `DELETE /api/me`             | `{password}` ou, na conta sem senha, `{idToken}` | 204 e apaga o cookie de refresh · 400 senha incorreta ou confirmação do Google inválida · 409 mestre de campanha (extensão `campaigns: [{id, name}]`) · 423 conta bloqueada · 503 conta sem senha e sem `Google:ClientId` |

**Nome, nick e avatar (`PUT /api/me`)**

1. Nome obrigatório (até 100 caracteres). O nick segue a regra do cadastro e pode ser trocado se estiver livre (único sem diferenciar caixa; trocar só a caixa do próprio nick vale).
2. `avatarPath` é o `path` devolvido pelo [`POST /api/uploads/sign`](#uploads). Só vale um path dentro da pasta do próprio usuário (`avatars/{userId}/...`, sem `..`, `.`, `\` ou segmentos vazios); senão, 400. `null` remove o avatar.
3. **Ao trocar ou remover o avatar, o arquivo antigo é apagado do bucket**, depois de salvar o perfil. Se a exclusão falhar, a falha vai para o log (`Warning`, com o path) e a requisição segue com 200; o arquivo fica órfão no bucket.
4. `avatarUrl` é a URL pública do avatar (bucket público), montada a partir do `avatarPath`; `null` sem avatar.
5. **Apresentação**, tudo opcional: `bio` (até 300 caracteres), `playsAs` (`gm`, `player` ou `both`) e `favoriteSystems` (até 10 slugs de `/api/systems`). O `PUT` substitui os três: o que não vier fica vazio. Quem abre o perfil vê (`GET /api/users/{nick}`).

**Preferências de cor (`PUT /api/me/preferences`)**

1. Guardadas em `users.cor_do_dado` e `users.cor_da_bandeja` (texto, nulas). Quem já existia fica com `null`, que significa "o padrão do front". O `PUT /api/me` não mexe nelas.
2. O `PUT` **substitui as duas**: os dois campos vêm sempre no corpo e cada um aceita `null` (volta ao padrão). A resposta é `{diceColor, trayColor, customDice, savedDice}` como ficou gravado; o `GET /api/me` devolve o mesmo em `preferences`.
3. `diceColor` é um texto único: o id de um dado pronto (slug: minúsculas, dígitos, `-` e `_`, de 1 a 32 caracteres), uma cor `#RRGGBB` **ou** um dado personalizado, `#RRGGBB/#RRGGBB/textura/material` (cor do dado e dos números). O back só valida o formato (não conhece as listas do front) e grava em minúsculas. `customDice` é o último `diceColor` que começou com `#`: a API guarda sozinha, para a pessoa voltar a ele depois de usar um pronto ou copiar o de alguém.
   `savedDice` são os dados personalizados guardados (até 12, `users.dados_salvos`). Sem o campo no `PUT`, um `diceColor` personalizado novo entra no fim da lista, se couber; com o campo, a lista mandada substitui a guardada (é como se edita ou exclui um).
4. `trayColor` é um destes valores: `blue`, `white`, `gold`, `black`, `pink`, `purple`, `green`, `red` (hexágono), `star-yellow`, `star-black`, `star-white`, `star-blue`, `star-red`, `star-green` (estrela); `null` é a padrão do front (a hexagonal vermelha).
5. Formato inválido dá 400 (ProblemDetails com o erro em `errors.diceColor`, `errors.trayColor` ou `errors.savedDice`).
6. Excluir a conta não tem tratamento extra: as colunas ficam no próprio usuário. As migrations são `AddPreferenciasDeCor` e `PerfilNovo` (o dado personalizado e a apresentação) e `DadosSalvos`.

**Troca de e-mail**

1. `PUT /api/me/email` confere a senha atual, grava o endereço em `users.email_pendente` e manda para o **novo** e-mail o link `{Front:BaseUrl}/confirmar-email?token=<token>`. O e-mail da conta **não muda** ainda; o login continua com o antigo.
2. O token tem o mesmo formato do de redefinição (`Base64Url("{userId}:{token do Identity}")`, mesmo codec), gerado por `GenerateChangeEmailTokenAsync` para o e-mail pendente. Vale **1 hora** (o mesmo provider do reset). Um pedido novo troca o pendente, e o token do pedido anterior deixa de valer.
3. `POST /api/me/email/confirm` aplica a troca com `ChangeEmailAsync` (o `UserName` acompanha o e-mail, como no cadastro), limpa o `email_pendente` e troca o security stamp: o token é de uso único.
4. Depois da troca, o **e-mail antigo** recebe o aviso "e-mail alterado" e as **outras sessões caem**. Se a confirmação vier com Bearer, a sessão do `sid` dele continua; sem Bearer, todas caem.

**Conta sem senha (entrou pelo Google)**

- `hasPassword` e `hasGoogle` no `GET /api/me` dizem ao Perfil o que mostrar.
- `POST /api/me/password/set` cria a primeira senha sem pedir a atual (não há), com a política do cadastro; só funciona se a conta não tem senha (senão, 409). Como na troca: aviso "senha alterada" e as outras sessões caem.
- `PUT /api/me/email` e `PUT /api/me/password` respondem 400 "Conta sem senha": a pessoa define uma senha antes.
- `DELETE /api/me`: a conta com senha continua confirmando com a senha (só `idToken` dá 400 "Senha incorreta"). A conta sem senha confirma com o Google: o front pede a conta de novo e manda o `idToken` novo; a API exclui só se ele for válido, emitido há **menos de 5 minutos** e do mesmo `google_subject` da conta (`ConfirmacaoDoGoogle`). Senão, 400 "Confirmação inválida".

**Troca de senha**

`PUT /api/me/password` confere a senha atual (400 se errada) e aplica a mesma política do cadastro na nova. No sucesso, as **outras sessões caem** (a do `sid` continua) e o usuário recebe o aviso "senha alterada", que orienta a usar o "Esqueci minha senha" se não foi a própria pessoa que trocou.

**Exclusão da conta (`DELETE /api/me`)**

1. Confere a senha atual com o bloqueio do login, como a troca de e-mail e de senha: errada dá 400 e conta no contador; com a conta bloqueada, 423.
2. **Mestre de alguma campanha:** 409 com a extensão `campaigns: [{id, name}]`. A pessoa precisa excluir essas campanhas antes (não há transferência de campanha).
3. **Numa transação só** (`ExclusaoDeContaService`):
   - Em cada campanha em que joga, ela sai como numa [remoção de jogador](#saída-de-player) em que o mestre escolhe `delete` para todas as fichas (os personagens prontos voltam para ele) e para os documentos (`SaidaDePlayerService.TirarNaExclusaoDaContaAsync`, o mesmo núcleo da remoção): fichas, pastas, documentos, layouts, convites das sessões futuras, chamados do pedido de teste aberto (que encerra se for o caso), a linha da grade e `campaign_members`; o pedido de saída pendente fica aprovado.
   - Todos os convites de sessão dela são apagados, inclusive os das sessões passadas e os das campanhas de que ela já tinha saído (a FK é restrict).
   - O usuário é apagado. Vão junto, pelo cascade do banco: amizades e pedidos de amizade (enviados e recebidos), notificações, tours vistos, rolagens, refresh tokens, convites de campanha recebidos e pedidos de saída.
   - As **atividades** das campanhas (`campaign_activities`) ficam: a FK `user_id` é `SET NULL` (migration `AtividadeSemAutorAposExcluirConta`), e o autor sai com `userId: null`, o nome e o nick do snapshot e `avatarUrl: null`.
4. **Depois do commit:** o avatar, os retratos das fichas e as imagens dos documentos que nenhum outro documento usa saem do storage (falha só no log); saem os eventos de cada campanha, como na remoção (`MemberChanged` "left", `LeaveRequestChanged` "approved" se havia pedido, `TrayPresenceChanged`, `SessionChanged` "invitees", `RollRequestChanged` e `CharacterDeleted`, quando couber), sem os avisos nº 15 e 16; e o e-mail `account_deleted` vai para o endereço que a conta tinha (guardado antes de apagar).
5. O cookie `rpguild_refresh` é apagado na resposta. O access token que o front ainda tiver deixa de servir: `GET /api/me` responde 401.

## Tours

Tours guiados da interface. O back só guarda **qual versão de cada tour o usuário já viu**; o conteúdo do tour fica no front. Os dois endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                   | Entrada     | Saída                                                 |
| -------------------------- | ----------- | ----------------------------------------------------- |
| `GET /api/me/tours`        | —           | 200 `[{tour, version, seenAt}]`                       |
| `PUT /api/me/tours/{tour}` | `{version}` | 204 · 400 tour fora da lista ou `version` menor que 1 |

**Lista fixa:** `character`, `character_coc` (ficha do Call of Cthulhu), `character_fu` (ficha do Fabula Ultima), `campaign_gm`, `campaign_player`, `schedule`, `messages`, `profile` e `floating_windows` (a dica das janelas flutuantes), em `RPGuild.Domain.Tours.Tour`. O nome é comparado exatamente, com a caixa (`Ficha` dá 400). Tour novo entra no código, não no banco.

**Regras**

1. O `PUT` grava a versão e o `visto_em` (pelo `TimeProvider`). **A versão nunca diminui:** se já há uma versão maior gravada, nada muda e a resposta continua 204. Com a mesma versão, só o `visto_em` é atualizado.
2. A gravação é um upsert só (`INSERT ... ON CONFLICT ... DO UPDATE ... WHERE user_tours.versao <= EXCLUDED.versao`), então dois `PUT` ao mesmo tempo não brigam pela PK.
3. O `GET` traz só os tours que o usuário já viu (tour nunca visto não aparece), em ordem alfabética do `tour`, e só os do próprio usuário.
4. **No front:** cada tour tem uma versão atual no código. O front compara com a versão vista; se a atual for maior, ou o tour não aparecer na lista, o tour abre sozinho. Ao fechar ou terminar, o front manda o `PUT` com a versão atual. Mudou o tour e quer mostrar de novo a todo mundo? Sobe a versão no front.

**Modelo:** tabela `user_tours` (`user_id`, `tour`, `versao`, `visto_em`), PK (`user_id`, `tour`), FK para `users` em cascade. Migration `AddTours`.

## Uploads

| Endpoint                 | Entrada                        | Saída                                                                                      |
| ------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------ |
| `POST /api/uploads/sign` | `{type, contentType}` (Bearer) | 200 `{uploadUrl, path, publicUrl}` · 400 tipo não suportado ou `contentType` fora da lista |

Imagens ficam no Supabase Storage, no bucket público `imagens`. A API não recebe o arquivo: ela gera uma URL assinada e o front sobe direto no Storage.

**Fluxo**

1. O front chama `POST /api/uploads/sign` com o `type` e o `contentType` do arquivo. Tipos: `avatar`, `cover` e `banner` (os dois últimos da [campanha](#campanhas)), `portrait` (da [ficha](#fichas)) `document` (imagem dentro de um [documento](#documentos)), `mindmap` (imagem de um item de um [mapa mental](#mapas-mentais)), `message` (foto de uma [conversa](#conversas)) e `group` (foto de um grupo de conversa). Outro tipo responde 400 ("ainda não suportado").
2. `contentType` permitido (o mesmo para todos os tipos): `image/jpeg`, `image/png`, `image/webp`, `image/gif`. A API escolhe o path, com a extensão vinda do `contentType` (`jpg`, `png`, `webp`, `gif`):
   - avatar: `avatars/{userId}/{guid}.{ext}`;
   - capa e banner: `campaigns/{userId}/{guid}.{ext}`. A pasta é de quem sobe, porque a campanha ainda não existe na hora do upload;
   - retrato: `characters/{userId}/{guid}.{ext}`, também na pasta de quem sobe;
   - documento: `documents/{userId}/{guid}.{ext}`, na pasta de quem sobe.
   - mapa mental: `mindmaps/{userId}/{guid}.{ext}`, na pasta de quem sobe;
   - foto de conversa: `messages/{userId}/{guid}.{ext}`, na pasta de quem sobe.
3. A resposta traz a `uploadUrl` (assinada, com `?token=`; o Supabase a deixa valer por 2 horas), o `path` e a `publicUrl`.
4. O front sobe o arquivo com `PUT` na `uploadUrl`, corpo binário e `Content-Type` do arquivo. Não precisa de chave nem de Bearer: o token da URL autoriza só aquele path.
5. Com o upload feito, o front manda o `path` em `PUT /api/me` (`avatarPath`) no `POST`/`PUT` da campanha (`coverPath`, `bannerPath`) ou no `POST`/`PATCH` da ficha (`portraitPath`). A imagem antiga é apagada do bucket nessa hora. A imagem de documento não vai por path: vai no conteúdo do documento, pela `publicUrl` (veja [Imagens](#documentos)).

**Limites:** 5 MB por arquivo e os mesmos tipos de imagem, configurados **no bucket** do Supabase. Como a API não vê o arquivo, quem barra o tamanho é o Storage.

**Implementação:** `IStorageService` (Application) com `CriarUrlDeUploadAsync`, `ObterUrlPublica` e `ApagarAsync`. O `SupabaseStorageService` (Infrastructure) usa a API REST do Storage com `HttpClient`, sem SDK:

| Operação               | Requisição                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| URL assinada de upload | `POST {Url}/storage/v1/object/upload/sign/{bucket}/{path}` → `{url}` relativa a `/storage/v1` |
| URL pública            | `{Url}/storage/v1/object/public/{bucket}/{path}` (sem chamada)                                |
| Exclusão               | `DELETE {Url}/storage/v1/object/{bucket}` com `{"prefixes": [path]}`                          |

A chave é do formato novo (`sb_secret_...`), que não é JWT: ela vai **só** no header `apikey`. No `Authorization: Bearer` o Supabase tenta ler como JWT e rejeita. O `HttpClient` tem os headers redigidos no log.

**Configuração**

| Chave                 | Valor                                                                               | Dev    | Produção               |
| --------------------- | ----------------------------------------------------------------------------------- | ------ | ---------------------- |
| `Supabase:Url`        | base do projeto, `https://<projeto>.supabase.co` (sem `/rest/v1` nem `/storage/v1`) | `.env` | `Supabase__Url`        |
| `Supabase:ServiceKey` | secret key do projeto (`sb_secret_...`)                                             | `.env` | `Supabase__ServiceKey` |
| `Supabase:Bucket`     | `imagens` (público)                                                                 | `.env` | `Supabase__Bucket`     |

- Sem `Supabase:Url`, `Supabase:ServiceKey` ou `Supabase:Bucket` (ou com uma `Url` que não é absoluta), a API **não sobe**, e a mensagem diz quais chaves faltam. Vale também para o `dotnet ef`, como no e-mail.
- A `ServiceKey` **nunca** vai para o front, para o log ou para arquivo versionado. No `.env.example` as chaves ficam vazias.
- Nos testes, a `RPGuildApiFactory` troca o storage por um `FakeStorageService`, que guarda em memória os paths com URL criada e os apagados (`factory.Storage.Apagados`) e pode simular falha na exclusão (`FalharAoApagar`). O `SupabaseStorageService` não tem teste automatizado; ele é validado manualmente contra o projeto real.

## Taberna

Amizades entre usuários. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                                  | Entrada         | Saída                                                                                                                                     |
| ----------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/friends`                        | —               | 200 `[{userId, name, nick, avatarUrl, campaignsInCommon, friendsSince, alias}]`                                                           |
| `GET /api/friends/requests`               | —               | 200 `{received: [{id, from, createdAt}], sent: [{id, to, createdAt}]}`                                                                    |
| `POST /api/friends/requests`              | `{emailOrNick}` | 201 `{id, to, createdAt}` · 400 vazio, inválido ou para si mesmo · 404 ninguém com esse e-mail ou nick · 409 já amigos ou pedido pendente |
| `POST /api/friends/requests/{id}/accept`  | —               | 204 · 404 pedido inexistente ou que não é para mim · 409 não está pendente                                                                |
| `POST /api/friends/requests/{id}/decline` | —               | 204 · 404 · 409 (mesmas regras do aceite)                                                                                                 |
| `DELETE /api/friends/requests/{id}`       | —               | 204 (cancela o pedido enviado) · 404 inexistente ou não é meu · 409 não está pendente                                                     |
| `PUT /api/friends/{userId}/alias`         | `{alias}`       | 204: apelido particular, até 40 caracteres; vazio ou `null` tira. Só quem deu vê, e some com a amizade · 404 se não são amigos            |
| `DELETE /api/friends/{userId}`            | —               | 204 (desfaz a amizade) · 404 se não são amigos                                                                                            |

`from` e `to` são `{userId, name, nick, avatarUrl}`.

**Modelo:** tabela `friendships` (`id`, `requester_id`, `addressee_id`, `status` = `pending` / `accepted` / `declined`, `created_at`, `responded_at`), com FKs para `users` em cascade. Há **uma linha por par de usuários**, não importa quem pediu: o índice único `ix_friendships_par` é sobre `(LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))`. Esse índice é de expressão e fica só na migration `AddFriendships`, porque o EF não modela esse tipo.

**Enviar**

1. `emailOrNick` com `@` no meio é e-mail, e a busca é por e-mail. Senão, é nick, com ou sem `@` na frente (`@muirenn`), sem diferenciar caixa (`Nick.Normalizar`). Vazio, só `@` ou nick fora da regra dá 400.
2. Para si mesmo dá 400 e ninguém encontrado dá 404.
3. Já são amigos dá 409, e já ter um pedido pendente meu para a pessoa também.
4. Pedido pendente **dela para mim** dá 409 com "Essa pessoa já te enviou um pedido. Aceite na sua lista." Não há aceite automático. Se os dois pedirem ao mesmo tempo, o índice único do par barra o segundo (Postgres 23505 em `ix_friendships_par`) e ele recebe esse mesmo 409.
5. Um pedido **recusado** pode ser reenviado na hora, por qualquer um dos dois. A linha recusada vira um pedido pendente novo, com o mesmo id, o novo sentido e o `created_at` do reenvio.
6. O destinatário recebe o aviso nº 5 ([Notificações](#notificações)): `amizade_recebida` no sininho e o e-mail com o nome e o @nick de quem pediu e o link `{Front:BaseUrl}/taberna`. O e-mail vai pela fila, então o 201 não depende do envio.

**Responder e desfazer**

- Só o destinatário aceita ou recusa, e só quem enviou cancela. Para qualquer outra pessoa, o pedido "não existe" (404).
- Só pedido pendente pode ser respondido ou cancelado (409).
- Aceitar e recusar preenchem o `responded_at`. Cancelar apaga a linha.
- Quem pediu recebe no sininho `friend_request_accepted` (nº 6) ou `friend_request_declined` (nº 7), com o id, o nome e o nick de quem respondeu. Não há e-mail.
- Remover amigo apaga a linha e quem foi removido não recebe nada (aviso nº 8 = N). Qualquer um dos dois pode remover, e depois os dois podem pedir de novo.

**Listas**

- `GET /api/friends`: as amizades mais recentes primeiro (`friendsSince` = `responded_at` do aceite, decrescente). `campaignsInCommon` conta as campanhas em que os dois participam, como mestre ou jogador (convite pendente não conta). Vem de Campanhas pela porta `ICampanhasEmComum`.
- `GET /api/friends/requests`: só os pendentes, os mais novos primeiro, separados em recebidos e enviados.
- **Nenhuma das duas listas é paginada.**
- Nenhuma resposta da Taberna tem e-mail. Mesmo num pedido feito por e-mail, o enviado mostra o @nick.
- O `avatarUrl` é a URL pública do avatar no storage (o mesmo `IStorageService.ObterUrlPublica` do perfil), ou null.

Nos testes, `TabernaDeTeste` cria vários usuários logados (`CriarUsuariosLogadosAsync`, `CriarDoisUsuariosLogadosAsync`) e deixa dois amigos direto no banco (`TornarAmigosAsync`, com o "amigos desde" controlável). `ClienteDaTaberna` faz as chamadas e monta as URLs.

### Perfil de outro usuário

| Endpoint                | Entrada    | Saída                                                                                                                                                                                  |
| ----------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/users/{nick}` | — (Bearer) | 200 `{userId, name, nick, avatarUrl, memberSince, bio, playsAs, favoriteSystems, diceColor, trayColor, campaignsInCommon: [{id, name}], friendship: {status, requestId, friendsSince}}` · 404 ninguém com esse nick (ou nick fora da regra) |

- Qualquer usuário logado vê o perfil de qualquer outro, pelo nick (sem diferenciar caixa). Nunca leva e-mail.
- `memberSince` é a criação da conta. `campaignsInCommon` são as campanhas em que quem vê e o dono participam (mestre ou jogador), em ordem alfabética, pela porta `ICampanhasEmComum.ListarAsync`.
- `friendship.status`: `self` (o próprio perfil), `none` (sem amizade nem pedido pendente; pedido recusado também), `friends` (com `friendsSince`), `request_sent` ou `request_received` (com o `requestId` do pedido pendente, para aceitar ou cancelar pelos endpoints da Taberna).
- O convite de amizade da campanha e do perfil usa o mesmo `POST /api/friends/requests` (com o nick).

## Campanhas

Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                                    | Entrada                                                            | Saída                                      |
| ------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| `GET /api/systems`                          | —                                                                  | 200 `[{slug, name, isActive}]`             |
| `POST /api/campaigns`                       | `{name, description?, system, coverPath?, bannerPath?, invitees?}` | 201 detalhe · 400                          |
| `GET /api/campaigns`                        | —                                                                  | 200 `[card]`, na ordem da grade do usuário |
| `PUT /api/campaigns/order`                  | `{campaignIds[]}`                                                  | 204 · 400                                  |
| `GET /api/campaigns/{id}`                   | —                                                                  | 200 detalhe · 404                          |
| `GET /api/campaigns/{id}/members`           | —                                                                  | 200 `[member]` · 404                       |
| `PUT /api/campaigns/{id}/members/me/avatar` | `{avatarPath}` (string ou null)                                      | 200 `member` · 400 path fora da pasta da pessoa · 404 |
| `PUT /api/campaigns/{id}`                   | `{name, description?, coverPath?, bannerPath?}`                    | 200 detalhe · 400 · 403 · 404              |
| `PUT /api/campaigns/{id}/rule-options`      | `{allowRolledAbilities, allowRolledHp, optionalRules}`             | 200 detalhe · 400 · 403 · 404              |
| `PUT /api/campaigns/{id}/development-phase` | `{open}` (Call of Cthulhu)                                         | 200 detalhe · 400 · 403 · 404              |
| `DELETE /api/campaigns/{id}`                | `{confirmName, confirmPhrase}`                                     | 204 · 400 · 403 · 404                      |

**Materiais e fabricação (Fabula Ultima, passo 15).** Tabelas `campaign_materials` e `crafting_requests` (migration `MateriaisEFabricacao`; FK cascade para `campaigns` e, nos pedidos, para `characters`). Tempo real no `CampaignHub`: `MaterialsChanged` `{campaignId, materialId, action: created | updated | deleted | moved}` e `CraftingRequestChanged` `{campaignId, pedidoId, action: created | approved | rejected | canceled}`, só ids, para o grupo da campanha. A regra opcional `fu.materials` só liga a tela: a API não confere.

**Baú de tecnosferas (Fabula Ultima, passo 16).** Tabela `campaign_technospheres` (migration `TecnosferasDoBau`; FK cascade para `campaigns`; `kind` mnemosphere ou hoplosphere, `payload` jsonb até 4 KB; no máximo 200 por campanha). O mestre cria, edita e apaga; mestre e jogador passam esferas entre o baú e `data.technospheres` da ficha (o mestre, em qualquer ficha de jogador; o jogador, só na própria; ficha de NPC não vale). Tempo real: `TechnospheresChanged` `{campaignId, esferaId, action: created | updated | deleted | moved}`, só ids. Campanha de outro sistema: 409 `materials_only_fu`. A regra da mesa (`fu.technospheres.*`) só liga a tela: a API não confere.

**Veículos de Grupo (Fabula Ultima, passo 17).** Tabela `campaign_vehicles` (migration `VeiculosDoGrupo`; FK cascade para `campaigns`; `data` jsonb até 32 KB com a ficha de NPC e `battle` jsonb até 4 KB com `active`, `crew`, `hp`, `mp`, `statuses`, `surrendered`). Até 5 por campanha, nível de 5 a 60; só em campanhas de Fabula Ultima. Qualquer membro cria e edita (o nível guardado não muda na edição); o mestre atualiza no porto (`dock`: nível = maior nível entre as fichas dos jogadores), liga o modo veículo (zera a batalha) e apaga. Cada jogador declara o papel da própria ficha (`crew` ou `solo`); o mestre declara por qualquer um. Eventos SignalR `VehiclesChanged`.

**Formatos** (nenhum tem e-mail)

- **Card:** `{id, name, system: {slug, name}, role: "gm"|"player", coverUrl, gm: {userId, name, nick, avatarUrl}, players: [{userId, name, nick, avatarUrl}], nextSession}`. `role` é o de quem pediu; os jogadores vêm na ordem em que entraram. `nextSession`: `{id, title, start, end}` ou null.
- **Detalhe:** os campos do card, mais `description`, `bannerUrl`, `createdAt`, `stats: {sessionsPlayed, hoursPlayed, documents}`, `lastSession`, `journal`, `recentActivity`, `myLeaveRequest`, `tray` e `ruleOptions`.
- `journal`: o documento marcado como diário da campanha, `{id, title}`, ou null. É o link "Ler o diário da campanha". Veja [Documentos](#documentos).
- `stats.documents`: os documentos que quem pede vê. Mestre: todos os da campanha; jogador: os dele, os públicos dos outros e os privados compartilhados com ele.
- `myLeaveRequest`: o pedido de saída pendente de quem pediu, `{id, message, createdAt}`, ou null (sempre null para o mestre). Alimenta o "Pedido enviado" e o botão de cancelar do jogador. Veja [Saída de player](#saída-de-player).
- `tray`: `{mode, openBy: [{userId, name, nick, avatarUrl}], rollRequest}`, com o modo da bandeja, quem está com ela aberta agora e o pedido de teste aberto (ou null; a CD só para o mestre). Vem da porta `IBandejaDaCampanha`. Veja [Rolagens](#rolagens).
- `ruleOptions`: `{allowRolledAbilities, allowRolledHp, optionalRules, developmentPhase}`, as regras da mesa, para qualquer membro (o card da grade não leva). Tudo desligado (`false`, `false`, `[]`) é o padrão, inclusive nas campanhas que já existiam. Fica na coluna JSONB `rule_options` de `campaigns` (`NOT NULL`, com valor padrão na migration `AddOpcoesDeRegrasDaCampanha`).
- **Regras da mesa** (`PUT /campaigns/{id}/rule-options`): só o mestre (jogador 403; quem não participa, 404). Os dois booleanos são obrigatórios; `optionalRules` é obrigatória (pode ser `[]`), com até 20 textos não vazios de até 50 caracteres, sem repetir (400 com a chave do campo, ex.: `optionalRules[1]`). Nenhuma regra opcional é conhecida ainda, então os valores **não são conferidos contra uma lista**: só são gravados (com `trim`). Não mexe no `updated_at`, não gera o aviso nº 17 e não passa pelo `PUT /campaigns/{id}`, que continua sem esse campo. Se algo mudou, manda `RuleOptionsChanged` ao grupo da campanha.
- **Fase de desenvolvimento** (`PUT /campaigns/{id}/development-phase`, Call of Cthulhu): só o mestre. `open: true` grava a hora atual em `ruleOptions.developmentPhase` (abrir de novo começa outra fase); `false` volta a `null`. `open` é obrigatório (400). Preserva o resto das regras (o `PUT .../rule-options` também preserva a fase) e manda `RuleOptionsChanged`. Cada ficha guarda a fase que já fez; quem rola é a ficha, pelo front.
- **Padrão do Call of Cthulhu:** campanha nova de CoC nasce com `optionalRules: ["coc.spendLuck", "coc.recoverLuck"]`. As outras chaves do CoC (`coc.skillCap75`, `coc.mythosHardened`, `coc.luckConscious`, `coc.fightingBothHit`, `coc.chars.*`) só o front lê. A única que o servidor impõe é `coc.spendLuck`: sem ela, `POST .../luck` responde 409 `cannot_spend_luck`.
- **Fabula Ultima:** a chave `fu.rareItemsAtCreation` (Rare Items no assistente de criação) só o front lê; campanha nova de Fabula Ultima nasce sem regra opcional ligada.
- **O servidor não impõe as opções.** `POST /rolls` não sabe que uma rolagem livre é "de atributos" ou "de PV"; quem esconde o 4d6 na criação e o "Rolar" ao subir de nível é o front, a partir de `ruleOptions`. O que já foi rolado (fichas existentes, `hpByLevel`) não muda quando uma opção desliga.
- **Migration:** a `AddOpcoesDeRegrasDaCampanha` roda sozinha na subida da API em produção (`Database__MigrateOnStartup=true`); o valor padrão do JSONB deixa as campanhas existentes com tudo desligado, sem NULL.
- **Membro:** `{userId, name, nick, avatarUrl, role, joinedAt, character, attendance, lastRoll}`. O mestre vem primeiro, com `joinedAt` = criação da campanha e `attendance: null`; depois os jogadores, na ordem em que entraram (`joined_at`), com `attendance: {attended, total}`.
- **Foto por campanha:** o `avatarUrl` de uma pessoa em tudo que é da campanha (membros, chat, chamada, rolagens, sessões, mapa, documentos) é a foto que ela pôs ali (`campaign_avatars`) ou, sem ela, a do perfil. O upload é o `avatar` de sempre. Trocar ou tirar apaga a anterior do storage, e sair da campanha, também. Avisa com `MemberChanged` "updated", `ConversationChanged` e `CallChanged`. O perfil, a Taberna e as conversas privadas seguem com a do perfil.
- `lastRoll`: a última rolagem **pública** do membro na campanha, dentro dos 7 dias das rolagens, `{description, total, createdAt}`, ou null. As ocultas do mestre não contam. Sem descrição, `description` traz a fórmula como foi enviada. Vem da porta `IRolagensDaCampanha`, implementada pelo `RolagemRepository`. No `MemberChanged` vem sempre null (quem acabou de entrar ou de sair).
- `coverUrl`, `bannerUrl` e `avatarUrl` são as URLs públicas do storage, ou null.

**Campos das sessões** (calculados pela porta `ISessoesDaCampanha`, implementada pelo `SessaoRepository`). Sessão **jogada** = passada (`start + duracao <= agora`) e não cancelada.

| Campo                   | Valor                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nextSession` (card)    | a próxima sessão agendada que ainda não passou: `{id, title, start, end}`, ou null                                                                      |
| `nextSession` (detalhe) | `{id, title, start, end, durationMin, responseCounts: {going, maybe, notGoing, pending}, invitees: [{userId, name, nick, avatarUrl, status}]}`, ou null |
| `stats.sessionsPlayed`  | quantas sessões jogadas                                                                                                                                 |
| `stats.hoursPlayed`     | soma das durações das sessões jogadas, em horas, com 1 casa decimal                                                                                     |
| `lastSession`           | a última sessão jogada: `{sessionId, title, start, summary}` (`summary` pode ser null), ou null                                                         |
| `recentActivity`        | as 10 últimas atividades, da mais nova para a mais antiga (veja abaixo)                                                                                 |
| `attendance` (membro)   | `total` = sessões jogadas em que o jogador foi convidado; `attended` = dessas, as com resposta `going`                                                  |

Os campos de documentos (`stats.documents` e `journal`) vêm da porta `IDocumentosDaCampanha`, implementada pelo `DocumentoRepository`. Ainda com `TODO`: `character` do membro (`null`, `TODO(content-dnd)`).

**Atividade recente** (`campaign_activities`: `id`, `campaign_id` FK cascade, `user_id` (quem fez; anulável) FK set null, `tipo`, `dados` JSONB, `created_at`; índice `(campaign_id, created_at desc)`)

- Só ações públicas da mesa, gravadas na mesma transação da ação.
- Item: `{id, type, author: {userId, name, nick, avatarUrl}, data, createdAt}`. O nome e o nick do autor são os de quando aconteceu (snapshot em `data.author`, que não volta em `data`); o avatar é o de agora. O front monta a frase. Se o autor excluiu a conta, a atividade fica, com `userId` e `avatarUrl` null.

| Tipo                  | Quando                                     | `data`                                     |
| --------------------- | ------------------------------------------ | ------------------------------------------ |
| `session_scheduled`   | criação da sessão                          | `{sessionId, title, start}`                |
| `session_rescheduled` | mudou o início                             | `{sessionId, title, previousStart, start}` |
| `session_canceled`    | cancelamento                               | `{sessionId, title, start}`                |
| `document_published`  | o documento fica público pela primeira vez | `{documentId, title}`                      |

**Regras**

1. Quem cria é o mestre (`owner_id`). Os jogadores ficam em `campaign_members`; o mestre não entra lá. Não há limite de jogadores. Por enquanto ninguém entra como jogador pela API: quem cria a linha é o aceite do convite (parte 2).
2. Nome obrigatório, até 80 caracteres (sem os espaços das pontas); descrição opcional, até 2000.
3. `system` é o slug de um sistema **ativo** (`dnd2024`, `coc` e `fu`). Inativo ou inexistente dá 400. **O sistema não muda depois de criada:** o `PUT` nem tem o campo (se vier, é ignorado).
4. `game_systems` tem o seed na migration `AddCampanhas`: `dnd2024` (ativo), `ordem2`, `t20`, `coc` e `deadlands` (inativos). O `coc` foi ativado na migration `CallOfCthulhuETemaDoSistema`; o `fu` (Fabula Ultima, id 6) entrou ativo na migration `FabulaUltimaAtivo` (especificação em `docs/fabula-ultima/especificacao.md`).

**Acesso** (`AcessoACampanha`, reaproveitável pelos próximos módulos)

- `DeMembroAsync`: mestre ou jogador. Quem não participa recebe **404**, como se a campanha não existisse.
- `DeMestreAsync`: só o mestre. Jogador recebe **403** (`TipoErro.Proibido`); quem não participa, 404.
- Ler (detalhe e membros) é de membro; editar e excluir são de mestre.

**Grade** (`campaign_user_order`: `user_id`, `campaign_id`, `posicao`, PK composta, cascade nos dois)

1. Cada usuário (mestre ou jogador) tem a sua ordem; a de um não muda a de outro.
2. Campanha nova entra **no início** da grade de quem cria (e, na parte 2, de quem aceita o convite), e o resto desce uma posição. Por isso quem nunca reordenou vê a mais nova primeiro.
   - Na criação, a campanha e a posição na grade são gravadas **na mesma transação** (`ITransacao`, implementada por `TransacaoDoBanco`). Se a posição falhar, a campanha não é criada, nada sobra no banco e a resposta é 500 em ProblemDetails.
   - Como proteção, o `GET /api/campaigns` põe no início uma campanha que esteja sem posição.
3. `PUT /api/campaigns/order` recebe **exatamente** as campanhas do usuário: sem repetir, sem faltar e sem sobrar (campanha de outra pessoa ou inexistente conta como sobra); senão, 400. As posições são gravadas numa transação (`GradeDeCampanhas`).

**Imagens (capa e banner)**

1. Os paths vêm do [`POST /api/uploads/sign`](#uploads) com `type` `cover` ou `banner`.
2. No `POST` e no `PUT`, o path precisa estar na pasta de campanhas do próprio usuário (`campaigns/{userId}/...`, mesma regra do avatar: sem `..`, `.`, `\` ou segmentos vazios); senão, 400. `null` deixa a campanha sem a imagem (no `PUT`, remove).
3. **Trocar ou remover a capa ou o banner apaga a imagem antiga do bucket**, depois de salvar. Se a exclusão falhar, a falha vai para o log (`Warning`, com o path) e a requisição segue.

**Editar**

- Só o mestre. Responde o detalhe atualizado.
- Se algo mudou, os jogadores recebem o aviso nº 17 `campaign_updated` (só sininho), com `{campaignId, campaignName}`. O mestre não recebe. Um `PUT` sem mudança nenhuma não avisa ninguém.

**Excluir**

1. Só o mestre, com `confirmName` igual ao nome da campanha e `confirmPhrase` igual a `desejo excluir a campanha`. As duas são **exatas, ignorando só os espaços nas pontas**: maiúsculas e acentos contam (`ConfirmacaoDeExclusao`). Se não bater, 400 e nada é apagado.
2. Apaga a campanha e tudo dela: os jogadores (`campaign_members`) e as posições nas grades (`campaign_user_order`), pelo cascade do banco. Os documentos e as pastas vão junto, também pelo cascade. Capa e banner são apagados do bucket, e as imagens dos documentos da campanha também, menos as que algum documento de outra campanha ainda usa (falha vai para o log e a requisição segue com 204).
3. Os jogadores (lidos **antes** de apagar) recebem o aviso nº 18 `campaign_deleted` no sininho e por e-mail, com `{campaignName, gmName}`.

**Convites**

| Endpoint                                  | Entrada                                 | Saída                                                                                    |
| ----------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `POST /api/campaigns`                     | `invitees?: [userId]` junto com o resto | 201 detalhe · 400 (nada é criado)                                                        |
| `POST /api/campaigns/{id}/invites`        | `{userIds[]}`                           | 201 `[{id, invitee, createdAt}]` · 400 · 403 · 404 · 409                                 |
| `GET /api/campaigns/{id}/invites`         | —                                       | 200 `[{id, invitee: {userId, name, nick, avatarUrl}, createdAt}]` · 403 · 404            |
| `GET /api/campaign-invites`               | —                                       | 200 `[{id, campaign: {id, name, system: {slug, name}, coverUrl}, gm: {...}, createdAt}]` |
| `GET /api/campaign-invites/{id}`          | —                                       | 200 card · 404                                                                           |
| `POST /api/campaign-invites/{id}/accept`  | —                                       | 204 · 404 · 409                                                                          |
| `POST /api/campaign-invites/{id}/decline` | —                                       | 204 · 404 · 409                                                                          |
| `DELETE /api/campaign-invites/{id}`       | —                                       | 204 · 403 · 404 · 409                                                                    |

1. **Quem pode ser convidado:** só amigos do mestre (amizade aceita na Taberna). Cada usuário da lista é conferido e recebe um motivo:
   - `not_friend` e `gm` (o próprio mestre) dão **400**;
   - `already_player` e `already_invited` (já tem pendente) dão **409**;
   - com motivos dos dois grupos juntos, **400 vence**.
   - O ProblemDetails traz todos os recusados na extensão `invitees: [{userId, reason}]`.
2. **Tudo ou nada:** com qualquer recusado, ninguém é convidado. Na criação, nem a campanha é criada. Lista vazia (no `/invites`) ou com usuário repetido dá 400 pela validação.
3. **Na criação**, campanha, posição na grade e convites são gravados na mesma transação (`ITransacao`), e os avisos nº 9 só saem depois.
4. **Um pendente por (campanha, usuário):** índice único parcial `ix_campaign_invites_pendente` (`status = 'pending'`). Recusado ou cancelado vira histórico, e o mestre pode convidar de novo na hora (um convite novo).
5. **Listas:** só pendentes, os mais novos primeiro. A da campanha é só do mestre (jogador 403, quem não participa 404); ela alimenta o "Convite enviado" do modal, e o "Já na mesa" vem de `/members`.
6. **Card** (`GET /api/campaign-invites/{id}`, exige login; sem token dá 401 e o front mostra "Entre para responder"):
   - **Convidado e mestre:** `{id, status, canRespond, campaign: {id, name, description, system, coverUrl, bannerUrl}, gm: {userId, name, nick, avatarUrl}, members: [gm + players], invitedBy: {name, nick}, to: {nick}, createdAt}`.
   - **Qualquer outro usuário logado** (inclusive um jogador da campanha): só `{id, canRespond: false, invitee: {nick}}`, sem nenhum dado da campanha ("Este convite é para outra pessoa").
   - `canRespond` é true só para o convidado com o convite pendente. `status`: `pending`, `accepted`, `declined` ou `canceled`. Id inexistente dá 404.
7. **Aceitar e recusar:** só o convidado (para qualquer outro, o convite "não existe": 404) e só pendente (409).
   - Aceitar põe o usuário em `campaign_members`, com a campanha **no início** da grade dele, tudo numa transação. O mestre recebe o nº 10, e os **outros** jogadores, o nº 13 (nem quem entrou, nem o mestre).
   - Recusar só muda o status; o mestre recebe o nº 11.
8. **Cancelar:** só o mestre. O convidado e os jogadores recebem 403; quem não participa, 404; não pendente, 409. O convidado recebe o nº 12.
9. **Amizade desfeita** (`DELETE /api/friends/{userId}`, de qualquer lado): os convites pendentes entre os dois (campanhas em que um é mestre e o outro é o convidado, nos dois sentidos) são cancelados na mesma transação da remoção, e cada convidado recebe o nº 12. Convites aceitos não mudam. A Taberna chama Campanhas pela porta `IConvitesEntreAmigos`.
10. **Campanha excluída:** quem tinha convite pendente recebe o nº 12 (lido antes de apagar; os convites vão junto pelo cascade). Os jogadores continuam recebendo o nº 18.

11. **Corridas** (no padrão da Taberna, pelo 23505 do Postgres):
    - Dois convites simultâneos para a mesma pessoa batem no índice `ix_campaign_invites_pendente` e dão **409** com `ja_convidado` na extensão `convidados`. Vem só quem colidiu; se o banco não mostrar ninguém, vem a lista toda.
    - Dois aceites simultâneos do mesmo convite batem na PK `pk_campaign_members` e dão **409** "não está mais pendente". A transação desfaz o status, o jogador e a grade, e nenhum aviso sai.

Modelo: `campaign_invites` (`id`, `campaign_id` com cascade, `invited_by`, `user_id`, `status`, `created_at`, `responded_at`), migration `AddConvitesDeCampanha`. Regras no `ConviteService`, com o `AcessoACampanha` para mestre e membro; o card é montado por `CardDoConvite`.

Nos testes, `ConvitesDeTeste` cria um mestre com amigos (`CriarMestreComAmigosAsync`), grava convites direto no banco com status e data controláveis (`ConvidarNoBancoAsync`) e chama os endpoints (`ConvidarAsync`, `AceitarAsync`, `RecusarAsync`, `CancelarAsync`).

Nos testes, `CampanhasDeTeste` cria campanhas pela API (`CriarCampanhaAsync`, `CriarUsuarioComCampanhasAsync`), põe um jogador direto no banco com a campanha no início da grade dele (`AdicionarJogadorAsync`, como o aceite do convite vai fazer) e lê a grade e as linhas da campanha no banco (`OrdemNoBancoAsync`, `LinhasDaCampanhaAsync`).

## Links de convite

Link para mandar em qualquer lugar (`{site}/convite/{code}`), no estilo do Discord. Tudo exige login, menos a prévia: quem não tem conta cria uma e volta para o convite.

| Endpoint                                 | Entrada | Saída                                                                                                                                                        |
| ---------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/friends/invite-link`           | —       | 200 `{link: {code, createdAt, expiresAt} \| null}`: o link de amizade do próprio usuário                                                                     |
| `POST /api/friends/invite-link`          | —       | 201 `{code, createdAt, expiresAt}`                                                                                                                           |
| `DELETE /api/friends/invite-link`        | —       | 204, também sem link                                                                                                                                         |
| `/api/campaigns/{id}/invite-link`        | —       | os mesmos três, para a campanha. Só o mestre: jogador 403, quem não participa 404                                                                            |
| `GET /api/invite-links/{code}`           | —       | 200 `{type: friend \| campaign, status: open \| own \| already_in, person, campaign, playerCount, expiresAt}` · 404                                          |
| `GET /api/invite-links/{code}/preview`   | —       | **sem login** · 200 `{type, name, campaignName, imageUrl}` · 404                                                                                             |
| `POST /api/invite-links/{code}/accept`   | —       | 204 · 404 · 409 (link próprio, já amigo ou já na campanha)                                                                                                   |

1. **Entra direto:** quem confirma vira amigo ou jogador na hora, sem aprovação. Na campanha, não precisa ser amigo do mestre.
2. **Validade fixa de 7 dias**, sem limite de usos. Há no máximo um link por pessoa e um por campanha: gerar outro troca o código, e o antigo para de funcionar.
3. Código inexistente, trocado, desativado ou vencido dá o **mesmo 404**. O código tem 12 caracteres sorteados pelo `RandomNumberGenerator`.
4. Antes de entrar, a pessoa vê a campanha, o mestre e **quantos** jogadores há (`playerCount`), nunca quem são.
5. **Amizade:** um pedido entre os dois, pendente ou recusado, vira amizade. O dono do link recebe o aviso nº 6 com `viaLink: true`.
6. **Campanha:** um convite pendente da pessoa conta como aceito. O mestre e os outros jogadores recebem o aviso nº 13.
7. Remover um jogador ou um amigo não mexe no link: com o link ativo, a pessoa pode voltar por ele.
8. **Prévia** (WhatsApp, Discord etc.): o `preview` é público e só diz quem convida, o nome da campanha e a imagem (banner ou capa; na amizade, o avatar). Quem monta as tags é a Pages Function `web/functions/convite/[codigo].js`.
9. Tabela `invite_links` (migration `LinksDeConvite`), apagada junto com a conta ou a campanha.

## Fichas

Fichas de personagem de uma campanha. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                                                         | Entrada                                                                                                         | Saída                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/campaigns/{id}/characters`                             | —                                                                                                               | 200 `[item]` (mestre: todas; jogador: só as dele) · 404                                                                                                                                                                                                                                          |
| `POST /api/campaigns/{id}/characters`                            | `{name, portraitPath?, data?, notes?}`                                                                          | 201 ficha · 400 · 404                                                                                                                                                                                                                                                                            |
| `GET /api/characters/{id}`                                       | —                                                                                                               | 200 ficha · 404                                                                                                                                                                                                                                                                                  |
| `PATCH /api/characters/{id}`                                     | JSON Merge Patch (`application/merge-patch+json`)                                                               | 200 ficha · 400 · 403 · 404 · 415                                                                                                                                                                                                                                                                |
| `DELETE /api/characters/{id}`                                    | `{confirmName, confirmPhrase}`                                                                                  | 204 · 400 · 403 · 404                                                                                                                                                                                                                                                                            |
| `GET /api/campaigns/{id}/ready-characters` | — | 200 `[personagem pronto]` (mestre: todos; jogador: os disponíveis para ele, os já escolhidos e o dele) · 404 |
| `PUT /api/campaigns/{id}/ready-characters` | `{characters: [id], available}` | 204: só o mestre; liga ou desliga vários de uma vez, sem mudar quem vê (os que estão com um jogador ficam de fora) · 400 · 403 · 404 |
| `PUT /api/characters/{id}/ready` | `{isReady, available, viewerIds}` | 204: só o mestre, com a ficha na mão dele · 400 · 403 · 404 · 409 um jogador está com ela |
| `POST /api/characters/{id}/take` | — | 204: a ficha passa a ser do jogador · 404 · 409 já escolhida, ou ele já tem uma |
| `POST /api/characters/{id}/return` | — | 204: volta para o mestre (o jogador devolve ou o mestre pega de volta) · 404 · 409 já está com o mestre |
| `GET /api/characters/{id}/layout`                                | —                                                                                                               | 200 `{layout}` (`null` se nunca salvou) · 404                                                                                                                                                                                                                                                    |
| `PUT /api/characters/{id}/layout`                                | `{layout}`                                                                                                      | 204 · 400 · 404                                                                                                                                                                                                                                                                                  |
| `GET /api/campaigns/{id}/camp-allies`                            | —                                                                                                               | 200 `[{fichaId, nome, donoNome}]`: fichas de jogadores de outras pessoas, só ids e nomes (Fabula Ultima, Atividades de Acampamento) · 404                                                                                                                                                        |
| `POST /api/characters/{id}/camp-benefits`                        | `{activity, from, note?}`                                                                                       | 204: grava o benefício em `data.camp.active` da ficha do aliado (só membro da mesma campanha, ficha de jogador de Fabula Ultima, atividade da lista da API, até 40 benefícios) · 400 · 404                                                                                                       |
| `GET /api/campaigns/{id}/zero-partners`                          | —                                                                                                               | 200 `[{fichaId, nome, donoNome, relogio}]`: fichas de jogador de Fabula Ultima de outras pessoas e o Relógio Zero de cada uma (Poderes Zero Combinados, Atlas High Fantasy p. 131) · 404                                                                                                         |
| `POST /api/characters/{id}/zero-combined`                        | `{partnerId}`                                                                                                   | 204: efeito zero de dupla; só o dono da ficha, com os dois Relógios Zero em 4 ou mais, zera `data.zeroPower.clock` nas duas fichas · 400 · 403 · 404 · 409                                                                                                                                       |
| `POST /api/characters/{id}/delicacies`                           | `{from, level, overMax, effects: [{effect, option?}]}`                                                         | 204: grava a iguaria do Gourmet em `data.recipes.received` da ficha do aliado (só membro da mesma campanha, ficha de jogador de Fabula Ultima, 1 a 6 efeitos de 1 a 12, até 10 iguarias) · 400 · 404 |
| `GET /api/campaigns/{id}/materials`                              | —                                                                                                               | 200 `[{id, name, unitValue, quantity, note, updatedAt}]`: o estoque de materiais da campanha (qualquer membro; Fabula Ultima, senão 409 `materials_only_fu`) · 404                                                                                                                               |
| `POST /api/campaigns/{id}/materials`                             | `{name, unitValue, quantity, note}`                                                                             | 201 (só o mestre) · 400 · 403 · 404 · 409                                                                                                                                                                                                                                                        |
| `PUT /api/campaigns/{id}/materials/{materialId}`                 | `{name, unitValue, quantity, note}`                                                                             | 200 (só o mestre) · 400 · 403 · 404 · 409                                                                                                                                                                                                                                                        |
| `DELETE /api/campaigns/{id}/materials/{materialId}`              | —                                                                                                               | 204 (só o mestre) · 403 · 404 · 409                                                                                                                                                                                                                                                              |
| `POST /api/campaigns/{id}/materials/{materialId}/give`           | `{characterId, quantity}`                                                                                       | 204: o mestre passa unidades do estoque para a ficha de um jogador (soma ao material de mesmo nome e valor em `data.materials`; CharacterUpdated) · 400 · 403 · 404 · 409 (estoque insuficiente)                                                                                                 |
| `POST /api/campaigns/{id}/materials/take`                        | `{characterId, materialId, quantity}`                                                                           | 204: o mestre recolhe unidades de um material da ficha (`materialId` = id na ficha) para o estoque · 400 · 403 · 404 · 409                                                                                                                                                                       |
| `GET /api/campaigns/{id}/crafting-requests`                      | —                                                                                                               | 200 `[{id, characterId, characterName, ownerName, itemName, cost, crafterKind, crafterNote, fee, materials[], items[], note, status, decisionNote, createdAt, decidedAt}]`: o mestre vê todos (100 mais novos); o jogador, os dele (50) · 404 · 409                                              |
| `POST /api/characters/{id}/crafting-requests`                    | `{crafterKind: npc\|artifact\|pc, crafterNote, materials: [{id, quantity}], items: [item do inventário], note}` | 201 (só o dono da ficha de jogador; não mexe na ficha). Confere: materiais na ficha com a quantidade, valor dos materiais ≥ custo do primeiro item, zenit ≥ taxa (10% do custo para `npc`), até 10 pedidos pendentes · 400 · 403 · 404 · 409                                                     |
| `GET /api/campaigns/{id}/technospheres`                          | —                                                                                                               | 200 `[{id, kind, name, data, updatedAt}]`: o baú (qualquer membro; Fabula Ultima, senão 409) · 404                                                                                                                                                                                               |
| `POST /api/campaigns/{id}/technospheres`                         | `{kind, name, data}`                                                                                            | 201 (só o mestre; mnemosfera: `data = {classCatalog, skills[], heroic, notes}`; hoplosfera: `{catalog, notes}`) · 400 · 403 · 404 · 409                                                                                                                                                          |
| `PUT /api/campaigns/{id}/technospheres/{sphereId}`               | `{kind, name, data}`                                                                                            | 200 (só o mestre; o `kind` não muda) · 400 · 403 · 404 · 409                                                                                                                                                                                                                                     |
| `DELETE /api/campaigns/{id}/technospheres/{sphereId}`            | —                                                                                                               | 204 (só o mestre) · 403 · 404 · 409                                                                                                                                                                                                                                                              |
| `POST /api/campaigns/{id}/technospheres/{sphereId}/take`         | `{characterId}`                                                                                                 | 204: do baú para `data.technospheres` da ficha, com id novo (mestre: qualquer ficha de jogador; jogador: só a própria; CharacterUpdated) · 400 · 403 · 404 · 409 (ficha cheia)                                                                                                                   |
| `POST /api/campaigns/{id}/technospheres/store`                   | `{characterId, sphereId}`                                                                                       | 204: da ficha para o baú (tira também dos encaixes e das integradas; mesmo critério de quem pode) · 400 · 403 · 404 · 409 (baú cheio)                                                                                                                                                            |
| `GET /api/campaigns/{id}/vehicles`                               | —                                                                                                               |
| `POST /api/campaigns/{id}/vehicles`                              | `{name, data}`                                                                                                  |
| `PUT /api/campaigns/{id}/vehicles/{vehicleId}`                   | `{name, data}`                                                                                                  |
| `POST /api/campaigns/{id}/vehicles/{vehicleId}/dock`             | — (mestre)                                                                                                      |
| `DELETE /api/campaigns/{id}/vehicles/{vehicleId}`                | — (mestre)                                                                                                      |
| `PUT /api/campaigns/{id}/vehicles/{vehicleId}/battle/mode`       | `{active}` (mestre)                                                                                             |
| `PUT /api/campaigns/{id}/vehicles/{vehicleId}/battle/crew`       | `{characterId, role: crew\|solo\|null}`                                                                         |
| `PUT /api/campaigns/{id}/vehicles/{vehicleId}/battle/state`      | `{state: {hp?, mp?, statuses?, surrendered?}}`                                                                  |
| `POST /api/campaigns/{id}/crafting-requests/{requestId}/approve` | —                                                                                                               | 204 (só o mestre): confere tudo de novo, tira os materiais usados (por inteiro) e a taxa de `data.inventory.zenit`, põe o item em `data.inventory.items` com a nota "Fabricado com ..." (CharacterUpdated) · 403 · 404 · 409 (pedido já decidido, ou a ficha não tem mais o material ou o zenit) |
| `POST /api/campaigns/{id}/crafting-requests/{requestId}/reject`  | `{note?}`                                                                                                       | 204 (só o mestre) · 403 · 404 · 409                                                                                                                                                                                                                                                              |
| `DELETE /api/campaigns/{id}/crafting-requests/{requestId}`       | —                                                                                                               | 204: o dono cancela o pedido pendente (vira `rejected` com a nota "Cancelado pelo jogador.") · 404 · 409                                                                                                                                                                                         |
| `DELETE /api/characters/{id}/layout`                             | —                                                                                                               | 204 (mesmo sem layout salvo) · 404                                                                                                                                                                                                                                                               |

**Formatos** (nenhum tem e-mail)

- **Item da lista:** `{id, name, portraitUrl, owner: {userId, name, nick}, isNpc, isReady, updatedAt}`, os atualizados mais recentemente primeiro.
- **Ficha:** `{id, campaignId, name, portraitUrl, owner: {userId, name, nick, avatarUrl}, isNpc, isReady, canEdit, data, notes, createdAt, updatedAt}`. `canEdit` é true só para o dono.

**Modelo:** tabela `characters` (`id`, `campaign_id`, `owner_id`, `nome`, `retrato_path`, `dados` JSONB, `anotacoes` JSONB, `created_at`, `updated_at`), migration `AddFichas`. A FK para `campaigns` é cascade: excluir a campanha leva as fichas. A FK para `users` (`owner_id`) é **restrict**: a ficha só troca de dono ou some por decisão do mestre na [saída de player](#saída-de-player), nunca em cascata.

**Acesso**

1. Qualquer membro (mestre ou jogador) cria fichas, sem limite por usuário; quem cria é o dono.
2. **NPC** é a ficha cujo dono é o mestre da campanha. Não há coluna: a resposta traz `isNpc`.
3. O **dono** vê, edita e exclui. O **mestre só vê** as fichas dos jogadores: `PATCH` ou `DELETE` nelas dá 403. Exceções, só com o corpo exato: `{"data": {"statuses": {<status>: true|false}}}` (ele liga e desliga os status do Fabula Ultima) e, numa ficha de Fabula Ultima (`data.system` = `fu`), `{"data": {"inventory": {"items": [...]}}}` (ele dá Rare Items ao jogador, passo 7); com qualquer outra chave junto, 403. Nas fichas dele (NPCs), o mestre é o dono.
4. Outro jogador, ou quem não é da campanha, recebe 404: a ficha "não existe" (fora os personagens prontos disponíveis para ele, abaixo). A lista de uma campanha da qual o usuário não participa também dá 404.

**Regras**

1. Nome obrigatório, até 80 caracteres (sem os espaços das pontas).
2. **`data` e `notes` são JSON livre:** a API não valida a estrutura (ela vem com o módulo Conteúdo D&D), só que os dois são objetos JSON. Ausentes no `POST`, viram `{}`.
3. **Limite de 512 KB** para `data` + `notes` somados, medido em bytes UTF-8 do JSON compacto (sem escapar acentos); acima disso, 400. No `PATCH`, o limite vale para o resultado depois do merge.

**Merge patch (`PATCH`)**

1. Só `application/merge-patch+json` ([RFC 7396](https://www.rfc-editor.org/rfc/rfc7396)). Outro `Content-Type` dá 415.
2. O corpo é um objeto com qualquer subconjunto de `{name, portraitPath, data, notes}`. Outro campo, ou um corpo que não é objeto, dá 400.
3. `name` precisa ser texto não vazio (null dá 400). `portraitPath` null remove o retrato.
4. Em `data` e `notes`, o merge é recursivo: objeto faz merge, `null` apaga a chave, qualquer outro valor substitui. `null` no campo inteiro deixa `{}`. Um valor que não é objeto nem null dá 400.
5. Sem controle de versão: vale a última alteração de cada campo. O merge roda com a linha travada (`SELECT ... FOR UPDATE`), então dois `PATCH` ao mesmo tempo em chaves diferentes de `data` não se perdem.
6. O `updated_at` anda a cada `PATCH` com sucesso.

**Personagem pronto** (`isReady`; migration `PersonagensProntos`, colunas `pronta`, `disponivel` e `visivel_para`)

1. O mestre cria com `isReady: true` no `POST` (de um jogador, 403) ou converte um NPC pelo `PUT .../ready`. Nasce indisponível. `viewerIds` nulo é a mesa toda.
2. Item de `ready-characters`: `{id, name, portraitUrl, summary, available, viewerIds, takenBy: {userId, name, nick, avatarUrl} | null, updatedAt}`. `summary` é a parte do `data` que a linha de resumo do front lê; `viewerIds` só vai para o mestre.
3. O jogador para quem ele está disponível lê a ficha inteira (`GET`, `canEdit` false) antes de escolher. As rolagens dela continuam só para o dono e o mestre.
4. **Sem cópia:** `take` troca o `owner_id`, na hora. Cada jogador fica com um personagem pronto por campanha (as fichas que ele criou não contam). As travas são a linha do jogador em `campaign_members` e depois a da ficha.
5. **Com o jogador**, a ficha é dele: ele edita tudo, e para o mestre vale o mesmo que na ficha de qualquer jogador.
6. `return` devolve a ficha como está e indisponível. O jogador não exclui um personagem pronto (403). Ao excluir a conta, os personagens prontos dele voltam para o mestre.
7. Cada mudança manda `ReadyCharactersChanged`.

**Exclusão:** só o dono, com `confirmName` igual ao nome da ficha e `confirmPhrase` igual a `desejo excluir a ficha`. Os dois são exatos (maiúsculas e acentos contam) e só os espaços das pontas são ignorados, a mesma regra da exclusão de campanha. Confirmação errada dá 400. O retrato é apagado do bucket.

**Retrato**

1. Sobe pelo [`POST /api/uploads/sign`](#uploads) com `type: "portrait"`, com os mesmos `contentType` e o mesmo limite dos outros tipos. Path: `characters/{userId}/{guid}.{ext}`.
2. `portraitPath` só vale dentro da pasta do próprio usuário (a mesma regra do avatar); senão, 400.
3. Trocar ou remover o retrato (no `PATCH`) e excluir a ficha apagam o arquivo antigo do bucket, depois de salvar. Se a exclusão falhar, a falha vai para o log (`Warning`, com o path) e a requisição segue.
4. A URL pública pode continuar respondendo por um tempo depois da exclusão, por causa do cache da CDN do Supabase. Sem cache (outra query string), ela já responde 400.

**Layout ("Organizar ficha")**

1. Tabela `character_layouts` (`user_id`, `character_id`, `layout` JSONB, `updated_at`), PK (`user_id`, `character_id`), cascade nas duas FKs. Migration `AddLayoutDaFicha`.
2. O layout é JSON livre (o front define), mas precisa ser um objeto de até **64 KB**; senão, 400.
3. Quem pode ver a ficha (dono ou mestre) tem o **seu próprio** layout dela. O de um usuário nunca aparece para outro. Para quem não vê a ficha, 404.
4. `PUT` cria ou troca (upsert, vale o último). `DELETE` é o "Restaurar layout padrão": depois dele o `GET` devolve `{layout: null}`, e não dá erro se não havia layout.

**Tempo real:** `CharacterUpdated` (depois de um `PATCH` com sucesso) e `CharacterDeleted` (depois da exclusão), no `CampaignHub`, só para o dono e o mestre. Veja [CampaignHub](#campaignhub).

**Campos de outros módulos:** o `character` do `GET /campaigns/{id}/members` continua `null`, com `TODO(content-dnd)`: classe, nível e PV dependem da estrutura de `data`.

**Ficha v2 (Conteúdo D&D, prompt 4):** o `data` do D&D 2024 passou para a versão 2 (estrutura no [`web/README.md`](../web/README.md#estrutura-do-data-dd-2024)). Não há migração: as fichas v1 eram de teste e são apagadas. A API continua sem validar o `data`.

> **Limpeza das fichas v1 em produção: rodar UMA vez, no deploy da ficha v2. É irreversível:** apaga todas as fichas, de todas as campanhas, e os layouts delas. As rolagens ficam no histórico, sem a ficha (o nome do personagem continua na rolagem). Faça um backup antes.
>
> ```sql
> BEGIN;
> DELETE FROM character_layouts;                                           -- FK cascade, apagado explicitamente
> UPDATE dice_rolls SET character_id = NULL WHERE character_id IS NOT NULL; -- FK set null, explicitado
> DELETE FROM characters;
> COMMIT;
> ```
>
> Os retratos das fichas ficam no bucket (pasta `characters` de cada usuário); o SQL não os apaga.

## Sessões

Sessões de jogo da campanha e a agenda. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                                                | Entrada                                                                   | Saída                                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `POST /api/campaigns/{id}/sessions`                     | `{title, description?, summary?, start, durationMin, invitees: [userId]}` | 201 sessão · 400 · 403 · 404                                          |
| `GET /api/campaigns/{id}/sessions?upcoming=true\|false` | —                                                                         | 200 `[sessão]` · 404                                                  |
| `GET /api/sessions?from=&to=`                           | —                                                                         | 200 `[sessão]` (agenda) · 400                                         |
| `GET /api/sessions/{id}`                                | —                                                                         | 200 sessão (inclusive cancelada) · 404                                |
| `PUT /api/sessions/{id}`                                | `{title, description?, summary?, start, durationMin}`                     | 200 sessão · 400 · 403 · 404 · 409 cancelada                          |
| `PUT /api/sessions/{id}/invitees`                       | `{userIds[]}` (a nova lista completa; pode ser vazia)                     | 200 sessão · 400 · 403 · 404 · 409 cancelada ou corrida               |
| `POST /api/sessions/{id}/cancel`                        | —                                                                         | 204 · 403 · 404 · 409 já cancelada                                    |
| `PATCH /api/sessions/{id}/invite`                       | `{status: "going"\|"not_going"\|"maybe", reason?}`                        | 200 sessão · 400 · 403 não convidado · 404 · 409 cancelada ou passada |

**Formato da sessão** (o mesmo no detalhe e nas listas, calculado para quem pede; nenhum leva e-mail):

```
{ id, campaign: {id, name}, title, description, summary, start, end, durationMin, status, isPast,
  gm: {userId, name, nick, avatarUrl}, isGm,
  myResponse: {status, reason} | null,
  canRespond,
  conflictsWith: [{id, title, campaignName, start, end}],
  invitees: [{userId, name, nick, avatarUrl, status, reason, respondedAt}],
  responseCounts: {going, maybe, notGoing, pending} }
```

- `description` é o "recado do mestre" e `summary`, o "Onde paramos". `status`: `scheduled` ou `canceled`. `isPast`: `start + durationMin <= agora`.
- `myResponse` é null para quem não é convidado (o mestre nunca é). `canRespond`: convidado, sessão agendada e que não passou.
- Os convidados vêm por nome.

**Modelo** (migrations `AddSessoes` e `AddLembretesEAtividades`)

- `game_sessions`: `id`, `campaign_id` (FK cascade), `titulo` (até 120), `descricao` (até 2000), `resumo` (até 4000), `inicio` (timestamptz, UTC), `duracao_min` (30 a 720), `status` (`scheduled`/`canceled`), `created_at`, `updated_at`. Índice `(campaign_id, inicio)`.
- `session_invites`: `session_id` (FK cascade), `user_id` (FK **restrict**), `status` (`pending`/`going`/`not_going`/`maybe`), `motivo` (até 200), `invited_at`, `responded_at`. PK `(session_id, user_id)`, índice em `user_id`.
- `session_reminders`: `id`, `session_id` (FK cascade), `tipo` (`24h`/`1h`), `job_id`, `enviar_em`, `enviado_em`. Índice único parcial `ix_session_reminders_pendente` em `(session_id, tipo)` **só para os não enviados** (`enviado_em IS NULL`): o enviado fica como histórico, e remarcar depois de um envio agenda outro.
- O mestre não é convidado: ele é o dono da campanha (`campaigns.owner_id`).

**Regras**

1. Só o mestre cria, edita, cancela e muda os convidados. Jogador: 403. Quem não é da campanha: 404.
2. Só jogadores da campanha podem ser convidados. Os recusados vêm num 400 com a extensão `invitees: [{userId, reason}]` (o formato dos convites de campanha), com motivo `not_player` ou `gm`. A lista pode ser vazia; usuário repetido dá 400 pela validação.
3. `start` é ISO 8601 **com fuso** (`Z` ou `±hh:mm`), senão 400 em `start`. É gravado em UTC, cortado em microssegundos.
4. **Passada:** o mestre ainda edita e cancela; o convidado não responde mais (409).
5. **Cancelada:** some das listas (agenda e campanha) e continua no banco. O `GET /sessions/{id}` ainda a devolve, com `status: "canceled"`, para o link do aviso abrir. Editar, cancelar, mudar convidados ou responder nela dá 409.
6. **Visibilidade:** todo membro vê as sessões da campanha (lista e detalhe). A agenda mostra só as sessões em que o usuário é mestre ou convidado (qualquer resposta).
7. **Resposta:** só o convidado (mestre ou jogador não convidado: 403). Motivo opcional; vazio vira null. Dá para trocar quantas vezes quiser enquanto a sessão não passou. Mudar data, hora ou duração **não** zera as respostas.
8. **Convidados (`PUT /invitees`):** a lista é a nova lista completa. Quem entrou ganha um convite `pending`; o convite de quem saiu é apagado, e a sessão some da agenda dele (ele ainda a vê na campanha).
9. **Corridas:** o mesmo convidado entrando duas vezes ao mesmo tempo bate na PK `pk_session_invites` (23505), e um convite alterado ou removido por outra requisição no meio do caminho dá `DbUpdateConcurrencyException`. Os dois viram **409** ("A sessão mudou").
10. **Saída de player:** o jogador removido sai dos convites das sessões agendadas que ainda não passaram, na transação da remoção (`SessaoService.TirarDasFuturasAsync`), sem o aviso nº 22. Os convites das sessões passadas e das canceladas ficam, para o histórico e a presença. Veja [Saída de player](#saída-de-player).

**Listas**

- `GET /campaigns/{id}/sessions?upcoming=true` (padrão): agendadas que ainda não passaram, da mais próxima para a mais distante. `upcoming=false`: as que já passaram, da mais recente para a mais antiga. Sem paginação.
- `GET /sessions?from=&to=`: `from` e `to` obrigatórios, ISO 8601 com fuso, `to` depois de `from` e no máximo **62 dias** de intervalo (400 com as chaves `from`/`to`). Traz as sessões não canceladas que se sobrepõem a `[from, to)`, por início.

**Conflito de horário** (`conflictsWith`, calculado para quem pede)

- Só para quem participa da sessão (mestre ou convidado). Vazio na sessão cancelada e se o próprio usuário respondeu `not_going` nela.
- Conta as outras sessões agendadas em que o usuário é mestre ou convidado com resposta diferente de `not_going` e que se sobrepõem a `[start, start + duracao)`. Encostar (uma termina às 20h e a outra começa às 20h) não é conflito.
- Nas listas, os conflitos de todas as sessões saem de uma consulta só.

**Avisos** (pelo `INotificador`; veja [Notificações](#notificações)). Nenhum aviso sai para sessão passada, menos o nº 21.

| Nº      | Quando                                                                                                                                                                      | Para quem                                             |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 19      | criação e entrada no `PUT /invitees`                                                                                                                                        | quem foi convidado                                    |
| 20      | mudou o título, o início ou a duração (mudar só o recado ou o resumo não avisa)                                                                                             | os convidados                                         |
| 21      | cancelamento                                                                                                                                                                | os convidados                                         |
| 22      | saída no `PUT /invitees`                                                                                                                                                    | quem saiu                                             |
| 23      | resposta que mudou o status ou o motivo                                                                                                                                     | o mestre                                              |
| 24 e 25 | lembretes de 24h e 1h antes                                                                                                                                                 | os convidados com `going` ou `maybe` na hora do envio |
| 26      | a sessão passou a conflitar com outra do usuário: convidado na criação ou no `PUT /invitees`; mestre e convidados quando muda o início ou a duração (só os conflitos novos) | o próprio usuário, um aviso por sessão em conflito    |

Os e-mails da agenda escrevem a data no fuso de `Agenda:FusoHorario`, no formato "domingo, 29/11 às 20h (3 h)", e levam o link `{Front:BaseUrl}/agenda?sessao={id}`.

**Lembretes (24h e 1h antes)**

1. Ao criar a sessão e ao mudar o início ou a duração, os lembretes não enviados saem (linhas e jobs) e são agendados de novo, com `enviar_em` = início − 24h e início − 1h. Horário que já passou não é agendado: sessão marcada com menos de 24h só tem o de 1h, e sessão passada não tem nenhum.
2. Ao cancelar, os não enviados saem (linhas e jobs).
3. As linhas mudam **na transação da ação**; os jobs antigos são desagendados depois de confirmar (melhor esforço: um job que sobrar não acha a linha e não envia).
4. O job (`LembreteDeSessaoJob`) confere tudo de novo antes de enviar: a linha existe e `enviado_em` é null, a sessão existe, está agendada, **ainda não começou**, e o `enviar_em` da linha bate com o início atual. Depois marca o envio com `UPDATE ... WHERE enviado_em IS NULL` e só avisa se marcou. Rodar de novo, ou um job de horário antigo, não envia nada.
5. Destinatários: os convidados com `going` ou `maybe` na hora do envio (não o mestre). Tipos `session_reminder_24h` e `session_reminder_1h`, só e-mail, pela fila.
6. Porta `IAgendadorDeLembretes`, implementada por `HangfireAgendadorDeLembretes` (`Schedule` e `Delete` do Hangfire). Sem Hangfire (ambiente Testing), a `RPGuildApiFactory` usa o `FakeAgendadorDeLembretes`, como já faz com a fila de e-mail.

**Atividade recente:** criar, remarcar (mudou o início) e cancelar registram `session_scheduled`, `session_rescheduled` e `session_canceled` em `campaign_activities`, na mesma transação. Veja [Campanhas](#campanhas).

**Tempo real:** `SessionChanged` no grupo da campanha, depois de gravar. Veja [CampaignHub](#campaignhub).

**Configuração**

| Chave                | Para quê                                                                                                            | Padrão                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `Agenda:FusoHorario` | Fuso (id IANA) da data e hora nos e-mails da agenda. O banco guarda tudo em UTC. Fuso desconhecido: a API não sobe. | `America/Sao_Paulo` (`appsettings.json`) |

## Saída de player

O jogador pede para sair (e pode cancelar o pedido); o mestre recusa ou remove. **Só o mestre remove**, com ou sem pedido, decidindo o destino de cada ficha. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                                                   | Quem                | Entrada                                                                              | Saída                                                                                  |
| ---------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `POST /api/campaigns/{id}/leave-requests`                  | jogador             | `{message?}` (o corpo é opcional)                                                    | 201 `{id, message, createdAt}` · 400 · 403 mestre · 404 · 409 já tem pendente          |
| `GET /api/campaigns/{id}/leave-requests`                   | mestre              | —                                                                                    | 200 `[{id, player: {userId, name, nick, avatarUrl}, message, createdAt}]` · 403 · 404  |
| `DELETE /api/campaigns/{id}/leave-requests/{rid}`          | o jogador do pedido | —                                                                                    | 204 · 403 mestre · 404 (outro jogador, ou pedido de outra campanha) · 409 não pendente |
| `POST /api/campaigns/{id}/leave-requests/{rid}/decline`    | mestre              | `{reason?}` (o corpo é opcional)                                                     | 204 · 400 · 403 · 404 · 409 não pendente                                               |
| `GET /api/campaigns/{id}/members/{userId}/removal-preview` | mestre              | —                                                                                    | 200 prévia · 400 o próprio mestre · 403 · 404 não é jogador                            |
| `POST /api/campaigns/{id}/members/{userId}/removal`        | mestre              | `{characters: [{id, action: "npc" \| "delete"}], documents: "transfer" \| "delete"}` | 204 · 400 · 403 · 404 · 409 as fichas mudaram                                          |

**Formatos** (nenhum tem e-mail)

- **Prévia:** `{player: {userId, name, nick, avatarUrl}, pendingLeaveRequest: {id, message, createdAt} | null, characters: [{id, name, portraitUrl, isReady, updatedAt}], documents, upcomingSessions}`. `characters` são as fichas atuais do jogador na campanha, as atualizadas mais recentemente primeiro; `documents` conta os documentos do jogador na campanha (privados e públicos); `upcomingSessions` conta as sessões agendadas que ainda não passaram em que ele é convidado.
- **Detalhe da campanha:** o campo `myLeaveRequest` (veja [Campanhas](#campanhas)).

**Modelo** (migration `AddPedidosDeSaida`)

- `campaign_leave_requests`: `id`, `campaign_id` (FK cascade), `user_id` (FK cascade), `mensagem` (até 500, opcional), `status` (`pending`/`approved`/`declined`/`canceled`), `motivo_recusa` (até 500, opcional), `created_at`, `responded_at`.
- Índice único parcial `ix_campaign_leave_requests_pendente` em `(campaign_id, user_id)` com `status = 'pending'`: um pendente por jogador e campanha. Os outros status ficam como histórico, e o jogador pode pedir de novo depois.

**Regras**

1. Só jogador pede para sair: o mestre recebe 403. A mensagem é opcional; vazia (ou só espaços) vira null.
2. Um pedido pendente por jogador e campanha: um segundo dá 409. Dois pedidos ao mesmo tempo batem no índice (23505) e também dão 409.
3. Enquanto o pedido está pendente, o jogador continua na campanha normalmente.
4. **Cancelar:** só o próprio jogador, e só pendente; o status vira `canceled`. O mestre não recebe aviso (só o `LeaveRequestChanged`).
5. **Recusar:** só o mestre, e só pendente, com motivo opcional (vazio vira null); o status vira `declined` e o jogador continua.
6. **Remover:** só o mestre, com ou sem pedido. O mestre não se remove (400), e um `userId` que não é jogador da campanha dá 404. Com pedido pendente, ele vira `approved`.
7. **Prévia:** não grava nada. Fechar o fluxo no meio não salva nada, e o pedido continua pendente.
8. **A lista de fichas** precisa trazer cada ficha atual do jogador exatamente uma vez:
   - id repetido, `action` diferente de `npc`/`delete` ou `documents` ausente ou inválido: 400 pela validação;
   - id de uma ficha que existe mas não é do jogador nesta campanha: 400;
   - o conjunto não bate com as fichas atuais (ele criou ou excluiu uma depois da prévia; um id que não existe conta como excluída): **409**, com a mensagem para abrir a prévia de novo.
9. Depois da remoção, o usuário pode ser convidado de novo como qualquer amigo, e pedir para sair de novo.

**A remoção é uma transação só** (`ITransacao`), com a linha do jogador em `campaign_members` travada (`SELECT ... FOR UPDATE`): duas remoções do mesmo jogador ao mesmo tempo rodam uma depois da outra, e a segunda dá 404. Na transação:

1. Cada ficha do jogador: `npc` passa para o mestre (troca o `owner_id`, mantém nome, retrato e dados; o `updated_at` anda); `delete` apaga a ficha.
2. Os documentos do jogador, pelo `documents`:
   - `transfer`: se ele tem documentos, nasce uma pasta do mestre na raiz, no fim do nível, chamada `Documentos - ex player {nick}`. Todos os documentos dele vão direto para ela (sem subpastas, para não passar de 2 níveis), na ordem em que estavam na árvore dele (de cima para baixo, entrando nas pastas). Cada um vira do mestre, privado e fora do diário; o `updated_at` não anda. As imagens ficam onde estão (continuam aceitas por já estarem no documento). Sem documentos, não nasce pasta.
   - `delete`: os documentos dele são apagados.
   - Nos dois casos, as pastas dele são apagadas.
3. Os layouts ("Organizar ficha") do jogador nas fichas da campanha são apagados.
4. Ele sai dos convites das sessões agendadas que ainda não passaram. Os das passadas e das canceladas ficam, para o histórico e a presença. Não sai o aviso nº 22.
5. A posição da campanha na grade dele (`campaign_user_order`) é apagada.
6. Ele sai dos chamados do pedido de teste aberto, que encerra se não sobrar ninguém ou se todos os que sobraram já rolaram (veja [Rolagens](#rolagens)).
7. Ele sai de `campaign_members`.
8. O pedido pendente, se houver, vira `approved`, com `responded_at`.

Depois de confirmar: os retratos das fichas excluídas e, no `delete`, as imagens dos documentos que nenhum outro documento usa são apagados do storage (falha vai para o log, como no `DELETE` de ficha), o jogador recebe o aviso e saem os eventos. Se algo falhar antes do commit, nada muda.

**Avisos** (pelo `INotificador`, com os nomes de quando aconteceu em `data`; veja [Notificações](#notificações)). Os outros jogadores não recebem aviso, só o tempo real.

| Nº  | Tipo                     | Quando                                                                                                       | Para quem | E-mail                                               |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------ | --------- | ---------------------------------------------------- |
| 14  | `saida_solicitada`       | pedido criado                                                                                                | o mestre  | com o link `{Front:BaseUrl}/campanhas/{id}`          |
| 15  | `leave_request_answered` | pedido recusado (`result: "declined"`, com o motivo se houver) ou aprovado na remoção (`result: "approved"`) | o jogador | recusado: com o link da campanha; aprovado: sem link |
| 16  | `removed_from_campaign`  | remoção sem pedido pendente                                                                                  | o jogador | sem link                                             |

Na remoção sai o nº 15 (aprovada) **ou** o nº 16, nunca os dois.

**Tempo real** (no `CampaignHub`, só depois de gravar; veja [CampaignHub](#campaignhub))

- `LeaveRequestChanged` `{campaignId, requestId, type}` com `type` `created`, `canceled`, `declined` ou `approved`, para o grupo `campaign:{id}:mestre` e para o próprio jogador (`Clients.User`).
- Na remoção, nesta ordem: `MemberChanged` com `type: "left"` no grupo `campaign:{id}` (o jogador ainda recebe), `LeaveRequestChanged` "approved" (se havia pedido), as conexões do jogador saem dos grupos da campanha (inclusive o da bandeja), `TrayPresenceChanged` (se ele estava com a bandeja aberta), `SessionChanged` "invitees" para cada sessão futura de que ele saiu, `RollRequestChanged` (se ele estava no pedido de teste aberto), `CharacterDeleted` (só para o mestre) para cada ficha excluída e o `DocumentChanged` dos documentos: a pasta nova do mestre ("created", se nasceu) e cada documento do jogador ("moved" com `ownerId` = mestre no `transfer`, "deleted" no `delete`), para o grupo `campaign:{id}` se o documento era público, senão só para o mestre e os jogadores com quem estava compartilhado.
- A emissão fica no `EventosDaSaida`, com a porta `ISaidaTempoReal` (implementada por `HubSaidaTempoReal`). Uma falha ao empurrar só vira log, como nos outros eventos.

Regras no `SaidaDePlayerService`; repositório `SaidaRepository` (que também implementa a porta `IPedidosDeSaidaDaCampanha` do detalhe da campanha).

## Documentos

Pastas e documentos de texto rico (TipTap) de cada usuário dentro da campanha. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint                                  | Entrada                                                                                                 | Saída                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `GET /api/campaigns/{id}/documents/tree`  | —                                                                                                       | 200 árvore · 404                             |
| `POST /api/campaigns/{id}/folders`        | `{name, parentId?}`                                                                                     | 201 `{id, name, parentId}` · 400 · 404       |
| `PUT /api/folders/{id}`                   | `{name}`                                                                                                | 200 `{id, name, parentId}` · 400 · 403 · 404 |
| `DELETE /api/folders/{id}`                | —                                                                                                       | 204 · 403 · 404                              |
| `POST /api/campaigns/{id}/documents`      | `{title, folderId?}`                                                                                    | 201 documento · 400 · 404                    |
| `GET /api/documents/{id}`                 | —                                                                                                       | 200 documento · 404                          |
| `PUT /api/documents/{id}`                 | `{title, content, visibility: "private" \| "public", folderId?, viewerIds?}`                            | 200 documento · 400 · 403 · 404              |
| `DELETE /api/documents/{id}`              | —                                                                                                       | 204 · 403 · 404                              |
| `POST /api/campaigns/{id}/documents/move` | `{item: {type: "folder" \| "document", id}, destination: parentId \| null, before: {type, id} \| null}` | 204 · 400 · 403 · 404                        |
| `PUT /api/documents/{id}/journal`         | `{marked: true \| false}`                                                                               | 200 documento · 400 · 403 · 404 · 409        |

**Formatos** (nenhum tem e-mail)

- **Árvore:** `{mine: [nó], others: [{owner: {userId, name, nick, avatarUrl, role: "gm" | "player"}, documents: [nó from document]}]}`.
  - Nó de pasta: `{type: "folder", id, name, items: [nó]}`; nó de documento: `{type: "document", id, title, visibility, shared, updatedAt}`. `shared`: privado, mas com jogadores escolhidos pelo dono.
  - `mine` vem em árvore, na ordem manual.
  - `others`, para o mestre: os documentos dos jogadores (privados e públicos); para o jogador: os públicos dos outros (mestre e jogadores) e os privados compartilhados com ele. Sem pastas, agrupados por dono: o mestre primeiro, depois os jogadores na ordem em que entraram; grupo sem documento não aparece; em cada grupo, do atualizado mais recentemente para o mais antigo.
- **Documento:** `{id, campaignId, title, content, visibility, isJournal, folder: {id, name} | null, breadcrumb: [{id, name}] | null, owner: {userId, name, nick, avatarUrl}, viewerIds: [userId] | null, canEdit, createdAt, updatedAt}`. `viewerIds` (os jogadores que também veem o privado) só vem para o dono e o mestre; para os outros, null. `folder` e `breadcrumb` (as pastas da raiz até a do documento; `[]` na raiz) só vêm para o dono; para os outros, os dois são null. `canEdit` é true só para o dono.

**Modelo** (migrations `AddDocumentos`, `AddDiarioEAvisosDeDocumento` e `QuemVeODocumentoPrivado`)

- `folders`: `id`, `campaign_id` (FK cascade), `owner_id` (FK **restrict**, como em `characters`), `parent_id` (FK para `folders`, cascade; null = raiz), `nome` (até 80), `posicao`, `created_at`, `updated_at`. Índice `(campaign_id, owner_id)`.
- `documents`: `id`, `campaign_id` (FK cascade), `owner_id` (FK restrict), `folder_id` (FK cascade; null = raiz), `titulo` (até 120), `conteudo` JSONB, `visibilidade` (`private`/`public`), `visivel_para` (`uuid[]`, sem FK: os jogadores que também veem o privado), `posicao`, `publicado_em` (a primeira vez que ficou público; nunca volta a null), `aviso_edicao_em` (o último aviso nº 28 ou 29), `diario` (bool), `created_at`, `updated_at`. Índice `(campaign_id, owner_id)` e o único parcial `ix_documents_diario` em `(campaign_id)` com `diario`.
- O `owner_id` restrict: pastas e documentos só trocam de dono ou somem pela decisão do mestre na [saída de player](#saída-de-player).

**Regras**

1. Cada usuário (mestre ou jogador) tem a própria árvore na campanha. Só o dono cria, edita, move e exclui.
2. **O mestre só vê:** ele vê tudo dos jogadores (documentos privados e públicos e as pastas), mas não altera (403). O jogador vê os próprios, os documentos públicos dos outros e os privados compartilhados com ele, sem as pastas deles; tentar alterar um desses dá 403. Qualquer outro caso, e quem não é membro, dá 404.
3. **No máximo 2 níveis de pastas:** a pasta fica na raiz ou dentro de uma pasta da raiz. Criar ou mover passando disso dá 400 ("Aqui não cabe mais um nível de pastas"), inclusive mover para dentro de outra uma pasta que já tem subpastas. Pasta para dentro dela mesma (ou de uma filha) dá 400.
4. `parentId`, `folderId` e `destination` precisam ser uma pasta do próprio usuário na mesma campanha (400).
5. Documento novo nasce privado, com `content` = `{"type":"doc","content":[]}`.
6. `content` é o JSON do TipTap: um objeto com `"type":"doc"`, até 1 MB serializado (400).
7. Salvar é `PUT` do documento inteiro; vale a última gravação. Dois `PUT` ao mesmo tempo gravam um depois do outro (`SELECT ... FOR UPDATE`).
8. Excluir a pasta apaga tudo dentro (subpastas e documentos, em cascata) e as imagens desses documentos.
9. **Quem vê o privado** (`viewerIds` no `PUT`): o dono, o mestre (sempre) e os jogadores que o dono escolher, só para ler. Só o dono muda a lista; `[]` deixa só o dono e o mestre, e sem o campo (ou null) ela fica como está. Id que não é de um jogador atual da campanha é ignorado. Num documento público a lista fica vazia, e voltar para privado não a devolve. O jogador removido sai de todas as listas da campanha (se voltar, não vê o que era compartilhado antes), e o documento integrado ao mestre na saída do dono perde a lista.

**Ordem manual**

1. Pastas e documentos do mesmo nível (mesmo dono e mesma pasta-mãe) dividem uma única sequência de `posicao`; no empate, o mais antigo vem primeiro.
2. Item novo e documento que muda de pasta pelo `PUT` vão para o fim do nível.
3. `POST .../documents/move`: só itens do próprio usuário. O item vai para o `destination` antes de `before` (que precisa estar no destino; senão 400), ou para o fim, com `before` null. O nível de destino é renumerado (0, 1, 2...) na transação.
4. Criar, salvar e mover travam a árvore do dono na campanha (advisory lock) até o fim da transação.

**Imagens**

1. Sobem pelo [`POST /api/uploads/sign`](#uploads) com `type: "document"` (mesmo bucket, mesmos tipos, 5 MB). Path: `documents/{userId}/{guid}.{ext}`.
2. No conteúdo, cada imagem é um nó `image` do TipTap com `attrs.src` = `publicUrl`. O servidor tira o path da URL.
3. Imagem **nova** (que não estava na versão anterior do documento) precisa estar na pasta do dono do documento; URL de fora do storage ou da pasta de outro usuário dá 400. As que já estavam continuam aceitas (por isso as imagens dos documentos integrados na saída de player seguem valendo para o mestre).
4. Depois do commit: no `PUT`, as imagens que saíram do conteúdo; no `DELETE` do documento ou da pasta, na remoção do jogador com `delete` e na exclusão da campanha, as imagens dos documentos apagados. **Só é apagada a imagem que nenhum outro documento ainda usa** (o mesmo path pode estar em mais de um documento, por exemplo depois de copiar e colar). Falha ao apagar só vai para o log.

**Diário da campanha**

1. Só o mestre marca (jogador: 403), e só um documento **dele** e **público** (400). Desmarcar é sempre aceito.
2. Um por campanha: marcar um novo desmarca o anterior na mesma transação. Duas marcações ao mesmo tempo batem no índice único (23505) e dão 409.
3. O documento perde a marca sozinho se ficar privado ou for excluído (ou a pasta dele).
4. O detalhe da campanha traz `journal: {id, title}` (veja [Campanhas](#campanhas)).

**Avisos** (pelo `INotificador`, só sininho; veja [Notificações](#notificações)), para todos os membros menos o autor:

| Nº  | Tipo                 | Quando                                                                                                                                                                 |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 28  | `document_published` | o documento fica público pela primeira vez (`publicado_em` era null). Grava `aviso_edicao_em`.                                                                         |
| 29  | `document_updated`   | ao salvar um documento público que já tinha sido publicado, se `title` ou `content` mudaram e `aviso_edicao_em` é null ou tem mais de 1 hora. Grava `aviso_edicao_em`. |

- `document_shared` (sem número na matriz original): só para os jogadores que acabaram de entrar em `viewerIds`. Editar um privado compartilhado não avisa.
- Voltar para privado não avisa. Ficar público de novo depois de já publicado segue a regra do 29 (sem mudança de título ou conteúdo, não avisa).
- O conteúdo é comparado pelo valor do JSON (o JSONB devolve as chaves em outra ordem).

**Atividade recente:** `document_published` (`{documentId, title}`, com o autor), gravada na mesma transação, quando o documento fica público pela primeira vez.

**Tempo real:** `DocumentChanged` no `CampaignHub` (veja [CampaignHub](#campaignhub)).

| Ação                                         | `action`                                                     | Para quem                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| criar pasta, renomear, mover, excluir        | `created`, `updated`, `moved`, `deleted`                     | o dono e o mestre                                                                          |
| criar documento                              | `created`                                                    | o dono e o mestre (nasce privado)                                                          |
| salvar, mover, excluir documento                               | `updated`, `moved`, `deleted`                                   | o grupo da campanha se era público antes ou ficou público depois; senão, o dono, o mestre e os jogadores que o viam antes ou passaram a ver |
| marcar ou desmarcar diário                   | `updated` (para o marcado e para o que perdeu a marca)       | o grupo da campanha                                                                        |
| excluir pasta com documentos públicos ou compartilhados dentro | além do evento da pasta, `deleted` de cada um desses documentos | o grupo da campanha                                                                                                                         |

Regras em `PastaService`, `DocumentoService` e `ArvoreDeDocumentos`; quem vê e quem mexe em `AcessoAosDocumentos`; imagens em `ImagensDosDocumentos`; repositório `DocumentoRepository` (que também implementa a porta `IDocumentosDaCampanha` do detalhe e da exclusão da campanha).

## Rolagens

Rolagens de dados da campanha, **sorteadas no servidor** (`RandomNumberGenerator`), e a bandeja da mesa (quem está com ela aberta, modo, espera e pedido de teste). Ninguém edita nem apaga uma rolagem: só a limpeza automática de 7 dias. Todos os endpoints exigem `Authorization: Bearer` (401 sem token), e **todas as listas só mostram os últimos 7 dias**.

| Endpoint                                                                                | Quem                                         | Entrada                                                                                                                                                                                                                                   | Saída                                                                              |
| --------------------------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `POST /api/campaigns/{id}/rolls`                                                        | membros                                      | `{characterId?, source: "character" \| "tray", description?, formula, mode?, visibility?, check?: {type, key, target?, difficulty?, second?, sanityLoss?, intTarget?}, rollRequestId?, bonusDice?, penaltyDice?, pushedFrom?, pushNote?}` | 201 rolagem, com `diceColor` (sempre com os valores) · 400 · 403 · 404 · 409 · 429 |
| `POST /api/campaigns/{id}/rolls/{rollId}/luck`                                          | quem rolou                                   | `{points}` (Call of Cthulhu; a mesa precisa usar `coc.spendLuck`)                                                                                                                                                                         | 200 rolagem · 400 · 404 · 409 `cannot_spend_luck`                                  |
| `POST /api/campaigns/{id}/rolls/{rollId}/trait`                                         | quem rolou                                   | `{trait: identity, theme ou origin, name?, dice: [0, 1]}` (Fabula Ultima)                                                                                                                                                                 | 201 rolagem nova · 400 · 403 · 404 · 409 `cannot_invoke` · 429                     |
| `POST /api/campaigns/{id}/rolls/{rollId}/bond`                                          | quem rolou                                   | `{name?, strength: 1 a 3}` (Fabula Ultima)                                                                                                                                                                                                | 200 rolagem · 400 · 404 · 409 `cannot_invoke`                                      |
| `POST /api/campaigns/{id}/rolls/{rollId}/opportunity`                                   | quem rolou                                   | `{choice, notes?}` (Fabula Ultima, só no Critical)                                                                                                                                                                                        | 200 rolagem · 400 · 404 · 409 `cannot_choose_opportunity`                          |
| `GET /api/characters/{id}/rolls?cursor=&limit=`                                         | dono da ficha e mestre                       | —                                                                                                                                                                                                                                         | 200 `{items: [roll], nextCursor}` · 400 · 404                                      |
| `GET /api/campaigns/{id}/rolls/feed?limit=`                                             | membros                                      | —                                                                                                                                                                                                                                         | 200 `[{type: "roll", roll} \| {type: "roll_request", rollRequest}]` · 400 · 404    |
| `GET /api/campaigns/{id}/rolls?cursor=&limit=&characterId=&userId=&free=&search=&date=` | membros (mestre: todas; jogador: só as dele) | —                                                                                                                                                                                                                                         | 200 `{items: [roll], nextCursor}` · 400 · 404                                      |
| `PUT /api/campaigns/{id}/tray`                                                          | mestre                                       | `{mode: "free" \| "only_on_request" \| "paused"}`                                                                                                                                                                                         | 200 `{mode}` · 400 · 403 · 404                                                     |
| `PUT /api/campaigns/{id}/tray/targets`                                                  | mestre                                       | `{targets: [{id?, name, defense, magicDefense?, hidden}]}` (Fabula Ultima, até 20; lista vazia limpa)                                                                                                                                     | 200 `{targets}` · 400 · 403 · 404                                                  |
| `POST /api/campaigns/{id}/roll-requests`                                                | mestre                                       | `{check: {type, key, label, difficulty?, second?, opposed?, combat?, sanityLoss?, dl?, group?, initiative?}, userIds[], dc?}`                                                                                                             | 201 pedido · 400 · 403 · 404 · 409 já tem um aberto                                |
| `POST /api/campaigns/{id}/roll-requests/{rid}/close`                                    | mestre                                       | —                                                                                                                                                                                                                                         | 204 · 403 · 404 · 409 já encerrado                                                 |
| `GET /api/campaigns/{id}/roll-requests/current`                                         | membros                                      | —                                                                                                                                                                                                                                         | 200 pedido aberto, ou `null` · 404                                                 |

**Formatos** (nenhum tem e-mail)

- **Rolagem:** `{id, campaignId, author: {userId, name, nick, avatarUrl}, character: {id, name} | null, source, description, formula, finalFormula, mode, visibility, check: {type, key} | null, results, total, createdAt}`.
  - `character` é null na rolagem livre. O `name` é o de quando rolou; se a ficha foi excluída depois, `id` vem null.
  - `formula` é como foi enviada; `finalFormula`, como foi rolada: sem espaços, em minúsculas e com a vantagem ou a desvantagem aplicada.
  - `results`, na ordem da fórmula: `{notation, sides, dice: [{value, dropped, exploded, rerolled, previousValue?}], subtotal}` em cada termo de dado e `{constant}` em cada número. Os dados vêm na ordem em que foram lançados (cada explosão logo depois do dado que explodiu), para o dado 3D (dice-box-threejs com resultado predeterminado) cair nos mesmos números.
- **Cor do dado (`diceColor`):** o `POST` e o `RollCreated` trazem também `diceColor`, a cor **atual** de quem rolou (a de `preferences.diceColor`, lida na hora), ou `null`. Ela **não é gravada** em `dice_rolls` e **não aparece** no feed nem nas listas (elas não animam). Vale para todos os destinatários do `RollCreated`, inclusive a rolagem oculta que sai sem os valores para os jogadores.
- **Rolagem oculta, para quem não é o mestre:** os mesmos campos, mas `results` é só `[{sides, count}]` de cada termo de dado (a quantidade da fórmula: as explosões não contam, porque revelariam o resultado) e `total` é null. Vale para **toda** resposta e **todo** evento que um jogador recebe: os valores nunca saem do servidor.
- **Pedido:** `{id, check: {type, key, label}, status: "open" | "closed", targets: [{userId, name, nick, avatarUrl, roll: {id, total} | null, success?}], dc?, createdAt, closedAt}`. Os chamados vêm em ordem de nome. **`dc` e `success` (total ≥ CD) só existem na versão do mestre**: os jogadores nunca recebem essas chaves.
- **Detalhe da campanha:** o campo `tray: {mode, openBy: [{userId, name, nick, avatarUrl}], rollRequest: pedido aberto | null}` (veja [Campanhas](#campanhas)), com a mesma regra da CD.

**Modelo** (migrations `AddRolagens` e `AddBandeja`)

- `dice_rolls`: `id`, `campaign_id` (FK cascade), `user_id` (quem rolou; FK cascade), `character_id` (FK set null; null = rolagem livre), `personagem_nome` (snapshot), `origem` (`character`/`tray`), `descricao` (até 120), `formula` (até 100), `formula_final`, `modo` (`normal`/`advantage`/`disadvantage`), `visibilidade` (`public`/`gm_hidden`), `teste` JSONB `{type, key}`, `pedido_id` (FK para `roll_requests`, set null), `resultados` JSONB, `total`, `created_at`. Índices `(campaign_id, created_at desc)`, `(character_id, created_at desc)` e `created_at`.
- `roll_requests`: `id`, `campaign_id` (FK cascade), `criado_por` (FK cascade), `teste` JSONB `{type, key, label}`, `cd` (opcional), `status` (`open`/`closed`), `created_at`, `encerrado_em`. Índice único parcial `ix_roll_requests_aberto` em `campaign_id` com `status = 'open'`: um pedido aberto por campanha.
- `roll_request_targets`: `request_id` (FK cascade), `user_id` (FK cascade), `roll_id` (FK set null), PK `(request_id, user_id)`.
- `campaigns.modo_bandeja` (`free`/`only_on_request`/`paused`), padrão `free`.

**Fórmula** (`FormulaDeDados`). Sem diferença de maiúsculas e minúsculas; espaços ignorados.

1. Termo de dado `NdM`: N de 1 a 50 (omitido = 1) e M em 2, 3, 4, 6, 8, 10, 12, 20 e 100 (d2 e d3 aparecem como d6 no 3D). `d100` é um dado de 1 a 100.
2. Modificadores do termo, **nesta ordem** quando houver mais de um:
   - `rX`: rerrola uma vez cada dado com resultado ≤ X e fica o novo (`rerolled: true`, `previousValue`). X vai de 1 a M−1.
   - `!`: explode: cada dado que tira o máximo rola mais um, que soma (`exploded: true`), até 10 explosões por dado. Os dados de explosão não são rerrolados.
   - `khX` / `klX`: mantém os X maiores / menores (X de 1 a N); os outros ficam `dropped: true`. As explosões contam como dados.
3. Inteiros, `+ - *` (só entre dois termos: não há sinal de menos na frente) e parênteses, com a precedência normal.
4. **Limites:** fórmula até 100 caracteres; até 50 dados no total antes das explosões e rerrolagens; até 200 dados lançados (conferido ao rolar); total que caiba num inteiro.
5. **Vantagem / desvantagem** (`mode`): a fórmula precisa ter exatamente um `1d20` (ou `d20`) sem modificadores, trocado por `2d20kh1` / `2d20kl1` na `finalFormula`. Sem ele, 400. Vale só para aquela rolagem.
6. Fórmula inválida ou acima de um limite: **400** com as extensões `position` (1 = primeiro caractere da fórmula enviada; o tamanho + 1 = o fim) e `reason`.

**Quem rola** (na ordem em que o `POST /rolls` confere)

1. Só membros (404 para os outros). Com `characterId`: ficha de outra campanha, 404; ficha de outra pessoa, 403 (o jogador rola só com as dele; o mestre, só com as dele, os NPCs). Sem `characterId`: rolagem livre, de qualquer membro, por `character` ou `tray`.
2. `visibility`: `public` (padrão) ou `gm_hidden`, só do mestre (403) e só com `source: "tray"` (400). `secret` não existe nesta versão (400).
3. **Resposta a um pedido** (`rollRequestId`): precisa de `characterId` (400 `character_required`; só o pedido de dados livres dispensa) e é sempre pública (400 `roll_request_must_be_public`). Veja abaixo.
4. **Modo da bandeja** (vale para `character` e `tray`, com ficha ou livre; **o mestre nunca é barrado**): em `free`, todos rolam; em `only_on_request` e `paused`, o jogador só rola respondendo a um pedido aberto em que foi chamado. Fora disso, **409** com a extensão `code`: `tray_paused` ou `not_requested`.
5. Fórmula (400, acima).
6. Na transação: o pedido (travado com `SELECT ... FOR UPDATE`) e a espera (abaixo).

**Espera de 4 s** (só `source: "tray"`, para todos, inclusive o mestre): conferida no servidor pela última rolagem de bandeja daquele usuário na campanha, com uma trava (`pg_advisory_xact_lock`) por usuário e campanha, para duas requisições ao mesmo tempo conferirem uma depois da outra. Antes dos 4 s: **429** com o header `Retry-After` e as extensões `retryAfterSeconds` e `code: "retry_later"`. Pela ficha, não há espera.

**Pedido de teste**

1. Só o mestre cria. `check.type` em `skill`, `ability`, `saving_throw` ou `initiative`; `key` (até 50) e `label` (até 80) obrigatórios; `dc` de 1 a 99, opcional. `userIds` com pelo menos 1, todos jogadores da campanha: senão, 400 com `rejected: [{userId, reason: "not_player"}]`.
2. Um aberto por campanha: outro dá **409** (dois ao mesmo tempo batem no índice, 23505, e também dão 409).
3. **Responder:** `POST /rolls` com `rollRequestId`, valendo em qualquer modo e por `character` ou `tray` (a espera continua valendo na bandeja). Pedido de outra campanha: 404. Senão, com `code`: encerrado, 409 `roll_request_closed`; quem rola não foi chamado (inclusive o mestre), 409 `not_targeted`; já rolou, 409 `already_rolled`; `check` diferente do pedido (tipo e chave), 400 `check_mismatch`.
4. Ao gravar a rolagem, o `roll_id` do chamado é preenchido; quando **todos os chamados rolaram, o pedido encerra sozinho na mesma transação**.
5. **Encerrar** (`close`): só o mestre; já encerrado, 409.
6. **Dados livres** (qualquer sistema): `check.type: "free"`, com a fórmula na `key` (`2d6+3`; vale a notação da fórmula, com pelo menos um dado). Aceita `dc` e `blind`; não aceita `difficulty`, `second` nem `opposed`. A resposta manda o mesmo `check` e a mesma `formula` (outra, ou com vantagem ou dados de bônus: 400 `check_mismatch`), com ou sem `characterId`.

**Call of Cthulhu (d100)** (passo 2; detalhes em `docs/call-of-cthulhu/especificacao.md`)

1. **Dados de bônus e de penalidade:** `bonusDice` e `penaltyDice` (0 a 2 cada; um anula o outro) trocam o único `1d100` sem modificadores da fórmula por `1d100bX` / `1d100pX` na `finalFormula` (a notação também pode ser escrita na fórmula). Rola um d10 das unidades e 1 + X d10 das dezenas; cada dado de `dice` é uma dezena já somada às unidades ("00" com "0" = 100), fica o menor no bônus e o maior na penalidade, e os outros vêm `dropped`. O termo traz `bonusDice` / `penaltyDice`, também na versão sem valores. Sem um `1d100`, ou junto com vantagem/desvantagem: 400 com `position` e `reason`.
2. **Nível de sucesso:** com `check.target` (o valor da perícia, 0 a 999), a fórmula precisa ser um `1d100` sozinho (400 `target_needs_d100`), e o servidor grava em `check` o `level` (`critical`, `extreme`, `hard`, `regular`, `failure`, `fumble`; `NivelDeSucesso`, as mesmas contas de `web/src/features/rolagens/niveis.ts`). `check.second: {type, key, label, target}` é o teste combinado: o mesmo d100 contra a segunda perícia, com o `level` dela.
3. **Forçar:** `pushedFrom` (a rolagem fracassada) e `pushNote` (opcional, até 200). Precisa ser de quem rola, da mesma ficha e do mesmo teste, com nível `failure` (não `fumble`), fora de `luck`, `sanity` e `attack`, ainda não forçada, sem Sorte gasta e que não respondeu a um teste oposto: senão, 409 `cannot_push` com o motivo. A nova sai com `check.pushed`, `pushNote` e `pushedFrom`; a original ganha `check.pushedBy` (evento `RollUpdated`). Se a original respondia a um pedido, a forçada passa a ser a resposta do chamado. O modo da bandeja não barra a forçada de um pedido.
4. **Gastar Sorte** (`POST .../luck`): só quem rolou, num `skill`/`ability` com `target`, que não é `critical` nem `fumble`, nem forçado nem forçada, uma vez; `points` menor que o resultado. Grava `luckSpent`, `levelBeforeLuck` e o novo `level` (nunca crítico) e avisa com o `RollUpdated` (as mesmas versões do `RollCreated`). A Sorte da ficha quem baixa é o front.
5. **Pedido:** `check.type` aceita também `luck` e `sanity`. `difficulty` (`regular`, `hard`, `extreme`; todos veem; não junta com `dc`). `second: {type, key, label}` (combinado: a resposta precisa trazer o `check.second` com a mesma chave). `opposed: {userId, type, key, label}` (oposto: `userIds` com uma pessoa só, e o outro lado pode ser um jogador ou o próprio mestre, com uma ficha de NPC; cada lado responde com o seu teste). Combinado e oposto não se juntam.
6. **Chamado:** `roll` ganha `check` (o teste da rolagem, com `target` e `level`, com a mesma regra do `total`) e `characterName` (a ficha com que rolou). Para quem não vê os valores, o `check` da rolagem vem só com `type`, `key` e as marcas de forçar.
7. **Perda de Sanidade** (passo 4): `check.sanityLoss` ("1/1d6": sucesso/fracasso, cada lado um número ou uma fórmula; até 40) só num teste `sanity` com `target`, e `check.intTarget` (a INT, opcional). O servidor rola o lado do nível (desastre: o máximo do fracasso) e grava em `check.sanityLoss: {formula, applied, amount, dice, max?, intCheck?}`; com perda de 5 ou mais e `intTarget`, rola também o teste de INT (`intCheck: {target, rolled, level}`). Formato inválido: 400. O pedido aceita `check.sanityLoss` (só `sanity` simples); a resposta precisa trazer a mesma perda (senão 400 `check_mismatch`). A ficha quem desconta é o front.
8. **Combate** (passo 5): `check.difficulty` (`regular`, `hard`, `extreme`) no `POST /rolls`, só com `target`; o nível é o normal, e o front diz se passou na dificuldade. No pedido oposto, `check.combat` (`attacker` ou `defender`: o papel do lado chamado) marca o combate; cada lado responde com `skill` ou `attack`, com `target`. Ataque (`attack`) não se força (409 `cannot_push`); Sorte pode.
9. Sem migration: tudo isso vive no JSONB `teste` das rolagens e dos pedidos.

**Fabula Ultima (Check)** (passo 2; detalhes em `docs/fabula-ultima/especificacao.md`)

1. **Check:** `check: {type: "fu_check", key, attributes: [a, b], dl?}`. A fórmula tem exatamente dois dados de d6 a d12 e, se houver, um modificador (400 `fu_check_formula`). O servidor grava `highRoll`, `critical`, `fumble` e, com `dl` (1 a 99), `passed` (`CheckDoFabulaUltima`, as mesmas contas de `web/src/features/rolagens/checkFu.ts`).
2. **Invocar Trait** (`POST .../trait`): rola de novo os dados de `dice` (0, 1 ou os dois) e cria outra rolagem, com `trait` e `rerolledFrom`; a anterior ganha `rerolledBy` (evento `RollUpdated`). DL, modificador e Bond continuam. Se a anterior respondia a um pedido, a nova passa a ser a resposta. Segue o modo da bandeja.
3. **Invocar Bond** (`POST .../bond`): soma `strength` ao `total`, refaz o `passed` e grava `bond`, uma vez por Check (evento `RollUpdated`).
4. **409 `cannot_invoke`**, com o motivo: depois de um Fumble, rolagem de outra pessoa, sem ficha, já rolada de novo, com mais de 7 dias, ou segundo Bond. Os Fabula Points quem muda é a ficha.
5. **Pedido do mestre** (passo 3): `check.type: "fu_check"`, `key` com os dois atributos na ordem do livro (`dex+ins`) e, conforme o tipo: `dl` (1 a 99, todos veem; sem ela e sem oposto é um Open Check), `opposed` (o outro lado rola o mesmo Check, sem `dl`), `group: {leaderId}` (Group Check; o líder é um dos `userIds`, com pelo menos um apoio) e `initiative: true` (Group Check de `dex+ins` com `dl` = a maior Initiative dos adversários; pode ter só o líder). Com `hiddenDl: true`, a DL vai na `dc` (só o mestre vê; sem `dl`) e o `success` do mestre segue o Check (Critical passa, Fumble falha; no Group Check, null). Sem `hiddenDl`, a `dc` não vale no Fabula Ultima.
6. **Resposta ao pedido:** a `dl` da rolagem tem de ser a do pedido; no Group Check, `10` para o apoio e nenhuma para o líder (o front soma os apoios e compara). Só o apoio manda `leaderBond` (1 a 3, a força do Bond dele com o líder; fora da resposta a um Group Check, 400). Fora disso, 400 `check_mismatch`. O líder que rola antes de todos os apoios recebe 409 `leader_waits`.
7. **Ataque e alvos do conflito** (passo 6): `check.weapon: {name, damage (−999 a 999), damageType}` grava o dano; a resposta traz `weapon.total` = HR + damage (nunca abaixo de 0; refeito ao invocar Trait). `check.targetId` (exige `weapon`, sem `dl` e sem `rollRequestId`) usa a Defense do alvo como DL; alvo escondido: a rolagem não grava a `dl` e só traz `passed` e `attackTarget: {id, name, hidden}` (Trait e Bond recalculam lendo o alvo de novo). Alvo que não existe: 400 `target_not_found`. Com `weapon.magic: true` (Rare Item com a Quality Magical, passo 7), vale a Magic Defense do alvo; alvo sem Magic Defense: 400 `target_without_magic_defense`; a resposta traz `weapon.magic`. Os alvos ficam em `campaigns.conflict_targets` (JSONB, migration `AlvosDoConflitoFu`), vêm em `tray.targets` do detalhe (sem as defesas escondidas para os jogadores) e mudam com o evento `TrayTargetsChanged` (`{campaignId, targets}`, completo só para o mestre).
8. **Feitiço ofensivo e Magic Check** (passo 8): `check.spell: {name, damage?, damageType?}` (só no `fu_check`, não junto da `weapon`; `damage` e `damageType` vão juntos) grava o dano: a resposta traz `spell.total` = HR + damage. `check.targetIds` (1 a 20 alvos do conflito, sem repetir; exige `spell`, sem `dl` e sem `rollRequestId`): um Magic Check só para todos, e a resposta traz `spellTargets: [{id, name, hidden, magicDefense?, hit}]` (atingido com Magic Defense igual ou menor que o total; Critical atinge todos, Fumble nenhum; escondido sem `magicDefense`; Trait e Bond refazem o `hit`). Alvo que não existe: 400 `target_not_found`; sem Magic Defense: 400 `target_without_magic_defense`. Sem `targetIds`, a `dl` opcional é a Magic Defense digitada. Sem migration.
9. **Opportunity do Critical** (passo 9): `POST .../opportunity` com `{choice, notes?}` grava `check.opportunity` (evento `RollUpdated`). `choice` é um dos ids de `CheckDoFabulaUltima.Oportunidades` (`afflict`, `assess`, `bond`, `unmask`, `favor`, `information`, `lost-item`, `faux-pas`, `progress`, `plot-twist`, `advantage`, `other`); `notes` até 200 caracteres, obrigatória em `other`. Só quem rolou, só num Check do Fabula Ultima com Critical que não foi rolado de novo pelo Trait (409 `cannot_choose_opportunity`); dá para trocar. O Trait que rola de novo não leva a Opportunity. Sem migration.

**Listas**

1. **Histórico da ficha:** dono e mestre (para os outros, 404, como a ficha). Mais recentes primeiro; `limit` padrão 50, máximo 100.
2. **Feed** (histórico curto da bandeja): rolagens e pedidos encerrados da campanha, misturados pela data (`createdAt` da rolagem; `closedAt` do pedido). No empate, o pedido vem antes da rolagem que o encerrou. `limit` (padrão 20, máximo 50) conta os dois. Ocultas mascaradas e pedido sem CD para os jogadores.
3. **Painel (mestre: todas; jogador: só as dele, o `userId` é ignorado):** `characterId`, `userId`; `free=true` só as sem ficha (`false`, só as com ficha); `search` filtra por texto na `description`, sem diferenciar maiúsculas (o banco não tem a extensão `unaccent`, então os acentos contam); `date` (`yyyy-MM-dd`) no fuso de `Agenda:FusoHorario`. `limit` padrão 50, máximo 100.
4. As listas com cursor seguem o padrão das notificações: `created_at` decrescente com desempate pelo `id`, cursor opaco `Base64Url("{ticks}:{id}")` (`CursorDeRolagens`), `proximoCursor` null na última página, cursor ou `limit` inválido dá 400. Acima do máximo vira o máximo.

**Bandeja aberta**

- O front chama `OpenTray(campaignId)` e `CloseTray(campaignId)` no `CampaignHub` (veja [CampaignHub](#campaignhub)). O usuário conta como presente se pelo menos uma conexão dele está com a bandeja aberta. Desconectar ou ser removido da campanha tira da bandeja.
- Quem está com a bandeja fechada não recebe as rolagens dos outros (só as próprias).

**Tempo real** (no `CampaignHub`, só depois de gravar; falha ao empurrar só vira log)

| Evento                | Quando                                                                                | Para quem                                                                                                                                          | Payload                                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RollCreated`         | rolagem gravada                                                                       | quem rolou (`Clients.User`), o mestre (`campaign:{id}:mestre`, e as conexões dele com a bandeja aberta fora desse grupo) e `campaign:{id}:bandeja` | a rolagem, com `diceColor` (a cor atual do dado de quem rolou, ou `null`); completa para quem rolou e para o mestre, mascarada na oculta para os jogadores da bandeja |
| `TrayPresenceChanged` | a lista de quem está com a bandeja aberta mudou (abrir, fechar, desconectar, remoção) | `campaign:{id}`                                                                                                                                    | `{campaignId, users: [{userId, name, nick, avatarUrl}]}`                                                                                                              |
| `TrayModeChanged`     | `PUT /tray` que mudou o modo                                                          | `campaign:{id}`                                                                                                                                    | `{campaignId, mode}`                                                                                                                                                  |
| `RollRequestChanged`  | pedido criado, respondido ou encerrado (pelo mestre, sozinho ou na remoção)           | completo para `campaign:{id}:mestre`; sem `dc`/`success` para as outras conexões de `campaign:{id}`                                                | `{rollRequest}`                                                                                                                                                       |

- **Ninguém recebe a mesma rolagem duas vezes:** quem rolou recebe só pelo `Clients.User`, e as conexões dele e do mestre ficam de fora do envio para a bandeja (`GroupExcept`). O mestre não recebe a versão sem CD do pedido.
- Emissão em `EventosDasRolagens` (porta `IRolagemTempoReal`, implementada por `HubRolagemTempoReal`) e `EventosDaBandeja` (porta `IBandejaTempoReal`, implementada por `HubBandejaTempoReal`). A presença vem da porta `IPresencaNaBandeja`, implementada pela `ConexoesNaCampanha`.

**Saída de player:** na remoção, o jogador sai dos chamados do pedido aberto; se não sobrar ninguém, ou se todos os que sobraram já rolaram, o pedido encerra (sai o `RollRequestChanged`). As conexões dele saem do grupo da bandeja e, se ele estava com ela aberta, sai o `TrayPresenceChanged`.

**Limpeza:** o job recorrente diário `limpeza-de-rolagens` (`LimpezaDeRolagens`), às **04:00 no fuso de `Agenda:FusoHorario`**, apaga em lotes de 1000 os pedidos (abertos ou encerrados, com os chamados) e as rolagens com `created_at` de mais de **7 dias**. Veja [Jobs](#jobs-hangfire).

Regras no `RolagemService`, `PedidoDeTesteService` e `BandejaService` (que implementa a porta `IBandejaDaCampanha` do detalhe da campanha); respostas e ocultação no `RespostasDasRolagens`; repositório `RolagemRepository`.

## Clocks (Fabula Ultima)

Clocks compartilhados da campanha (passo 10). Só em campanha de Fabula Ultima (409 `clocks_only_fu`). Todos os endpoints exigem `Authorization: Bearer`; os de escrita devolvem a lista inteira, na ordem.

| Endpoint                                            | Quem                                | Corpo                                      | Respostas                   |
| --------------------------------------------------- | ----------------------------------- | ------------------------------------------ | --------------------------- |
| `GET /api/campaigns/{id}/clocks`                    | membros (jogador só vê os visíveis) | —                                          | 200 lista · 404             |
| `POST /api/campaigns/{id}/clocks`                   | mestre                              | `{name, type, sections, visibleToPlayers}` | 201 lista · 400 · 403 · 409 |
| `PUT /api/campaigns/{id}/clocks/{clockId}`          | mestre                              | `{name, type, sections, visibleToPlayers}` | 200 lista · 400 · 403 · 404 |
| `POST /api/campaigns/{id}/clocks/{clockId}/advance` | mestre                              | `{delta}` (−12 a 12, sem 0)                | 200 lista · 400 · 403 · 404 |
| `PUT /api/campaigns/{id}/clocks/order`              | mestre                              | `{clockIds}` (todos, na ordem nova)        | 200 lista · 400 · 403       |
| `DELETE /api/campaigns/{id}/clocks/{clockId}`       | mestre                              | —                                          | 204 · 403 · 404             |

Clock: `{id, name, type: "progress" | "threat", sections (4 a 12), filled, visibleToPlayers, position}`. O avanço para em 0 e no total; editar o total corta as preenchidas. Escrita com `SELECT ... FOR UPDATE` na linha.

**Modelo:** tabela `campaign_clocks` (migration `ClocksDaCampanha`), FK cascade para `campaigns`, checks em `sections`, `filled` e `type`, índice em (`campaign_id`, `position`).

**Tempo real:** `ClockChanged` `{campaignId, clockId, action: created | updated | advanced | deleted | reordered}`, sem os dados. Vai para o grupo da campanha se o Clock estava ou ficou visível; escondido, só para o mestre.

## Músicas da campanha

O mestre envia músicas e toca para a mesa: todos com a campanha (ou uma ficha ou documento dela) aberta ouvem a mesma música, no mesmo ponto. Vale para todos os sistemas. Decisões do Matheus (22/12/2026): os arquivos ficam **no disco da VM**, fora do Supabase (o tráfego grátis de lá, 5 GB por mês, não aguenta áudio); **só o mestre** envia e controla; **20 MB por música e 200 MB por campanha**. O volume e o mudo são de cada navegador e não passam pela API.

| Endpoint | Quem | Corpo | Respostas |
| --- | --- | --- | --- |
| `GET /api/campaigns/{id}/music` | membros | — | 200 `{canControl, tracks, player, usedBytes, limitBytes, maxFileBytes, serverNow}` · 404 |
| `POST /api/campaigns/{id}/music/tracks?name=&durationMs=` | mestre | o próprio arquivo (corpo cru) | 201 música · 400 · 403 · 404 · 409 `music_campaign_full` · 503 |
| `POST /api/campaigns/{id}/music/tracks/youtube` | mestre | `{videoId, name, durationMs}` | 201 música · 400 · 403 · 404 · 409 `music_youtube_full` |
| `PUT /api/campaigns/{id}/music/tracks/{trackId}` | mestre | `{name}` | 200 música · 400 · 403 · 404 |
| `DELETE /api/campaigns/{id}/music/tracks/{trackId}` | mestre | — | 204 · 403 · 404 |
| `PUT /api/campaigns/{id}/music/player` | mestre | `{trackId, playing, positionMs?, repeat: "one" \| "all"}` | 200 tocador · 400 · 403 · 404 |
| `PUT /api/campaigns/{id}/music/player/transition` | mestre | `{type: "cross" \| "fade" \| "cut", durationMs}` (0 a 10000) | 200 tocador · 400 · 403 · 404 |
| `PUT /api/campaigns/{id}/music/player/layers/{trackId}` | mestre | `{volume, loop}` (0 a 100) | 200 tocador · 400 · 403 · 404 · 409 `music_layers_full` |
| `DELETE /api/campaigns/{id}/music/player/layers/{trackId}` | mestre | — | 200 tocador · 403 · 404 |
| `DELETE /api/campaigns/{id}/music/player` | mestre | — | 200 tocador (tudo parado) · 403 · 404 |
| `POST /api/campaigns/{id}/music/player/advance` | membros | `{version}` | 200 tocador · 404 |
| `GET /api/music/{arquivo}` | qualquer um (sem login) | — | 200/206 áudio (com Range) · 404 |

- Música: `{id, name, url, youtubeId, durationMs, sizeBytes}` (arquivo enviado tem `url`; vídeo do YouTube tem `youtubeId`). Tocador: `{track, playing, positionMs, startedAt, repeat, transition, transitionMs, version}`. Tocando, a música estava em `positionMs` no instante `startedAt`; o front calcula o ponto atual com o `serverNow` (diferença de relógio) e acerta o áudio a cada 5 s. Os jogadores recebem `tracks` vazio e `usedBytes` 0: só veem o que toca.
- **Envio:** a API recebe o arquivo em fluxo (nada inteiro na memória) e reconhece o formato pelos primeiros bytes (MP3, OGG, M4A, WAV); o tipo do navegador não conta. A duração vem do front (lida pelo navegador; de 1 s a 6 h). O limite da campanha é conferido de novo no fim, com a linha do tocador travada. O disco precisa ficar com 3 GB livres; abaixo disso, 503.
- **Arquivo:** `{guid aleatório}.{ext}` na pasta `Musicas:Pasta` (na imagem Docker, `/data/musicas`, num volume). O nome aleatório é o segredo da URL, como as imagens públicas do bucket. Cache de um ano (o arquivo nunca muda).
- **YouTube:** a API guarda só o id do vídeo, o nome e a duração (lidos pelo player no navegador do mestre); não baixa nem repassa nada do YouTube, porque os termos deles proíbem. Não conta nos 200 MB; até 200 vídeos por campanha.
- **Seguir a lista:** quando a música acaba, qualquer membro avisa (`advance` com a versão em que ela tocava); vale o primeiro aviso, e só se a música já devia ter acabado (2 s de folga).
- **Transição:** uma por campanha (padrão: `cross`, 2,5 s). `cross` cruza as duas músicas, e o `advance` vale antes do fim, pela duração da transição (no máximo metade da música); `fade` some com uma e só então entra a outra, metade do tempo para cada; `cut` é o corte seco. Com um vídeo do YouTube no meio, `cross` age como `fade` (há um player só na tela). Quando uma espera a outra sumir, o `startedAt` da nova vem uns segundos no futuro. O volume quem muda é o front (`web/src/features/musica/transicao.ts`).
- **Sons por cima:** `player.layers` traz até 4 `{track, volume, loop, startedAt}` que tocam junto com a principal, ou sem ela. Só arquivos (vídeo do YouTube dá 400). O `PUT` começa o som ou muda volume e repetição sem voltar ao começo. Sem repetir, o som que chegou ao fim pode continuar no estado até a próxima mudança; o front o ignora.
- **Mesa vazia:** com ninguém na campanha por mais de 5 minutos, a música é pausada no ponto em que a última pessoa saiu, na próxima entrada (`JoinCampaign` ou `GET`).
- Apagar a música que toca para a mesa; excluir a campanha apaga os arquivos dela.

**Modelo:** tabelas `campaign_music_tracks` e `campaign_music_player` (uma linha por campanha, criada no primeiro uso) (migrations `MusicasDaCampanha`, `MusicasDoYoutube`, `TransicaoDasMusicas` e `SonsPorCimaDaMusica`), com os sons por cima em jsonb na coluna `layers`, FK cascade para `campaigns`; o tocador aponta para a música com `SET NULL`.

**Tempo real:** `MusicChanged` `{campaignId, player, tracksChanged}` para o grupo da campanha, com o tocador inteiro (todos trocam de música sem buscar de novo); `tracksChanged` diz à tela do mestre que a lista mudou.

## Mapas mentais

Vários por campanha (até 30), em qualquer sistema. Todo membro lê, cria, renomeia e edita; o mestre trava, destrava e apaga. Travado, só o mestre muda. A regra da mesa `mindMaps` só liga a seção: a API não confere.

| Endpoint                                            | Quem    | Corpo                                    | Resposta                    |
| --------------------------------------------------- | ------- | ---------------------------------------- | --------------------------- |
| `GET /api/campaigns/{id}/mind-maps`                 | membros | —                                        | 200 lista, sem o conteúdo   |
| `GET /api/campaigns/{id}/mind-maps/{mapId}`         | membros | —                                        | 200 com `nodes` e `links` · 404 |
| `POST /api/campaigns/{id}/mind-maps`                | membros | `{name}`                                 | 201                         |
| `PATCH /api/campaigns/{id}/mind-maps/{mapId}`       | membros | `{name?, locked?}` (`locked`, só mestre) | 200 · 403                   |
| `POST /api/campaigns/{id}/mind-maps/{mapId}/changes` | membros | só o que mudou: `{nodes, links, removed}` | 200 · 403 `mind_map_locked` |
| `DELETE /api/campaigns/{id}/mind-maps/{mapId}`      | mestre  | —                                        | 204 · 403                   |
| `GET .../mind-maps/{mapId}/comments`                | membros | —                                        | 200 lista, do mais antigo ao mais novo |
| `POST .../mind-maps/{mapId}/comments`               | membros | `{nodeId, text}`                         | 201 · 403 `mind_map_locked` |
| `DELETE .../mind-maps/{mapId}/comments/{commentId}` | autor ou mestre | —                                | 204 · 403                   |
| `GET .../mind-maps/{mapId}/versions`                | membros | —                                        | 200 lista `{id, changedAt, authorName, nodeCount}` |
| `GET .../mind-maps/{mapId}/versions/{versionId}`    | membros | —                                        | 200 com `nodes` e `links`   |
| `POST .../mind-maps/{mapId}/versions/{versionId}/restore` | membros | —                                  | 200, como o `changes` · 403 `mind_map_locked` |

**Quadro livre:** cada item (`nodes`) tem lugar próprio, `x` e `y`, e um `type`: `card`, `text` (texto solto), `shape` (forma, com a chave em `shape`), `drawing` (traço à mão, em `points`: `"x y x y ..."`), `frame` (moldura) ou `comment` (um balão de comentário solto; a conversa são os comentários dele). `width` e `height` nulos querem dizer "do tamanho do texto"; `order` diz quem fica por cima; `size`, de 0 a 3, é o tamanho da letra ou a grossura do traço. As ligações (`links`) unem dois itens quaisquer, com `label`, `color`, `plain` (sem seta) e `bidirectional` (seta nas duas pontas). Apagar um item apaga só ele e as ligações dele.

**Mapas de antes do quadro:** eram uma árvore (`parentId`). `MapaMentalEmArvore` os converte ao ler, com o mesmo desenho, e o formato novo só é gravado na primeira mudança. Não há migration. As versões antigas do histórico passam pelo mesmo caminho.

**Extras de um item:** `note` (até 4000 caracteres), `link` (http, https ou o caminho de uma ficha ou documento no site) e `image` `{url, width, height}`. A imagem só entra pelo [upload](#uploads) de tipo `mindmap`; um endereço de fora responde 400. Ela fica no storage enquanto o mapa existir, porque o desfazer e as versões podem trazer o item de volta, e sai com o mapa ou com a campanha se nenhum outro mapa a usar.

**Comentários:** por item, até 1000 caracteres e 500 por mapa. Travado, o jogador só lê.

**Histórico:** o servidor guarda como o mapa estava a cada 5 minutos de edição e antes de apagar 5 itens ou mais de uma vez, até 40 versões por mapa (as mais antigas saem). Voltar para uma versão guarda antes o estado atual e segue para a mesa como uma edição comum.

**Edição junta:** a tela manda só os itens e campos que mudaram, e o servidor junta com o que está salvo (`ConteudoDoMapaMental`), com `SELECT ... FOR UPDATE` na linha. Itens diferentes não brigam; no mesmo campo do mesmo item, vale o último. Uma ligação que perdeu uma das pontas não entra. Limites: 1000 itens, 2000 ligações, 500 caracteres por texto e 12.000 por traço.

**Modelo:** tabela `campaign_mind_maps` (migration `MapasMentais`), FK cascade para `campaigns`, conteúdo em jsonb (até 1.200.000 caracteres) e `version`, que sobe a cada mudança. `campaign_mind_map_versions` e `campaign_mind_map_comments` (migration `HistoricoEComentariosDosMapasMentais`), FK cascade para o mapa.

**Tempo real:** `MindMapChanged` para o grupo da campanha. Na edição leva a mudança já aplicada e a versão; quem perdeu uma versão busca o mapa de novo. `action`: `created`, `updated`, `deleted`, `content` ou `comments`. O ponteiro de cada pessoa vai pelo hub (`MoveMindMapCursor` e `MindMapCursorMoved`), só para os outros, e não é guardado. Quem está com o mapa aberto também (`OpenMindMap`, `CloseMindMap` e `MindMapPresenceChanged`).

## Homebrew

As criações próprias do mestre para uma campanha, nos três sistemas (tabela `campaign_homebrew`, até 300 por campanha). Só o mestre cria, edita, libera, dá e apaga; o jogador lê as liberadas. A regra da mesa `homebrew` só liga a seção: a API não confere.

| Rota (`/api/campaigns/{id}/homebrew`) | O que faz |
| --- | --- |
| `GET` | A lista. O jogador só recebe as com `visible: true`. |
| `POST` | Cria com `{type, name, data}`. Nasce escondida. `type` depende do sistema: veja abaixo. |
| `PUT /{homebrewId}` | Troca `name` e `data`. |
| `PUT /{homebrewId}/visibility` | `{visible}`: libera para a mesa ou esconde. |
| `POST /{homebrewId}/give` | `{characterId, entries?}`: põe uma cópia, com `id` novo, na ficha e manda `CharacterUpdated`. `entries` são as partes que o front montou (`{list, data}`), só nas listas que `RegrasDoHomebrew.ListasDoSistema` permite; no Call of Cthulhu a API monta sozinha. Ocupação, espécie, antecedente, classe e subclasse respondem 409: quem escolhe é o jogador. |
| `DELETE /{homebrewId}` | Apaga da lista. |
| `POST /from-workshop` | `{items, saves}` (ids da [oficina](#oficina)): copia para a campanha as criações e as salvas do mestre que forem do sistema dela. Entram escondidas, as que já estão iguais na lista são puladas, e a seção Homebrew é ligada. Responde `{added, skipped}`. |

| Sistema | Tipos |
| --- | --- |
| Call of Cthulhu | `weapon`, `spell`, `skill`, `item`, `occupation` |
| D&D 2024 | `weapon`, `spell`, `item`, `feat`, `species`, `background`, `class`, `subclass` |
| Fabula Ultima | `weapon`, `armor`, `shield`, `accessory`, `spell`, `heroic`, `class` |

`data` (até 48 KB) é o que o mestre preencheu; os formatos estão no `homebrew.ts` de cada sistema (`web/src/features/fichas/sistemas/`) e, na classe do Fabula, em `fu/classes/proprias.ts`. Quem confere o conteúdo é o front. As fichas guardam cópias: editar ou apagar aqui não muda nenhuma. No D&D, magia, talento, espécie, antecedente, classe e subclasse vão para `data.homebrew` da ficha com um `slug` novo a cada vez que o mestre salva; no Fabula, a classe vai para `data.homebrewClasses`. A classe do D&D guarda também uma `key`, a mesma em todas as versões: é por ela que a subclasse própria acha a classe. Os poderes das duas são só texto.

A migration `HomebrewDosOutrosSistemas` trocou a regra `coc.homebrew` por `homebrew` e trouxe os antigos itens da campanha do D&D (`campaign_items`) como criações `item`, já liberadas.

**Tempo real:** `HomebrewChanged`. Enquanto a criação está escondida, só o mestre recebe.

## Oficina

As criações que cada pessoa faz fora das campanhas, nos três sistemas, com os mesmos tipos e o mesmo `data` do [Homebrew](#homebrew). Todas as rotas pedem conta.

| Rota (`/api/workshop`) | O que faz |
| --- | --- |
| `GET` | As minhas, públicas e privadas. |
| `POST` | Cria com `{system, type, name, data, public}`. Até 300 por pessoa. |
| `PUT /{id}` | Troca `name` e `data`. Quem salvou é avisado. |
| `PUT /{id}/visibility` | `{public}`. |
| `DELETE /{id}` | Apaga. As cópias de quem salvou continuam. |
| `GET /community` | As públicas de todo mundo, em páginas de 24: `{items, hasMore}`. Filtros opcionais: `system`, `type`, `search` (nome da criação ou do autor, sem ligar para acento), `friends=true` (só dos amigos), `sort=popular` (mais salvas; sem ele, mais novas) e `page` (de 1). |
| `GET /users/{nick}` | As públicas de uma pessoa. |
| `GET /link/{code}` | Uma criação pelo código do link, mesmo privada. |
| `POST /link/{code}/save` | Salva uma cópia. Até 500 por pessoa. |
| `GET /saves` | As que salvei, com o aviso de que o autor mudou ou apagou a original. |
| `PUT /saves/{id}/update` | Troca a cópia pela versão atual do autor. |
| `DELETE /saves/{id}` | Tira das salvas. |

- **Salvar é a única reação:** o contador da criação é o número de pessoas que a têm salva.
- **A cópia não muda sozinha:** editar avisa quem salvou (`workshop_item_updated`), uma vez só até a pessoa atualizar. Apagar não avisa.
- **Link:** o código não muda. Uma criação que volta a ser privada continua abrindo para quem tem o link.
- O perfil público traz `workshopCount`, o número de criações públicas.

**Modelo:** tabelas `workshop_items` e `workshop_saves` (migration `Oficina`), FK cascade para `users`. Apagar a criação mantém a cópia de quem salvou.

## Administração e denúncias

O administrador é uma conta com `users.is_admin = true`. A marca só muda no banco ([deploy](../docs/deploy.md#administrador)), nunca pelo site, e a API confere no banco a cada pedido (`[SoAdministrador]`): para as outras contas, `/api/admin` responde 403. O `GET /api/me` traz `isAdmin`, que o site usa só para mostrar a entrada. O administrador vê a criação denunciada, mesmo privada, e nada de campanhas, fichas ou conversas.

| Rota | O que faz |
| --- | --- |
| `POST /api/workshop/link/{código}/report` | `{reason, text}`: denuncia a criação de outra pessoa. `reason`: `copy`, `offensive`, `spam` ou `other`. Uma por pessoa e criação (409 na segunda e na própria criação). |
| `GET /api/moderation/{id}` | A decisão sobre uma criação minha, com o motivo, o comentário e a contestação. Só o autor abre. |
| `POST /api/moderation/{id}/appeal` | `{text}`: contesta, uma vez por decisão. |
| `GET /api/admin/reports` | As criações com denúncias abertas, com quem denunciou. |
| `POST /api/admin/reports/{itemId}/preview` | `{action, reason, comment}`: o e-mail que o autor receberia, sem mandar nada. |
| `POST /api/admin/reports/{itemId}/decision` | O mesmo corpo: `ignore` (ninguém é avisado), `warn` ou `remove`. Resolve todas as denúncias abertas da criação. |
| `GET /api/admin/decisions?page=` | As decisões resolvidas. Com `appealed=true`, as contestações esperando resposta. |
| `POST /api/admin/decisions/{id}/appeal-answer` | `{accepted, comment}`. Aceitar uma retirada devolve a criação. |
| `GET /api/admin/history?page=` | Tudo o que a administração fez. |

- **Fora do ar:** a criação some da Comunidade, do perfil e do link, e não volta a ser pública. Só o autor a vê, com `removalId` (o id da decisão). Quem salvou fica com a cópia.
- O autor nunca recebe quem denunciou, nem no site nem no e-mail.
### Contas, avisos gerais e visão geral

| Rota | O que faz |
| --- | --- |
| `GET /api/admin/overview` | Totais, pessoas ativas, crescimento por dia, uso por sistema, espaço e memória, último backup e erros recentes. |
| `GET /api/admin/accounts?search=&blocked=&page=` | As contas, por nome, nick ou e-mail. `blocked=true`: só as suspensas e banidas. |
| `POST /api/admin/accounts/{id}/block` | `{days, reason}`: `days` de 1 a 365 suspende; `null` bane. Uma suspensão pode virar outra ou virar banimento. 409 se já estiver banida ou for administradora. |
| `DELETE /api/admin/accounts/{id}/block` | Desfaz. As campanhas canceladas voltam, se ainda não foram apagadas. |
| `GET` e `POST /api/admin/announcements`, `PUT` e `DELETE /{id}` | `{title, text, publishAt}`: sem `publishAt`, publica agora. |
| `GET /api/announcements/pending`, `GET /{id}`, `POST /{id}/read` | O que cada pessoa vê, e o "Entendi". |
| `GET /api/campaigns/canceled` e `/{id}`, `POST /{id}/save` | O que o jogador ainda pode baixar, e `{homebrewIds}` para levar criações à oficina (`null` são todas). |

- **Bloqueio:** colunas `blocked_at`, `blocked_until` e `blocked_reason` de `users`. Login, Google e refresh respondem 403 com `code: "account_blocked"` e a explicação no `detail`; o token que a pessoa já tinha para de valer na hora, e as conexões dela são fechadas depois do evento `AccountBlocked`. A suspensão acaba sozinha. O e-mail continua na conta, então não dá para criar outra com ele.
- **Mestre suspenso:** as campanhas continuam, e os jogadores recebem um aviso, sem o motivo.
- **Mestre banido:** as campanhas ganham `canceled_at` e somem de todas as consultas (filtro global do EF). Cada jogador tem 30 dias para baixar as próprias fichas e os documentos que via, e para guardar cópias privadas das criações liberadas (`workshop_saves.from_campaign`). Depois, um job diário apaga tudo.
- **Avisos gerais:** aparecem uma vez para cada conta, por até 30 dias, e ficam no sininho. Os agendados saem por um job de um em um minuto. O evento `AnnouncementsChanged` mostra na hora para quem está no site.
- **Limites das barras:** `Uso__BancoMb` (500), `Uso__ImagensMb` (1024) e `Uso__MusicasMb` (6144). Disco e memória vêm do servidor.
- **Erros recentes:** os 20 últimos, em memória, sem valores (só o modelo da mensagem e o tipo da exceção). Somem quando a API reinicia.

- **Modelo:** tabelas `announcements` e `announcement_reads` (migration `AdministradorParte2`), `workshop_reports`, `moderation_decisions` (com a criação como estava na hora) e `admin_actions` (migration `Moderacao`).

## Conteúdo D&D (seed)

O conteúdo do D&D (SRD 5.2.1 como `2024` e SRD 5.1 como `legacy`) vem de arquivos JSON gerados fora do repositório, já traduzidos, e entra no banco na subida da API. A especificação completa (envelope, tipos, vocabulário de `effects`, validação) está em [`docs/conteudo-dnd/especificacao.md`](../docs/conteudo-dnd/especificacao.md), com o glossário e as decisões na mesma pasta. Os relatórios que vêm com os lotes (derivações e conferências feitas na geração) ficam em [`docs/conteudo-dnd/relatorios/`](../docs/conteudo-dnd/relatorios/), e não na pasta do seed. A leitura é pela [API de catálogo](#catálogo-api).

**Arquivos**

| Pasta                                  | O quê                                                                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seed/dnd/2024/*.json`                 | Registros do SRD 5.2.1 (`origin: "2024"`), um array por arquivo (ex.: `condicoes.json`)                                                           |
| `seed/dnd/legacy/*.json`               | Registros do SRD 5.1 (`origin: "legacy"`)                                                                                                         |
| `seed/dnd/_schemas/<tipo>.schema.json` | JSON Schema de cada tipo (seção 5 da especificação) e `common.schema.json` (envelope, `effects`, `grants`…). **Só documentação**: a carga não usa |

**Seed completo** (opção B, 11 lotes): 1.825 registros 2024 e 42 Legacy. O Legacy só traz o que não tem equivalente no 2024 e é jogado com as regras e o equipamento do 2024.

| Origem | Arquivo                                                                                                                                                                                         | Tipo                             | Registros     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ------------- |
| 2024   | `atributos`, `pericias`, `condicoes`, `tipos-de-dano`, `idiomas`, `propriedades-de-armas`, `maestrias`, `escolas-de-magia`, `tendencias`, `tipos-de-criatura`, `tamanhos`, `raridades`, `acoes` | referência (13 tipos)            | 145           |
| 2024   | `regras`                                                                                                                                                                                        | `rule`                           | 128           |
| 2024   | `tabelas`                                                                                                                                                                                       | `table`                          | 19            |
| 2024   | `equipamento`                                                                                                                                                                                   | `equipment`                      | 239           |
| 2024   | `especies` / `subespecies`                                                                                                                                                                      | `species` / `subspecies`         | 9 / 24        |
| 2024   | `antecedentes`                                                                                                                                                                                  | `background`                     | 4             |
| 2024   | `talentos`                                                                                                                                                                                      | `feat`                           | 17            |
| 2024   | `classes` / `subclasses` / `caracteristicas`                                                                                                                                                    | `class` / `subclass` / `feature` | 12 / 12 / 270 |
| 2024   | `magias`                                                                                                                                                                                        | `spell`                          | 339           |
| 2024   | `itens-magicos`                                                                                                                                                                                 | `magicItem`                      | 277           |
| 2024   | `monstros`                                                                                                                                                                                      | `monster`                        | 330           |
| legacy | `racas` / `subracas`                                                                                                                                                                            | `species` / `subspecies`         | 4 / 2         |
| legacy | `equipamento`                                                                                                                                                                                   | `equipment`                      | 26            |
| legacy | `itens-magicos`                                                                                                                                                                                 | `magicItem`                      | 1             |
| legacy | `monstros`                                                                                                                                                                                      | `monster`                        | 9             |

O `RPGuild.Api.csproj` copia `seed/dnd/{2024,legacy}` para o output do build e do publish (`<app>/seed/dnd`), e o `Dockerfile` copia a pasta para a imagem (`/app/seed/dnd`).

**Tabela** `system_content` (`id`, `system_id` FK para `game_systems`, `tipo`, `slug`, `nome`, `origem`, `dados` JSONB, `versao`), com índice único `(system_id, tipo, slug, origem)`. Migration `AddConteudoDoSistema`. Cada registro do arquivo vira uma linha: `system` → `system_id` (pelo slug do sistema; o Legacy também é `dnd2024`), `type` → `tipo`, `slug`, `name` → `nome`, `origin` → `origem`, `version` → `versao` e `data` → `dados`, inteiro e sem mudança.

**Configuração**

| Chave                  | Para quê                                                                       | Padrão                                                                     |
| ---------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `ConteudoDnd:Carregar` | Carrega o seed na subida                                                       | `true`; `false` no ambiente Testing (a `RPGuildApiFactory` também desliga) |
| `ConteudoDnd:Pasta`    | Pasta com `2024/` e `legacy/`. Relativa ao diretório da aplicação, ou absoluta | `seed/dnd` (vale no `dotnet run` e no Docker)                              |

**Carga** (`CargaDoSeed`, na subida, depois das migrations quando `Database:MigrateOnStartup` está ligado)

1. Se a tabela ainda não existe (migration não aplicada), registra um aviso e segue.
2. Lê os arquivos e roda o validador (`ValidadorDoSeed`). **Qualquer erro: nada é gravado**, e o log traz a lista com arquivo, slug e problema.
3. Grava tudo numa transação só, sob `pg_advisory_xact_lock`: duas instâncias que subam juntas não carregam ao mesmo tempo; a segunda espera e acha tudo gravado.
4. **Regra de versão**, por (sistema, tipo, slug, origem):
   - não existe no banco: insere (`ON CONFLICT DO NOTHING`: se outra escrita gravou a mesma chave antes, conta como já existente, sem 23505 nem 500);
   - `version` do arquivo maior que a do banco: atualiza `nome`, `dados` e `versao`;
   - mesma `version` e mesmo conteúdo (nome e `data`, comparados como JSON): igual, nada muda;
   - mesma `version` e conteúdo diferente: **não grava** e avisa. Para mudar um registro, suba a `version` dele no arquivo;
   - `version` do arquivo menor que a do banco: não grava e avisa;
   - **nunca apaga**: o que está no banco e sumiu dos arquivos só gera aviso.
5. **A API sempre sobe**: erro de validação, de leitura ou de banco vai para o log, e a API continua.

**Validação** (seção 8 da especificação)

- Envelope completo (`system`, `type`, `slug`, `name`, `origin`, `version` ≥ 1, `data` objeto); `system` existe em `game_systems`; `type` é um dos tipos da seção 5; `slug` só com `a-z`, `0-9` e hífens entre as palavras; `origin` igual à pasta do arquivo.
- `data.originalName`, `data.description` e `data.source` presentes.
- `slug` e `data.key` únicos por (tipo, origem). Na característica (`feature`), a `key` é a do conceito (`ExtraAttack`, `Spellcasting`…) e se repete entre classes: ela é única por dono (`owner.class`, `owner.subclass`, `owner.level`).
- Referências: todo slug referenciado existe na mesma origem (ou na indicada no `origin` da referência, como em `grants.spells`). Os campos de referência de cada tipo estão no `ValidadorDoSeed` (ex.: `includes` da condição, `classes` da magia, `progression[].features` da classe, `grants.languages`). Em `grants.weapons`, valem também as categorias `simple`, `martial`, `martialLight` (Monge) e `martialFinesseOrLight` (Ladino).
- **Referências do Legacy** (opção B): com `origin` na referência, vale a origem indicada; sem `origin`, o slug é procurado no Legacy e, se não existir lá, no 2024 (ex.: armas e ferramentas das raças legacy). Só é erro se não existir em nenhuma das duas.
- Todo `effects[].target` e `effects[].mode`, em qualquer nível de `data`, dentro do vocabulário da seção 4.1.
- Contagens da tabela da seção 8, para os tipos presentes nos arquivos (no 2024, também magias por nível e talentos por categoria). No Legacy vale a coluna da opção B (espécies 4, subespécies 2, monstros 9, itens mágicos 1, equipamento 26); tipo fora dela conta como 0. Contagem diferente é erro.

**Log** (categoria `RPGuild.Application.Conteudo.CargaDoSeed`, sempre com o prefixo "Conteúdo D&D:")

| Nível       | Mensagem                                                                                       |
| ----------- | ---------------------------------------------------------------------------------------------- |
| Information | `seed carregado de <pasta>: N inseridos, N atualizados, N iguais, N avisos.`                   |
| Warning     | `conteúdo mudou sem subir a version em <tipo> <slug> (<origem>); não gravado.`                 |
| Warning     | `version do arquivo (X) menor que a do banco (Y) em <tipo> <slug> (<origem>); não gravado.`    |
| Warning     | `<tipo> <slug> (<origem>) está no banco, mas sumiu dos arquivos; mantido.`                     |
| Warning     | `a tabela system_content ainda não existe (migration pendente?); seed não carregado.`          |
| Error       | `seed com N erro(s); nada foi gravado.` e uma linha por erro: `<arquivo> › <slug>: <problema>` |
| Error       | `a carga do seed falhou e nada foi gravado.` (exceção, ex.: banco fora)                        |

**Testes:** a carga não roda nos testes de integração (`ConteudoDnd:Carregar=false`), e o Respawn não limpa `system_content`.

**Atribuição (CC-BY 4.0).** O conteúdo do seed vem do SRD e precisa desta atribuição, em inglês e exatamente assim, na página de créditos:

> This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

> This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

### Catálogo (API)

Qualquer usuário autenticado lê (o conteúdo é SRD, público; sem checar campanha). 401 sem token. Regras no `CatalogoService`, consultas no `CatalogoRepository`, controller `SystemContentController`.

| Endpoint                                                       | Entrada                                                                                              | Saída                                                                  |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `GET /api/systems/{systemSlug}/content`                        | query: `type` (obrigatório), `origin?` (`2024` \| `legacy`; sem ele, as duas), `q?`, filtros do tipo | 200 `[item leve]` · 304 · 400 · 404                                    |
| `GET /api/systems/{systemSlug}/content/{type}/{origin}/{slug}` | —                                                                                                    | 200 `{type, slug, origin, name, version, data}` · 304 · 400 · 404      |
| `POST /api/systems/{systemSlug}/content/batch`                 | `{refs: [{type, slug, origin}]}` (até **500**)                                                       | 200 `{items: [registro completo], notFound: [refs]}` · 304 · 400 · 404 |

**Listagem:** sem paginação, um tipo por chamada, ordenada pelo nome sem acento (`lower(unaccent(nome))`, depois origem e slug). Item leve: `type`, `slug`, `origin`, `name`, `originalName`, `version`, `summary` (`data.summary` ou null) e os campos de filtro do tipo (abaixo). Tamanho aproximado: spell 91 KB (339), monster 73 KB (339), magicItem 60 KB (278), equipment 54 KB (265), sem compressão.

**Busca** (`q`, mín. 2 caracteres): no nome em PT e em `data.originalName`, sem acento e sem diferenciar maiúsculas (extensão `unaccent` do Postgres, criada pela migration `AddExtensaoUnaccent`). `%` e `_` contam como texto.

**Filtros** (lidos de `data`; filtro de outro tipo é 400):

| Tipo        | Filtro                     | Campo                                                                                                             | Volta no item                     |
| ----------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `spell`     | `level`, `school`, `class` | `level`, `school`, `classes` (o slug da classe está na lista)                                                     | `level`, `school`, `classes`      |
| `equipment` | `kind`                     | `kind`                                                                                                            | `kind`                            |
| `magicItem` | `rarity`                   | `rarity`: o texto, ou uma das variantes de `byVariant`; `rarity=varies` acha os `"varies"` e todos os `byVariant` | `rarity` (texto ou `{byVariant}`) |
| `monster`   | `cr`, `creatureType`       | `cr` (texto: `"1/4"`, `"17"`), `creatureType`                                                                     | `cr`, `creatureType`              |
| `feat`      | `category`                 | `category`                                                                                                        | `category`                        |
| `feature`   | `class`                    | `owner.class` (a classe dona; as características de subclasse também)                                             | `ownerClass`                      |

**Lote:** referências repetidas contam uma vez; `items` vêm na ordem das refs e `notFound` traz as que não existem. É só leitura: POST só por causa do corpo.

**Erros** (ProblemDetails): sistema inexistente → 404; `type` ou `origin` inválidos, filtro que não é do tipo, `q` com menos de 2 caracteres, lote sem `refs` ou com mais de 500 → 400; registro inexistente no detalhe → 404.

**Cache (ETag):** as três respostas têm `ETag` e `Cache-Control: private, no-cache` (o navegador guarda e revalida sempre). Com `If-None-Match` igual (também `W/` e `*`), 304 sem corpo. A ETag sai dos hashes do conteúdo de cada (tipo, origem) (`md5` de slug, versão, nome e `data`), calculados no banco na primeira consulta e guardados em memória (`VersoesDoCatalogo`); a carga do seed limpa esse cache. Listagem: hashes do tipo nas origens pedidas; detalhe: hash do grupo + slug; lote: as refs + os hashes dos grupos delas. Como o conteúdo só muda em deploy, várias instâncias calculam a mesma ETag.

## Notificações

Um serviço central, o `Notificador` (`INotificador.NotificarAsync(userId, aviso, emailDestino?)`), decide os canais de cada tipo, grava o sininho e manda o e-mail. Contas, Taberna e Campanhas só chamam esse serviço; ninguém mais manda e-mail direto.

- Cada tipo é um record (`Aviso`): `BoasVindas`, `RedefinicaoDeSenha(link)`, `SenhaAlterada`, `EmailAlterado(newEmail)`, `ConfirmacaoDeEmail(link)`, `ContaExcluida`, `AmizadeRecebida(...)`, `AmizadeAceita(...)`, `AmizadeRecusada(...)`, `ConviteRecebido(...)`, `ConviteAceito(...)`, `ConviteRecusado(...)`, `ConviteCancelado(...)`, `JogadorEntrou(...)`, `SaidaSolicitada(...)`, `SaidaRespondida(...)`, `RemovidoDaCampanha(...)`, `CampanhaEditada(...)`, `CampanhaExcluida(...)` e os da agenda: `ConvidadoParaSessao`, `SessaoAlterada`, `SessaoCancelada`, `RemovidoDaSessao`, `RespostaDeSessao`, `ConflitoDeHorario`, `LembreteDe24h` e `LembreteDe1h`, e os de documentos: `DocumentoPublicado`, `DocumentoEditado` e `DocumentoCompartilhado`.
- O `emailDestino` é para quando o e-mail não vai para o endereço atual do usuário: o antigo no nº 4 e o novo na confirmação.
- `NotificarSemContaAsync(aviso, nome, email)` é para quem não tem mais conta: manda só o e-mail (se a matriz manda), com o nome e o endereço guardados antes. Usado na exclusão da conta.

**Matriz** (`MatrizDeNotificacoes`, o único lugar com os canais):

| Tipo                      | Nº  | Sininho | E-mail     | Para quem                                                                  | `data`                                                                                                                                                                                              |
| ------------------------- | --- | ------- | ---------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `welcome`                 | 1   | sim     | fila       | o próprio usuário                                                          | `{}`                                                                                                                                                                                                |
| `password_reset`          | 2   | —       | **direto** | o próprio usuário                                                          | —                                                                                                                                                                                                   |
| `password_changed`        | 3   | —       | fila       | o próprio usuário                                                          | —                                                                                                                                                                                                   |
| `email_changed`           | 4   | —       | fila       | o e-mail **antigo**                                                        | —                                                                                                                                                                                                   |
| `email_confirmation`      | —   | —       | **direto** | o e-mail novo                                                              | —                                                                                                                                                                                                   |
| `account_deleted`         | —   | —       | fila       | o endereço que a conta tinha, depois de excluída                           | —                                                                                                                                                                                                   |
| `friend_request_received` | 5   | sim     | fila       | destinatário do pedido                                                     | `{friendRequestId, fromUserId, fromName, fromNick}`                                                                                                                                                 |
| `friend_request_accepted` | 6   | sim     | —          | quem enviou o pedido                                                       | `{userId, name, nick}`                                                                                                                                                                              |
| `friend_request_declined` | 7   | sim     | —          | quem enviou o pedido                                                       | `{userId, name, nick}`                                                                                                                                                                              |
| `invite_received`         | 9   | sim     | fila       | o convidado                                                                | `{inviteId, campaignId, campaignName, gmName, gmNick}`                                                                                                                                              |
| `invite_accepted`         | 10  | sim     | —          | o mestre                                                                   | `{inviteId, campaignId, campaignName, userId, name, nick}`                                                                                                                                          |
| `invite_declined`         | 11  | sim     | —          | o mestre                                                                   | `{inviteId, campaignId, campaignName, userId, name, nick}`                                                                                                                                          |
| `invite_canceled`         | 12  | sim     | —          | o convidado (cancelado pelo mestre, amizade desfeita ou campanha excluída) | `{campaignId, campaignName}`                                                                                                                                                                        |
| `player_joined`           | 13  | sim     | fila       | os outros jogadores                                                        | `{campaignId, campaignName, userId, name, nick}`                                                                                                                                                    |
| `leave_requested`         | 14  | sim     | fila       | o mestre                                                                   | `{leaveRequestId, campaignId, campaignName, userId, name, nick, message}`                                                                                                                           |
| `leave_request_answered`  | 15  | sim     | fila       | o jogador do pedido                                                        | `{leaveRequestId, campaignId, campaignName, result: "approved" \| "declined", reason}` (`reason` só na recusa, e pode ser null)                                                                     |
| `removed_from_campaign`   | 16  | sim     | fila       | o jogador removido sem pedido                                              | `{campaignId, campaignName, gmName}`                                                                                                                                                                |
| `campaign_updated`        | 17  | sim     | —          | os jogadores (não o mestre)                                                | `{campaignId, campaignName}`                                                                                                                                                                        |
| `campaign_deleted`        | 18  | sim     | fila       | os jogadores (não o mestre)                                                | `{campaignName, gmName}`                                                                                                                                                                            |
| `session_invite`          | 19  | sim     | fila       | o convidado                                                                | `{sessionId, title, campaignId, campaignName, gmName, gmNick, start, durationMin}`                                                                                                                  |
| `session_updated`         | 20  | sim     | fila       | os convidados                                                              | `{sessionId, title, campaignId, campaignName, start, durationMin}`                                                                                                                                  |
| `session_canceled`        | 21  | sim     | fila       | os convidados                                                              | `{sessionId, title, campaignId, campaignName, start, durationMin}`                                                                                                                                  |
| `session_uninvited`       | 22  | sim     | fila       | quem saiu da lista                                                         | `{sessionId, title, campaignId, campaignName, start, durationMin}`                                                                                                                                  |
| `session_response`        | 23  | sim     | fila       | o mestre                                                                   | `{sessionId, title, campaignId, campaignName, start, durationMin, userId, name, nick, status, reason}`                                                                                              |
| `session_reminder_24h`    | 24  | —       | fila       | convidados com vou/talvez                                                  | —                                                                                                                                                                                                   |
| `session_reminder_1h`     | 25  | —       | fila       | convidados com vou/talvez                                                  | —                                                                                                                                                                                                   |
| `document_published`      | 28  | sim     | —          | os membros, menos o autor                                                  | `{documentId, title, campaignId, campaignName, name, nick}` (`name` e `nick` do autor)                                                                                                              |
| `document_updated`        | 29  | sim     | —          | os membros, menos o autor                                                  | `{documentId, title, campaignId, campaignName, name, nick}`                                                                                                                                         |
| `document_shared`         | —   | sim     | —          | o jogador que o dono acabou de escolher para ver um documento privado      | `{documentId, title, campaignId, campaignName, name, nick}`                                                                                                                                         |
| `workshop_item_updated`   | —   | sim     | —          | quem salvou a criação da oficina que o autor mudou                         | `{title, name, nick}` (`name` e `nick` do autor) |
| `workshop_item_reported`  | —   | sim     | —          | os administradores                                                         | `{title}` |
| `workshop_item_moderated` | —   | sim     | sim        | o autor da criação advertida ou tirada do ar                               | `{decisionId, title, action, reason}` |
| `moderation_appeal_received` | — | sim    | —          | os administradores                                                         | `{title}` |
| `moderation_appeal_answered` | — | sim    | sim        | o autor que contestou                                                      | `{decisionId, title, action, accepted}` |
| `account_blocked`         | —   | —       | sim        | a pessoa suspensa ou banida                                                | — |
| `account_unblocked`       | —   | —       | sim        | a pessoa, quando o bloqueio é desfeito                                     | — |
| `campaign_gm_suspended`   | —   | sim     | —          | os jogadores do mestre suspenso                                            | `{campaignId, campaignName, gmName, until}` |
| `campaign_canceled`       | —   | sim     | sim        | os jogadores do mestre banido                                              | `{campaignId, campaignName, gmName, deadline}` |
| `campaign_restored`       | —   | sim     | sim        | os jogadores, quando o banimento é desfeito                                | `{campaignId, campaignName}` |
| `announcement`            | —   | sim     | —          | todas as contas                                                            | `{announcementId, title}` |
| `session_conflict`        | 26  | sim     | —          | o próprio usuário                                                          | `{sessionId, title, campaignId, campaignName, start, durationMin, conflictWithId, conflictWithTitle, conflictWithCampaignId, conflictWithCampaignName, conflictWithStart, conflictWithDurationMin}` |

- O amigo removido (nº 8) não tem tipo: ninguém é avisado.
- O front monta o texto: a API guarda e devolve só `type` e `data`. Os `data` levam os ids e os nomes **de quando a notificação foi criada** (não são atualizados se a pessoa mudar o nome ou o nick).
- Tabela `notifications`: `id`, `user_id` (FK para `users`, cascade), `tipo`, `dados` (JSONB), `lida_em`, `created_at`. Índice `(user_id, created_at desc, id)`.

**Endpoints** (todos com Bearer, 401 sem token; cada usuário só vê as dele, e a de outro usuário dá 404, sem revelar que existe):

| Endpoint                                        | Saída                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GET /api/notifications?unread=&cursor=&limit=` | 200 `{items: [{id, type, data, isRead, createdAt}], nextCursor}` · 400 cursor ou limite inválido |
| `GET /api/notifications/unread-count`           | 200 `{total}`                                                                                    |
| `POST /api/notifications/{id}/read`             | 204 (idempotente) · 404                                                                          |
| `POST /api/notifications/read-all`              | 204                                                                                              |
| `DELETE /api/notifications/{id}`                | 204 · 404                                                                                        |

**Paginação** (`GET /api/notifications`)

1. As mais novas primeiro: `created_at` decrescente, com desempate pelo `id`, na mesma ordem do índice.
2. `limit`: padrão 20, máximo 50 (acima de 50 vira 50). Menor que 1 ou não numérico dá 400.
3. O cursor é opaco: `Base64Url("{ticks do created_at}:{id}")` do último item da página (`CursorDeNotificacoes`). A próxima página vem com `?cursor=<nextCursor>`.
4. É paginação por chave (o que vem depois de `created_at`/`id`), então notificações novas chegando no topo não fazem a página seguinte repetir nem pular itens.
5. `nextCursor` vem null na última página. Cursor que não decodifica dá 400.
6. `unread=true` filtra na consulta (`lida_em` nulo).

Nos testes, `NotificacoesDeTeste` grava notificações direto no banco, com o `created_at` controlável (`CriarNotificacaoAsync`), e lê as do usuário (`NotificacoesNoBancoAsync`).

## Conversas

Mensagens privadas entre amigos (1 a 1), em grupo e no chat de cada campanha, em `/api/conversations`. Tudo exige login. **Só quem participa lê:** para qualquer outra pessoa a conversa não existe (404), nas rotas e no tempo real.

| Rota                                              | O que faz                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `GET /`                                           | as conversas da pessoa, com a última mensagem e o total de não lidas                                   |
| `GET /{id}`                                       | uma conversa                                                                                           |
| `GET /campaigns/{campaignId}`                     | o chat da campanha, mesmo ainda sem mensagens; 404 com ele desligado                                   |
| `POST /direct` `{userId}`                         | abre a conversa com um amigo, ou devolve a que já existe                                               |
| `POST /groups`                                    | cria o grupo, com nome e amigos de quem cria                                                           |
| `PUT /{id}` · `DELETE /{id}`                      | renomeia e exclui o grupo (só o dono)                                                                  |
| `POST /{id}/members` · `DELETE /{id}/members/{userId}` | o dono põe amigos dele e tira gente; qualquer um tira a si mesmo (sair)                           |
| `GET /{id}/messages`                              | as mensagens, da mais nova para a mais antiga, por cursor (30 por página, até 50)                      |
| `POST /{id}/messages` `{text, image?}`            | envia texto (até 2000 caracteres), uma foto ou os dois                                                 |
| `DELETE /{id}/messages/{messageId}`               | apaga para todos a própria mensagem: o texto e a foto somem e fica o aviso de mensagem apagada         |
| `POST /{id}/read`                                 | marca como lida até uma mensagem                                                                       |
| `PUT /{id}/messages/{messageId}` `{text}`         | edita o texto da própria mensagem, sem prazo; a resposta traz `editedAt`                               |
| `PUT /{id}/messages/{messageId}/reaction` `{emoji}` | reage, troca a reação ou tira (`null`); uma por pessoa                                               |
| `PUT /{id}/messages/{messageId}/pin` `{pinned}`   | fixa ou solta; quem pode escrever pode fixar, até 20 por conversa                                      |
| `PUT /{id}/messages/{messageId}/vote` `{option, answer}` | responde uma data da votação: `yes`, `maybe`, `no` ou `null`; 409 com ela encerrada             |
| `PUT /{id}/messages/{messageId}/poll` `{closed}`  | encerra ou reabre a votação (quem abriu ou o mestre)                                                   |
| `GET /{id}/messages/pinned`                       | as fixadas                                                                                             |
| `GET /{id}/messages/search?search=&cursor=`       | busca no texto, sem diferenciar acento nem maiúscula                                                   |
| `GET /{id}/cards`                                 | as rolagens, fichas e documentos que a pessoa pode mandar ali                                          |
| `PUT /{id}/image` `{path}`                        | põe ou tira (`null`) a foto do grupo (só o dono)                                                       |
| `PUT /{id}/mute` `{muted}`                        | silencia a conversa para quem pediu                                                                    |

- **Amizade:** no 1 a 1, só amigos escrevem. Se a amizade acabar, o histórico continua legível e o envio é recusado; refeita a amizade, a mesma conversa volta. No grupo, a amizade só conta para pôr alguém.
- **Grupo:** até 20 pessoas e nome de até 60 caracteres. Quem entra só vê as mensagens dali em diante. Se o dono sai, passa a ser quem está há mais tempo; quando sai o último, o grupo é apagado. Criar, renomear, entrar, sair e ser tirado viram mensagens do sistema.
- **Chat da campanha** (`type: "campaign"`, com `campaignId` e o nome da campanha): uma conversa por campanha, criada com ela. Participam o mestre e os jogadores: a entrada e a saída são gravadas junto com as da campanha (`CampanhaRepository` e `SaidaRepository`), e ninguém administra pelas rotas de grupo (404). Quem entra lê tudo desde o começo, sem contar como não lido. Só vai para a lista depois da primeira mensagem. A regra da mesa `chatOff` em `optionalRules` desliga: some da lista e o envio dá 403, mas as mensagens ficam. Excluir a campanha apaga o chat.
- **Foto:** `image` é `{path, width, height}`, com o `path` do [upload](#uploads) de tipo `message` feito por quem envia (outro responde 400); na resposta, `{url, width, height}`. O navegador reduz a foto antes de subir (a API nunca vê o arquivo; no Storage o limite é o do bucket). A foto sai do Storage com a mensagem apagada, o grupo, a campanha, a limpeza de 1 ano ou a conta, se nenhuma outra mensagem a usar (`FotosDasConversas`; falha só vai para o log). O bucket é público: quem tiver o endereço de uma foto consegue abri-la, mesmo fora da conversa.
- **Resposta:** `replyToId` no envio; a mensagem traz `replyTo` com o autor e o trecho. Quem entrou no grupo depois da mensagem citada não vê o trecho, nem pelo tempo real.
- **Menção:** `mentions` lista quem foi citado com @nick e participa da conversa. Gera `conversation_mention` no sininho e no aparelho, mesmo com a conversa silenciada.
- **Silenciada** (`isMuted`): sem som, sininho nem push. As não lidas continuam contando na lista.
- **Cartão:** `card` manda uma rolagem da própria pessoa (cópia do resultado), uma ficha (a própria; o mestre, qualquer uma da campanha) ou um documento (o próprio ou um público). Só quando todos da conversa estão na campanha do item. O cartão **não dá acesso**: cada pessoa abre só o que já podia abrir (`canOpen`).
- **Votação do melhor dia:** `poll: {dates}` no envio, só no chat da campanha, com 2 a 14 datas distintas, no futuro e até 1 ano à frente. A mensagem traz `poll: {options: [{startsAt, votes}], closedAt}`; só contam os votos de quem ainda está na campanha.
- **Foto do grupo:** [upload](#uploads) de tipo `group`; na conversa, `imageUrl`.
- **Limite:** 15 mensagens a cada 10 s por pessoa em cada conversa; acima disso, 429.
- **Guarda de 1 ano:** o job `limpeza-de-mensagens` apaga as mais antigas (veja [Jobs](#jobs-hangfire)).
- **Exclusão da conta:** as conversas 1 a 1 da pessoa são apagadas, e ela sai dos grupos pela mesma regra do dono.
- O texto das mensagens nunca vai para o log, e elas não geram e-mail. Não há criptografia de ponta a ponta.

**Avisos de mensagem nova** (`AvisosDeMensagem`): 3 s depois do envio, quem ainda não leu é avisado; quem está com a conversa aberta já leu e não recebe nada. Numa rajada, só a última mensagem avisa.

- **Sininho:** `conversation_message`, com `{conversationId, groupName, userId, name, nick}`. Um por conversa até a pessoa ler; ler a conversa, sair do grupo ou excluí-lo marca o aviso como lido. A menção com @ usa `conversation_mention`, com os mesmos dados.
- **Aparelho (Web Push):** para cada navegador em que a pessoa ligou, com quem escreveu e o começo do texto (até 140 caracteres), cifrado para só o aparelho ler. Rotas em `/api/push`: `GET /key` (a chave pública), `PUT /subscription` `{endpoint, p256dh, auth}` e `DELETE /subscription` `{endpoint}`. Só são aceitos endereços dos serviços do Google, da Apple, da Mozilla e da Microsoft; até 10 aparelhos por pessoa. A assinatura que o serviço diz não existir mais é apagada, e trocar a senha ou o e-mail apaga todas (o aparelho em uso liga de novo sozinho na próxima visita).
- **Chaves:** o par VAPID sai da `Jwt:Key` (HKDF), então não há variável nova no `.env`.
- **Fila:** na memória (`FilaDeAvisosDeMensagem`), sem gravar jobs no banco. Se a API reiniciar, os avisos dos últimos segundos se perdem, e a mensagem continua como não lida.

**Tempo real:** eventos do `NotificationHub`, só para quem participa: `ConversationMessage` `{conversationId, message}`, `ConversationMessageChanged` `{conversationId, message}` (edição, reação, fixar e voto), `ConversationMessageDeleted` `{conversationId, messageId}`, `ConversationRead` `{conversationId, userId, readUntil}`, `ConversationTyping` `{conversationId, userId}` e `ConversationChanged` `{conversationId, action: "created" | "updated" | "deleted"}` (`deleted` também para quem saiu ou foi tirado). A emissão fica no `EventosDasConversas`, com a porta `IConversasTempoReal`; falha ao empurrar só vira log.

## Chamada de voz

A voz vai direto de um navegador para o outro (WebRTC, até 8 pessoas). A API guarda quem está na chamada, leva os recados que montam a conexão e avisa o grupo. Só membros da campanha entram. Fica tudo na memória (`SalasDeVoz`): nada vai para o banco e, se a API reinicia, os navegadores entram de novo sozinhos.

`GET /api/campaigns/{id}/call` (membros) → `{campaignId, participants}`. Cada participante: `{userId, name, nick, avatarUrl, peerId, muted, deafened, joinedAt}`.

**Métodos do `NotificationHub`** (é o hub que fica ligado no site inteiro):

- `JoinCall(campaignId, peerId, muted, deafened, resuming)` → `{error, participants, iceServers}`, com `error` nulo, `not_found`, `full`, `moved` ou `invalid`. O `peerId` é sorteado pelo navegador a cada entrada; ao reconectar, ele manda o mesmo com `resuming: true`.
- `LeaveCall()`, `SetCallMuted(muted, deafened)` e `SignalCall(toPeerId, data)` (até 20.000 caracteres, só para quem está na mesma chamada; a API não lê o conteúdo).

**Eventos:** `CallChanged` `{campaignId, participants}` (todos os membros da campanha), `CallSignal` `{campaignId, from, data}` (o destinatário) e `CallEnded` `{campaignId, reason}`, com `moved` (entrou por outra aba), `removed` (saiu da campanha) ou `closed` (campanha excluída).

- Cada pessoa fica numa chamada só, de uma aba só: vale a última.
- Quem perde a conexão com a API continua na chamada por 25 s (a conexão é trocada a cada renovação do token).
- **Aviso:** quem abre a chamada avisa os outros membros com `call_started` (sininho e aparelho), 3 s depois e no máximo uma vez a cada 10 minutos por campanha. O aviso some quando a chamada acaba.
- **Servidor de passagem:** com `Turn:Host` e `Turn:Secret`, o `iceServers` traz também o `coturn`, com uma senha que vale 12 horas. Como ligar: `docs/deploy.md`, seção Chamada de voz.

## Tempo real

SignalR (sem backplane: a API roda numa VM só). São dois hubs, os dois com `[Authorize]` e a mesma autenticação:

- `NotificationHub`, em **`/hubs/notifications`**: o sininho. O hub empurra os eventos do sininho e das conversas para o usuário. O cliente chama o `Typing(conversationId)` (veja [Conversas](#conversas)) e os métodos da [chamada de voz](#chamada-de-voz).
- `CampaignHub`, em **`/hubs/campaign`**: o que muda numa campanha aberta. Veja [CampaignHub](#campaignhub).

**Autenticação**

- É o mesmo JWT da API. No navegador, o WebSocket não manda header, então o token vai na query: `/hubs/notifications?access_token=<token>` ou `/hubs/campaign?access_token=<token>` (no `@microsoft/signalr`, use o `accessTokenFactory`).
- A query `access_token` **só vale em caminhos que começam com `/hubs`** (`JwtBearerEvents.OnMessageReceived`). Num endpoint REST ela é ignorada, e sem header dá 401.
- Token ausente, inválido ou expirado: a conexão é recusada (401 no negotiate).
- O token não vai para o log. O único log que imprime a URL com a query é o de início e fim de requisição (`Microsoft.AspNetCore.Hosting.Diagnostics`). O `Program` trava esse log em `Warning`, mesmo que a configuração suba `Microsoft.AspNetCore` para Information.
- **O front precisa reconectar com um token novo depois do refresh:** o access token vale 15 min, e a conexão aberta não troca de token sozinha.

**Destino:** `Clients.User(userId)`, com o `UsuarioPeloSub` (`IUserIdProvider`) lendo a claim `sub`. Todas as conexões do usuário recebem: várias abas e vários aparelhos.

**Eventos** (payload em camelCase; saem só **depois** de gravar no banco):

| Evento                 | Quando                                                 | Payload                                                                                    |
| ---------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `NotificationCreated`  | o serviço central grava uma notificação no sininho     | o item no mesmo formato do `GET /api/notifications`: `{id, type, data, isRead, createdAt}` |
| `UnreadCount`          | depois de criar, ler, ler todas ou apagar              | `{total}` (recontado no banco)                                                             |
| `NotificationRead`     | `POST /api/notifications/{id}/read` que mudou o estado | `{id}`                                                                                     |
| `NotificationsReadAll` | `POST /api/notifications/read-all`                     | `{}`                                                                                       |
| `AccountBlocked`       | a conta foi suspensa ou banida                         | `{message}`                                                                                |
| `AnnouncementsChanged` | um aviso geral foi publicado, mudou ou saiu do ar      | `{}`                                                                                       |
| `NotificationDeleted`  | `DELETE /api/notifications/{id}`                       | `{id}`                                                                                     |

- Ler de novo uma notificação já lida não manda nada: nem `NotificationRead` nem `UnreadCount`.
- Ação na notificação de outro usuário (404) não manda nada para ninguém.
- A emissão fica num lugar só, o `EventosDoSininho` (Application), usado pelo `Notificador` e pelo `NotificacoesService`. A porta é a `INotificacoesTempoReal`, implementada na Api por `HubNotificacoesTempoReal` (`IHubContext<NotificationHub>`).
- **Falha ao empurrar não quebra a requisição:** o `EventosDoSininho` loga um Warning (só o nome do evento, sem dados pessoais) e segue. O que foi gravado aparece no `GET`.
- CORS: os hubs usam a mesma policy `Front`, com credenciais.

### CampaignHub

**O front entra no grupo ao abrir a campanha e sai ao fechar.** Sem `JoinCampaign`, a conexão não recebe nada da campanha.

| Método (o cliente chama)    | O que faz                                                                                                                                                                                                                                                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JoinCampaign(campaignId)`  | Só o mestre ou um jogador, conferido a cada chamada. Põe a conexão no grupo `campaign:{id}` e, se for o mestre, também no `campaign:{id}:mestre`. Quem não participa, ou campanha inexistente, recebe `HubException` com a mensagem genérica "Campanha não encontrada" (não revela que a campanha existe). |
| `LeaveCampaign(campaignId)` | Tira a conexão dos dois grupos. Não dá erro se ela não estava neles.                                                                                                                                                                                                                                       |
| `OpenTray(campaignId)`      | Abre a bandeja: a mesma checagem do `JoinCampaign` (e a mesma `HubException`), e a conexão entra no grupo `campaign:{id}:bandeja`. Se era a primeira conexão do usuário com a bandeja aberta, sai o `TrayPresenceChanged`.                                                                                 |
| `CloseTray(campaignId)`     | Tira a conexão do grupo da bandeja. Não dá erro se ela não estava nele. Se era a última conexão do usuário com a bandeja aberta, sai o `TrayPresenceChanged`.                                                                                                                                              |
| `MoveMindMapCursor(campaignId, mindMapId, x, y)` | Conta aos outros onde está o ponteiro no mapa mental (`x` e `y` nulos: saiu). Só vale para a conexão que já fez o `JoinCampaign`; das outras, é ignorado. |
| `OpenMindMap(campaignId, mindMapId)` | Conta que esta conexão está com o mapa mental aberto (um por conexão) e manda o `MindMapPresenceChanged`. Só vale depois do `JoinCampaign`, como o `MoveMindMapCursor`. |
| `CloseMindMap()` | Conta que ela fechou o mapa. Não dá erro se não havia nenhum aberto. Cair a conexão faz o mesmo. |

- Os grupos são por conexão: cada aba (ou aparelho) entra no seu. Os nomes ficam em `GruposDaCampanha` (`Todos(id)`, `Mestre(id)` e `Bandeja(id)`).
- Depois de reconectar (por exemplo, com o token novo do refresh), o front chama `JoinCampaign` de novo: a conexão nova não está em grupo nenhum.

**Eventos** (payload em camelCase; saem só **depois** de gravar no banco; nenhum leva e-mail):

| Evento                                                                           | Quando                                                                                                                                                                    | Para quem                                                                                                                                                | Payload                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MemberChanged`                                                                  | aceite de convite (o jogador entrou) remoção (saiu) ou troca da foto na campanha                                                                                                                    | `campaign:{id}`                                                                                                                                          | `{campaignId, type: "joined" \| "left" \| "updated", member}`, com `member` no formato do `GET /campaigns/{id}/members`: `{userId, name, nick, avatarUrl, role, joinedAt, character, attendance, lastRoll}` (`lastRoll` sempre null) |
| `CampaignUpdated`                                                                | `PUT /campaigns/{id}` que mudou algo                                                                                                                                      | `campaign:{id}`                                                                                                                                          | `{id, name, description, system: {slug, name}, coverUrl, bannerUrl}`, sem `role` (o evento é igual para todos)                                                                                                          |
| `RuleOptionsChanged`                                                             | `PUT /campaigns/{id}/rule-options` que mudou algo, ou `PUT .../development-phase`                                                                                         | `campaign:{id}`                                                                                                                                          | `{campaignId, ruleOptions: {allowRolledAbilities, allowRolledHp, optionalRules, developmentPhase}}`                                                                                                                     |
| `CampaignDeleted`                                                                | `DELETE /campaigns/{id}`                                                                                                                                                  | `campaign:{id}`                                                                                                                                          | `{campaignId, campaignName}`                                                                                                                                                                                            |
| `CharacterUpdated`                                                               | `PATCH /characters/{id}` com sucesso                                                                                                                                      | só o dono da ficha e o mestre (`Clients.Users`, todas as conexões deles)                                                                                 | `{characterId, campaignId, patch, updatedAt}`, com `patch` exatamente o merge patch aplicado                                                                                                                            |
| `CharacterDeleted`                                                               | `DELETE /characters/{id}`; na remoção do jogador, cada ficha excluída                                                                                                     | só o dono da ficha e o mestre (`Clients.Users`); na remoção, só o mestre                                                                                 | `{characterId, campaignId}`                                                                                                                                                                                             |
| `ReadyCharactersChanged` | personagem pronto ligado, desligado, convertido, escolhido ou devolvido | `campaign:{id}` | `{characterId, campaignId}`, sem o nome; o front busca de novo |
| `InvitesChanged`                                                                 | convite criado (na criação da campanha ou depois), aceito, recusado ou cancelado (inclusive pela amizade desfeita)                                                        | só `campaign:{id}:mestre`                                                                                                                                | `{campaignId, action: "created" \| "accepted" \| "declined" \| "canceled", invite: {id, status, invitee: {userId, name, nick, avatarUrl}, createdAt}}`                                                                  |
| `SessionChanged`                                                                 | sessão criada, alterada (algo mudou), convidados mudaram (inclusive na remoção do jogador, para cada sessão futura de que ele saiu), cancelada ou resposta que mudou algo | `campaign:{id}`                                                                                                                                          | `{sessionId, campaignId, type: "created" \| "updated" \| "invitees" \| "canceled" \| "response"}`; o front busca a sessão de novo                                                                                       |
| `DocumentChanged`                                                                | pasta ou documento criado, alterado, movido ou excluído; diário marcado ou desmarcado; documentos do jogador na remoção                                                   | pasta, ou documento privado antes e depois da ação: o dono (`Clients.User`) e `campaign:{id}:mestre`; documento público antes ou depois: `campaign:{id}` | `{campaignId, ownerId, itemType: "folder" \| "document", itemId, action: "created" \| "updated" \| "moved" \| "deleted"}`, sem título nem conteúdo; o front busca de novo                                               |
| `RollCreated` · `TrayPresenceChanged` · `TrayModeChanged` · `RollRequestChanged` | rolagens e bandeja                                                                                                                                                        | veja [Rolagens](#rolagens)                                                                                                                               | veja [Rolagens](#rolagens)                                                                                                                                                                                              |
| `LeaveRequestChanged`                                                            | pedido de saída criado, cancelado, recusado ou aprovado (na remoção)                                                                                                      | `campaign:{id}:mestre` e o jogador do pedido (`Clients.User`, todas as conexões dele, mesmo sem `JoinCampaign`)                                          | `{campaignId, requestId, type: "created" \| "canceled" \| "declined" \| "approved"}`; o front busca a lista (mestre) ou o detalhe (jogador) de novo                                                                     |
| `ClockChanged`                                                                   | Clock criado, editado, avançado, reordenado ou apagado (Fabula Ultima)                                                                                                    | `campaign:{id}` se visível antes ou depois; senão só o mestre                                                                                            | `{campaignId, clockId, action}`                                                                                                                                                                                         |
| `MindMapChanged`                                                                 | mapa mental criado, renomeado, travado, destravado, editado, comentado ou apagado | `campaign:{id}` | `{campaignId, mindMapId, action, change}`: veja [Mapas mentais](#mapas-mentais) |
| `MindMapCursorMoved` | o ponteiro de alguém andou num mapa mental | os outros de `campaign:{id}` | `{campaignId, mindMapId, userId, x, y}` (`x` e `y` nulos: saiu) |
| `MindMapPresenceChanged` | alguém abriu ou fechou um mapa mental, caiu ou foi removido da campanha | `campaign:{id}` | `{campaignId, mindMapId, userIds}`: todos os que estão nele agora, cada pessoa uma vez |
| `HomebrewChanged` | criação própria do mestre criada, editada, liberada, escondida ou apagada | `campaign:{id}` (escondida: só o mestre) | `{campaignId, homebrewId, action}`: `created`, `updated` ou `deleted` |

- O `PUT` igual ao estado atual não manda `CampaignUpdated` (nem o aviso nº 17).
- Os jogadores não recebem `InvitesChanged`: os convites são só do mestre.
- `CharacterUpdated` e `CharacterDeleted` **não usam o grupo**: vão direto para o dono e o mestre, em todas as conexões deles no `CampaignHub`, mesmo sem `JoinCampaign`. Os outros jogadores nunca recebem, mesmo com a campanha aberta. Na ficha de NPC o dono é o mestre, e ele recebe uma vez só. A emissão fica no `EventosDaFicha`, com a porta `IFichaTempoReal` (implementada por `HubFichaTempoReal`), e uma falha ao empurrar só vira log, como nos eventos de campanha.
- `DocumentChanged` em documento do mestre (ou pasta dele) vai só pelo `Clients.User` do mestre, uma vez. A emissão fica no `EventosDosDocumentos`, com a porta `IDocumentoTempoReal` (implementada por `HubDocumentoTempoReal`); falha ao empurrar só vira log.
- `JoinCampaign` confere de novo, depois de pôr a conexão nos grupos, se o usuário ainda é membro: se a remoção aconteceu no meio, a conexão sai dos grupos e recebe a mesma `HubException`.
- Na criação da campanha com convidados, ninguém está no grupo ainda, mas o `InvitesChanged` sai do mesmo jeito.
- Na exclusão, os convites pendentes apagados junto com a campanha não geram `InvitesChanged`: vale o `CampaignDeleted`. Depois dele, `JoinCampaign` na mesma campanha dá "Campanha não encontrada".
- A emissão fica num lugar só, o `EventosDaCampanha` (Application), usado pelo `CampanhaService` e pelo `ConviteService`. A porta é a `ICampanhaTempoReal`, implementada na Api por `HubCampanhaTempoReal` (`IHubContext<CampaignHub>`). Na amizade desfeita, a Taberna executa, depois de confirmar a transação, o que o `ConviteService` devolve (os avisos nº 12 e o `InvitesChanged`).
- **Falha ao empurrar não quebra a requisição:** o `EventosDaCampanha` loga um Warning (só o nome do evento, sem dados pessoais) e segue.
- Na remoção de um jogador, o `MemberChanged` "left" sai **antes** de tirar as conexões dele dos grupos, para ele também receber e fechar a campanha. Depois, as conexões dele saem dos dois grupos, e o `JoinCampaign` dá "Campanha não encontrada".
- **Conexões nos grupos:** o SignalR não lista quem está num grupo, então o `CampaignHub` anota as conexões em `ConexoesNaCampanha` (singleton, em memória) no `JoinCampaign` e no `OpenTray`, tira no `LeaveCampaign` e no `CloseTray` e esquece todas no `OnDisconnectedAsync` (as bandejas que ficaram sem conexão do usuário mandam o `TrayPresenceChanged`). Dá certo porque a API roda numa VM só, sem backplane; com mais de uma instância, isso precisaria ir para um backplane ou para o banco.

Nos testes, `ConexaoNoHub` abre a conexão num dos hubs (`AbrirAsync` com a rota) pelo TestServer, com transporte LongPolling e o token na query, sem header. Ele guarda os eventos recebidos e tem `EsperarAsync`/`NaoRecebeAsync`, com timeout curto, além de `EntrarNaCampanhaAsync`/`SairDaCampanhaAsync` para o hub de campanha. `TempoRealDeTeste.EntrarNaCampanhaAsync` abre e já entra no grupo. `TempoRealGravado` substitui o hub quando ninguém pode estar no grupo. `LogsCapturados` captura as linhas de log da API.

## Jobs (Hangfire)

Hangfire (`Hangfire.AspNetCore` + `Hangfire.PostgreSql`) com storage no mesmo Postgres, no schema `hangfire`, que a própria lib cria. Não há migration do EF para essas tabelas, e o Respawn dos testes não mexe nesse schema. O Hangfire puxa o `Newtonsoft.Json` 11.0.1, que tem vulnerabilidade conhecida; o `RPGuild.Infrastructure` fixa a 13.0.4.

- **Fila de e-mail** (`IFilaDeEmail`, implementada por `HangfireFilaDeEmail`): a requisição só enfileira e o job `EnvioDeEmailJob` envia. Se o envio falhar, o job loga o assunto e o destinatário mascarado (`MascaraDeEmail`, como no envio direto, sem o corpo) e deixa a exceção subir para o Hangfire tentar de novo (tentativas automáticas padrão). A mensagem inteira fica gravada nos argumentos do job, com o destinatário em claro, e aparece no painel.
- **Exceções com token:** `password_reset` e `email_confirmation` **não passam pela fila**, porque o token não pode ficar nas tabelas do Hangfire. Eles saem na hora pelo `EnvioDeEmail`; se falhar, loga mascarado e não quebra (veja [E-mail](#e-mail)).
- **Lembretes de sessão:** `LembreteDeSessaoJob`, agendado (Scheduled) para 24h e 1h antes de cada sessão pelo `IAgendadorDeLembretes`. Veja [Sessões](#sessões).
- **Limpeza:** o job recorrente diário `limpeza-de-notificacoes` (`LimpezaDeNotificacoes`) apaga as notificações com `created_at` de mais de **90 dias**, lidas ou não. O `limpeza-de-rolagens` (`LimpezaDeRolagens`), às 04:00 no fuso de `Agenda:FusoHorario`, apaga em lotes os pedidos de teste e as rolagens com mais de **7 dias** (veja [Rolagens](#rolagens)). O `limpeza-de-mensagens` (`LimpezaDeMensagens`), diário, apaga as mensagens das conversas com mais de **1 ano**. Os três são registrados no `Program`.
- **Painel** em `/hangfire`, **só em Development** (e, pelo padrão do Hangfire, só para requisições locais). Em produção o painel não é mapeado.
- **Liga/desliga:** o Hangfire sobe em todos os ambientes, menos no `Testing`. A chave `Hangfire:Habilitado` força um ou outro.
- **Testes:** no `Testing`, a `RPGuildApiFactory` usa uma `FakeFilaDeEmail`, que "executa o job" na hora para o `FakeEmailSender` e engole a falha, como um job faria. Com `usarHangfire: true`, a factory sobe o Hangfire de verdade no container; os testes da fila (`FilaHangfireTests`) usam isso para conferir os jobs gravados.

## E-mail

E-mails em texto simples, em PT-BR, enviados por SMTP com MailKit (`SmtpEmailSender`) pelo Gmail, em dev e em produção. Os textos ficam todos em `src/RPGuild.Application/Notificacoes/EmailTemplates.cs`. Saem vinte: boas-vindas (depois do register), redefinição de senha (no forgot-password), confirmação do novo e-mail (no `PUT /api/me/email`, para o endereço novo), e-mail alterado (no `confirm`, para o endereço **antigo**), senha alterada (no `PUT /api/me/password`), conta excluída (no `DELETE /api/me`, para o endereço que a conta tinha), pedido de amizade (no `POST /api/friends/requests`, para o destinatário), convite de campanha (com o link `{Front:BaseUrl}/convites/{conviteId}`), jogador que entrou (com o link `{Front:BaseUrl}/campanhas/{campanhaId}`), campanha excluída (no `DELETE /api/campaigns/{id}`, para os jogadores), os quatro da saída de player (pedido de saída para o mestre e pedido recusado, com o link da campanha; pedido aprovado e removido pelo mestre, sem link) e os seis da agenda (convite para sessão, sessão alterada, sessão cancelada, removido da sessão, resposta para o mestre e o lembrete de 24h/1h), todos com o link `{Front:BaseUrl}/agenda?sessao={id}` e a data no fuso de `Agenda:FusoHorario`.

**Senha de app do Gmail**

1. Na conta Google que vai enviar, ative a verificação em duas etapas (myaccount.google.com/security).
2. Abra myaccount.google.com/apppasswords, crie uma senha de app (por exemplo "RPGuild") e copie os 16 caracteres.
3. Use essa senha em `Email__Senha`. A senha normal da conta não funciona por SMTP.

**Configuração**

| Chave                                             | Valor                                   | Onde                                              |
| ------------------------------------------------- | --------------------------------------- | ------------------------------------------------- |
| `Email:Host` · `Email:Port` · `Email:UseStartTls` | `smtp.gmail.com` · `587` · `true`       | `appsettings.json`                                |
| `Email:RemetenteNome`                             | `RPGuild`                               | `appsettings.json`                                |
| `Email:Usuario`                                   | o endereço Gmail que envia              | `.env` (dev) / `Email__Usuario` (produção)        |
| `Email:Senha`                                     | a senha de app                          | `.env` (dev) / `Email__Senha` (produção)          |
| `Email:RemetenteEmail`                            | o endereço do remetente (o mesmo Gmail) | `.env` (dev) / `Email__RemetenteEmail` (produção) |

Em dev, as credenciais ficam no `.env` da raiz do monorepo, que está no `.gitignore`. Copie do `.env.example` e preencha `Email__Usuario`, `Email__Senha` e `Email__RemetenteEmail`. A API carrega o `.env` com o DotNetEnv **só em Development**. As variáveis de ambiente valem mais que o `.env`: ele só preenche o que o ambiente não definiu e não altera as variáveis do processo. Em produção, tudo vem de variáveis de ambiente. Nenhuma credencial vai para arquivo versionado.

**Comportamento**

- Sem `Email:Host`, `Email:Port`, `Email:Usuario`, `Email:Senha` ou `Email:RemetenteEmail`, a API **não sobe**, e a mensagem diz quais chaves faltam. Isso também vale para os comandos `dotnet ef`, que sobem a API em Development: o `.env` precisa estar preenchido.
- Os e-mails saem pelo [serviço central de notificações](#notificações): a maioria pela fila do [Hangfire](#jobs-hangfire), com novas tentativas, e os dois com token direto.
- Se o envio direto falhar (SMTP fora, senha errada...), a requisição **segue normalmente** (204 no forgot-password e no `PUT /api/me/email`). A falha vai para o log (`ILogger`) com o assunto e o destinatário mascarado (`ma***@gmail.com`; com 2 caracteres ou menos antes do `@`, `***@gmail.com`), sem o corpo, o token ou a senha. Isso fica em `EnvioDeEmail`.
- Nos testes, a `RPGuildApiFactory` troca o SMTP por um `FakeEmailSender`, que guarda as mensagens em memória (`factory.Emails.UltimaPara(email)`), e a fila por uma `FakeFilaDeEmail` (`factory.Fila`). O `SmtpEmailSender` não tem teste automatizado; ele é validado manualmente com o Gmail.

## Testes

- `RPGuild.UnitTests`: regras de Domain e Application, organizadas por módulo (`Contas/`, `Fichas/`, ...). `Arquitetura/` verifica a regra de dependência entre camadas (NetArchTest).
- `RPGuild.IntegrationTests`: endpoints, banco e EF Core. `Infra/` tem a `PostgresFixture` (container `postgres:17-alpine` reaproveitado entre execuções em dev, compartilhado pela coleção `Integration`, com as migrations já aplicadas e os dados limpos pelo Respawn) e a `RPGuildApiFactory` (ambiente `Testing`, `ConnectionStrings:Default` apontando para o container).
- O JSON dos testes de integração usa o `GlossarioDoContrato` (`Infra/JsonDoContrato.cs`): records e objetos anônimos dos testes ficam com nomes em português, e o nome do contrato em inglês sai ao enviar e ao ler. Chaves lidas como texto (`GetProperty("...")`), query, valores fixos e SQL cru usam o nome do contrato.
- Bibliotecas: xUnit, Shouldly, NSubstitute, NetArchTest, Testcontainers.

```bash
dotnet test RPGuild.sln                                       # tudo (precisa do Docker rodando)
dotnet test RPGuild.sln --filter FullyQualifiedName~UnitTests  # só os unitários, sem Docker
```

Regras de testes em [CONTRIBUTING.md](../CONTRIBUTING.md#testes).
