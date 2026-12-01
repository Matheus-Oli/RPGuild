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

Application e Domain são organizados por módulo: `Contas`, `Taberna`, `Campanhas`, `Fichas`, `Rolagens`, `Sessoes`, `SaidaDePlayer`, `Documentos`, `Notificacoes` e `Conteudo`.

## Regra de dependência

As dependências apontam para dentro, em direção ao Domain:

```
Api ──────────────► Application ──► Domain
 │                      ▲             ▲
 └──► Infrastructure ───┴─────────────┘
```

| Projeto | Referencia |
| --- | --- |
| Api | Application, Infrastructure |
| Application | Domain |
| Infrastructure | Application, Domain |
| Domain | nenhum projeto |
| UnitTests | Domain, Application, Infrastructure (só para os testes de arquitetura) |
| IntegrationTests | Api, Infrastructure |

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

## Autenticação

ASP.NET Identity (sem roles) para usuários e senhas, JWT para o access token e refresh token próprio, guardado no banco. Swagger em `/swagger` (só em Development), com o botão **Authorize** para colar o access token.

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `POST /api/auth/register` | `{nome, nick, email, senha}` | 201 `{id, nome, nick, email}` |
| `POST /api/auth/login` | `{email, senha}` | 200 `{accessToken, expiresAt}` + cookie `rpguild_refresh` |
| `POST /api/auth/refresh` | cookie | 200 `{accessToken, expiresAt}` + cookie novo |
| `POST /api/auth/logout` | cookie | 204, revoga o refresh e apaga o cookie |
| `POST /api/auth/forgot-password` | `{email}` | 204 e manda o link por e-mail · 404 se o e-mail não tem conta |
| `POST /api/auth/reset-password` | `{token, novaSenha}` | 204 · 400 se o token for inválido, usado ou vencido, ou se a senha não seguir a política |

Os endpoints do próprio usuário (`/api/me`) estão em [Perfil](#perfil).

Erros em ProblemDetails: 400 validação (`errors` por campo, em camelCase, inclusive os parâmetros de query e os erros de model binding, pelo `ChavesDeValidacao`) ou token de redefinição inválido · 401 credencial ou sessão inválida (mensagem genérica, sem dizer se foi o e-mail ou a senha) · 404 e-mail não cadastrado (forgot-password) · 409 e-mail ou nick em uso · 423 conta bloqueada.

**Fluxo**

1. **Access token** (JWT HS256, 15 min, claims `sub`, `email`, `nick`, `name` e `sid`): vai no corpo do login/refresh e o front manda no header `Authorization: Bearer`. Validade conferida sem tolerância de relógio.
   - `sid` é a **sessão**: o `family_id` do refresh token. O login cria a família e o refresh mantém o mesmo `sid`. É com ele que a troca de senha e a confirmação de e-mail derrubam "as outras sessões" e mantêm a atual.
2. **Refresh token** (64 bytes aleatórios, 14 dias): vai **só** no cookie `rpguild_refresh` (`HttpOnly`, `Secure`, `SameSite=None`, `Path=/api/auth`), nunca no corpo. No banco (`refresh_tokens`) fica só o hash SHA-256.
3. **Rotação:** cada `refresh` revoga o token usado (`revoked_at`, `replaced_by_id`) e emite outro na mesma família (`family_id`). Cada login começa uma família nova.
4. **Reuso:** se chegar um refresh já revogado, alguém pode ter copiado o cookie. A família inteira é revogada e a resposta é 401: os dois lados precisam entrar de novo.
5. **Lockout:** 5 senhas erradas bloqueiam a conta por 15 minutos (423). A senha atual errada em `PUT /api/me/email` e `PUT /api/me/password` também conta, no mesmo contador do login (`AccessFailedAsync`). Com a conta bloqueada, os dois endpoints respondem 423 como o login, mesmo com a senha certa, e a senha certa zera o contador.
6. **Regras de conta:** nick com 3 a 20 caracteres (`A-Z`, `a-z`, `0-9`, `_`), único sem diferenciar caixa (`nick_normalizado`); e-mail único; senha com 8+ caracteres, uma letra e um número.

**Recuperação de senha**

1. `forgot-password` com um e-mail que **não** tem conta responde 404. Com conta, responde 204 e manda o e-mail com o link `{Front:BaseUrl}/redefinir-senha?token=<token>`. O e-mail não vai na URL.
2. O token é opaco: `Base64Url("{userId}:{token do Identity}")`, gerado por `GeneratePasswordResetTokenAsync`. Ele vale **1 hora** (`DataProtectionTokenProviderOptions.TokenLifespan`).
3. **Uso único:** o reset troca o security stamp do usuário, e o token usado (e qualquer outro emitido antes dele) deixa de valer.
4. Depois do reset, **todas as sessões caem**: todos os refresh tokens do usuário são revogados e é preciso entrar de novo. O lockout não muda. A revogação é a mesma da troca de senha e de e-mail (`RefreshTokenService.RevogarOutrasSessoesAsync`), aqui sem sessão atual.
5. As chaves do Data Protection, que assinam o token, ficam no Postgres (`data_protection_keys`, app `RPGuild`). Assim o link continua valendo depois de reiniciar a API.

No front, as chamadas a `/api/auth/*` precisam de `credentials: "include"` para o navegador mandar e receber o cookie.

**Configuração**

| Chave | Para quê | Dev (`appsettings.Development.json`) | Produção (variável de ambiente) |
| --- | --- | --- | --- |
| `Jwt:Key` | Chave HS256, mínimo 32 bytes | chave fixa de dev | `Jwt__Key` (obrigatória; sem ela a API não sobe) |
| `Jwt:Issuer` | Emissor do token | `rpguild-api` | `Jwt__Issuer` |
| `Jwt:Audience` | Público do token | `rpguild-web` | `Jwt__Audience` |
| `Cors:Origins` | Origens do front (com `AllowCredentials`) | `http://localhost:5173` | `Cors__Origins__0`, `Cors__Origins__1`... |
| `Front:BaseUrl` | Base dos links nos e-mails (obrigatória; sem ela a API não sobe) | `http://localhost:5173` | `Front__BaseUrl` |

Nos testes, a `RPGuildApiFactory` define uma chave própria e aceita um `TimeProvider` (por exemplo `FakeTimeProvider`) para controlar o relógio. O helper `CriarUsuarioELogarAsync()` devolve o access token e o cookie de refresh; `LogarAsync(usuario)` abre outra sessão do mesmo usuário e `SessaoContinuaAsync(cookie)` diz se uma sessão ainda renova. O `PedirRedefinicaoAsync()` devolve o token de redefinição que veio no e-mail, e o `PedirTrocaDeEmailAsync(logado)`, o token de troca de e-mail.

## Perfil

Endpoints do usuário logado. Todos exigem `Authorization: Bearer`, menos o `confirm`, que é anônimo porque o link chega por e-mail.

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `GET /api/me` | — | 200 `{id, nome, nick, email, avatarPath, avatarUrl}` |
| `PUT /api/me` | `{nome, nick, avatarPath?}` | 200 com o perfil · 400 avatar fora da pasta do usuário · 409 nick em uso |
| `PUT /api/me/email` | `{novoEmail, senha}` | 202 e manda a confirmação para o novo endereço · 400 senha incorreta ou mesmo e-mail · 409 e-mail em uso · 423 conta bloqueada |
| `POST /api/me/email/confirm` | `{token}` (anônimo; Bearer opcional) | 204 · 400 token inválido, usado ou vencido · 409 e-mail tomado depois do pedido |
| `PUT /api/me/password` | `{atual, nova}` | 204 · 400 senha atual incorreta ou nova fora da política · 423 conta bloqueada |

**Nome, nick e avatar (`PUT /api/me`)**

1. Nome obrigatório (até 100 caracteres). O nick segue a regra do cadastro e pode ser trocado se estiver livre (único sem diferenciar caixa; trocar só a caixa do próprio nick vale).
2. `avatarPath` é o `path` devolvido pelo [`POST /api/uploads/sign`](#uploads). Só vale um path dentro da pasta do próprio usuário (`avatars/{userId}/...`, sem `..`, `.`, `\` ou segmentos vazios); senão, 400. `null` remove o avatar.
3. **Ao trocar ou remover o avatar, o arquivo antigo é apagado do bucket**, depois de salvar o perfil. Se a exclusão falhar, a falha vai para o log (`Warning`, com o path) e a requisição segue com 200; o arquivo fica órfão no bucket.
4. `avatarUrl` é a URL pública do avatar (bucket público), montada a partir do `avatarPath`; `null` sem avatar.

**Troca de e-mail**

1. `PUT /api/me/email` confere a senha atual, grava o endereço em `users.email_pendente` e manda para o **novo** e-mail o link `{Front:BaseUrl}/confirmar-email?token=<token>`. O e-mail da conta **não muda** ainda; o login continua com o antigo.
2. O token tem o mesmo formato do de redefinição (`Base64Url("{userId}:{token do Identity}")`, mesmo codec), gerado por `GenerateChangeEmailTokenAsync` para o e-mail pendente. Vale **1 hora** (o mesmo provider do reset). Um pedido novo troca o pendente, e o token do pedido anterior deixa de valer.
3. `POST /api/me/email/confirm` aplica a troca com `ChangeEmailAsync` (o `UserName` acompanha o e-mail, como no cadastro), limpa o `email_pendente` e troca o security stamp: o token é de uso único.
4. Depois da troca, o **e-mail antigo** recebe o aviso "e-mail alterado" e as **outras sessões caem**. Se a confirmação vier com Bearer, a sessão do `sid` dele continua; sem Bearer, todas caem.

**Troca de senha**

`PUT /api/me/password` confere a senha atual (400 se errada) e aplica a mesma política do cadastro na nova. No sucesso, as **outras sessões caem** (a do `sid` continua) e o usuário recebe o aviso "senha alterada", que orienta a usar o "Esqueci minha senha" se não foi a própria pessoa que trocou.

## Tours

Tours guiados da interface. O back só guarda **qual versão de cada tour o usuário já viu**; o conteúdo do tour fica no front. Os dois endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `GET /api/me/tours` | — | 200 `[{tour, versao, vistoEm}]` |
| `PUT /api/me/tours/{tour}` | `{versao}` | 204 · 400 tour fora da lista ou `versao` menor que 1 |

**Lista fixa:** `ficha`, `campanha_mestre`, `campanha_jogador` e `agenda`, em `RPGuild.Domain.Tours.Tour`. O nome é comparado exatamente, com a caixa (`Ficha` dá 400). Tour novo entra no código, não no banco.

**Regras**

1. O `PUT` grava a versão e o `visto_em` (pelo `TimeProvider`). **A versão nunca diminui:** se já há uma versão maior gravada, nada muda e a resposta continua 204. Com a mesma versão, só o `visto_em` é atualizado.
2. A gravação é um upsert só (`INSERT ... ON CONFLICT ... DO UPDATE ... WHERE user_tours.versao <= EXCLUDED.versao`), então dois `PUT` ao mesmo tempo não brigam pela PK.
3. O `GET` traz só os tours que o usuário já viu (tour nunca visto não aparece), em ordem alfabética do `tour`, e só os do próprio usuário.
4. **No front:** cada tour tem uma versão atual no código. O front compara com a versão vista; se a atual for maior, ou o tour não aparecer na lista, o tour abre sozinho. Ao fechar ou terminar, o front manda o `PUT` com a versão atual. Mudou o tour e quer mostrar de novo a todo mundo? Sobe a versão no front.

**Modelo:** tabela `user_tours` (`user_id`, `tour`, `versao`, `visto_em`), PK (`user_id`, `tour`), FK para `users` em cascade. Migration `AddTours`.

## Uploads

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `POST /api/uploads/sign` | `{tipo, contentType}` (Bearer) | 200 `{uploadUrl, path, publicUrl}` · 400 tipo não suportado ou `contentType` fora da lista |

Imagens ficam no Supabase Storage, no bucket público `imagens`. A API não recebe o arquivo: ela gera uma URL assinada e o front sobe direto no Storage.

**Fluxo**

1. O front chama `POST /api/uploads/sign` com o `tipo` e o `contentType` do arquivo. Tipos: `avatar`, `capa` e `banner` (os dois últimos da [campanha](#campanhas)), `retrato` (da [ficha](#fichas)) e `documento` (imagem dentro de um [documento](#documentos)). Outro tipo responde 400 ("ainda não suportado").
2. `contentType` permitido (o mesmo para todos os tipos): `image/jpeg`, `image/png`, `image/webp`, `image/gif`. A API escolhe o path, com a extensão vinda do `contentType` (`jpg`, `png`, `webp`, `gif`):
   - avatar: `avatars/{userId}/{guid}.{ext}`;
   - capa e banner: `campaigns/{userId}/{guid}.{ext}`. A pasta é de quem sobe, porque a campanha ainda não existe na hora do upload;
   - retrato: `characters/{userId}/{guid}.{ext}`, também na pasta de quem sobe;
   - documento: `documents/{userId}/{guid}.{ext}`, na pasta de quem sobe.
3. A resposta traz a `uploadUrl` (assinada, com `?token=`; o Supabase a deixa valer por 2 horas), o `path` e a `publicUrl`.
4. O front sobe o arquivo com `PUT` na `uploadUrl`, corpo binário e `Content-Type` do arquivo. Não precisa de chave nem de Bearer: o token da URL autoriza só aquele path.
5. Com o upload feito, o front manda o `path` em `PUT /api/me` (`avatarPath`) no `POST`/`PUT` da campanha (`capaPath`, `bannerPath`) ou no `POST`/`PATCH` da ficha (`retratoPath`). A imagem antiga é apagada do bucket nessa hora. A imagem de documento não vai por path: vai no conteúdo do documento, pela `publicUrl` (veja [Imagens](#documentos)).

**Limites:** 5 MB por arquivo e os mesmos tipos de imagem, configurados **no bucket** do Supabase. Como a API não vê o arquivo, quem barra o tamanho é o Storage.

**Implementação:** `IStorageService` (Application) com `CriarUrlDeUploadAsync`, `ObterUrlPublica` e `ApagarAsync`. O `SupabaseStorageService` (Infrastructure) usa a API REST do Storage com `HttpClient`, sem SDK:

| Operação | Requisição |
| --- | --- |
| URL assinada de upload | `POST {Url}/storage/v1/object/upload/sign/{bucket}/{path}` → `{url}` relativa a `/storage/v1` |
| URL pública | `{Url}/storage/v1/object/public/{bucket}/{path}` (sem chamada) |
| Exclusão | `DELETE {Url}/storage/v1/object/{bucket}` com `{"prefixes": [path]}` |

A chave é do formato novo (`sb_secret_...`), que não é JWT: ela vai **só** no header `apikey`. No `Authorization: Bearer` o Supabase tenta ler como JWT e rejeita. O `HttpClient` tem os headers redigidos no log.

**Configuração**

| Chave | Valor | Dev | Produção |
| --- | --- | --- | --- |
| `Supabase:Url` | base do projeto, `https://<projeto>.supabase.co` (sem `/rest/v1` nem `/storage/v1`) | `.env` | `Supabase__Url` |
| `Supabase:ServiceKey` | secret key do projeto (`sb_secret_...`) | `.env` | `Supabase__ServiceKey` |
| `Supabase:Bucket` | `imagens` (público) | `.env` | `Supabase__Bucket` |

- Sem `Supabase:Url`, `Supabase:ServiceKey` ou `Supabase:Bucket` (ou com uma `Url` que não é absoluta), a API **não sobe**, e a mensagem diz quais chaves faltam. Vale também para o `dotnet ef`, como no e-mail.
- A `ServiceKey` **nunca** vai para o front, para o log ou para arquivo versionado. No `.env.example` as chaves ficam vazias.
- Nos testes, a `RPGuildApiFactory` troca o storage por um `FakeStorageService`, que guarda em memória os paths com URL criada e os apagados (`factory.Storage.Apagados`) e pode simular falha na exclusão (`FalharAoApagar`). O `SupabaseStorageService` não tem teste automatizado; ele é validado manualmente contra o projeto real.

## Taberna

Amizades entre usuários. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `GET /api/friends` | — | 200 `[{userId, nome, nick, avatarUrl, campanhasEmComum, amigosDesde}]` |
| `GET /api/friends/requests` | — | 200 `{recebidos: [{id, de, criadoEm}], enviados: [{id, para, criadoEm}]}` |
| `POST /api/friends/requests` | `{emailOuNick}` | 201 `{id, para, criadoEm}` · 400 vazio, inválido ou para si mesmo · 404 ninguém com esse e-mail ou nick · 409 já amigos ou pedido pendente |
| `POST /api/friends/requests/{id}/accept` | — | 204 · 404 pedido inexistente ou que não é para mim · 409 não está pendente |
| `POST /api/friends/requests/{id}/decline` | — | 204 · 404 · 409 (mesmas regras do aceite) |
| `DELETE /api/friends/requests/{id}` | — | 204 (cancela o pedido enviado) · 404 inexistente ou não é meu · 409 não está pendente |
| `DELETE /api/friends/{userId}` | — | 204 (desfaz a amizade) · 404 se não são amigos |

`de` e `para` são `{userId, nome, nick, avatarUrl}`.

**Modelo:** tabela `friendships` (`id`, `requester_id`, `addressee_id`, `status` = `pendente` / `aceita` / `recusada`, `created_at`, `responded_at`), com FKs para `users` em cascade. Há **uma linha por par de usuários**, não importa quem pediu: o índice único `ix_friendships_par` é sobre `(LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))`. Esse índice é de expressão e fica só na migration `AddFriendships`, porque o EF não modela esse tipo.

**Enviar**

1. `emailOuNick` com `@` no meio é e-mail, e a busca é por e-mail. Senão, é nick, com ou sem `@` na frente (`@muirenn`), sem diferenciar caixa (`Nick.Normalizar`). Vazio, só `@` ou nick fora da regra dá 400.
2. Para si mesmo dá 400 e ninguém encontrado dá 404.
3. Já são amigos dá 409, e já ter um pedido pendente meu para a pessoa também.
4. Pedido pendente **dela para mim** dá 409 com "Essa pessoa já te enviou um pedido. Aceite na sua lista." Não há aceite automático. Se os dois pedirem ao mesmo tempo, o índice único do par barra o segundo (Postgres 23505 em `ix_friendships_par`) e ele recebe esse mesmo 409.
5. Um pedido **recusado** pode ser reenviado na hora, por qualquer um dos dois. A linha recusada vira um pedido pendente novo, com o mesmo id, o novo sentido e o `created_at` do reenvio.
6. O destinatário recebe o aviso nº 5 ([Notificações](#notificações)): `amizade_recebida` no sininho e o e-mail com o nome e o @nick de quem pediu e o link `{Front:BaseUrl}/taberna`. O e-mail vai pela fila, então o 201 não depende do envio.

**Responder e desfazer**

- Só o destinatário aceita ou recusa, e só quem enviou cancela. Para qualquer outra pessoa, o pedido "não existe" (404).
- Só pedido pendente pode ser respondido ou cancelado (409).
- Aceitar e recusar preenchem o `responded_at`. Cancelar apaga a linha.
- Quem pediu recebe no sininho `amizade_aceita` (nº 6) ou `amizade_recusada` (nº 7), com o id, o nome e o nick de quem respondeu. Não há e-mail.
- Remover amigo apaga a linha e quem foi removido não recebe nada (aviso nº 8 = N). Qualquer um dos dois pode remover, e depois os dois podem pedir de novo.

**Listas**

- `GET /api/friends`: as amizades mais recentes primeiro (`amigosDesde` = `responded_at` do aceite, decrescente). `campanhasEmComum` conta as campanhas em que os dois participam, como mestre ou jogador (convite pendente não conta). Vem de Campanhas pela porta `ICampanhasEmComum`.
- `GET /api/friends/requests`: só os pendentes, os mais novos primeiro, separados em recebidos e enviados.
- **Nenhuma das duas listas é paginada.**
- Nenhuma resposta da Taberna tem e-mail. Mesmo num pedido feito por e-mail, o enviado mostra o @nick.
- O `avatarUrl` é a URL pública do avatar no storage (o mesmo `IStorageService.ObterUrlPublica` do perfil), ou null.

Nos testes, `TabernaDeTeste` cria vários usuários logados (`CriarUsuariosLogadosAsync`, `CriarDoisUsuariosLogadosAsync`) e deixa dois amigos direto no banco (`TornarAmigosAsync`, com o "amigos desde" controlável). `ClienteDaTaberna` faz as chamadas e monta as URLs.

## Campanhas

Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `GET /api/systems` | — | 200 `[{slug, nome, ativo}]` |
| `POST /api/campaigns` | `{nome, descricao?, sistema, capaPath?, bannerPath?, convidados?}` | 201 detalhe · 400 |
| `GET /api/campaigns` | — | 200 `[card]`, na ordem da grade do usuário |
| `PUT /api/campaigns/order` | `{campaignIds[]}` | 204 · 400 |
| `GET /api/campaigns/{id}` | — | 200 detalhe · 404 |
| `GET /api/campaigns/{id}/members` | — | 200 `[membro]` · 404 |
| `PUT /api/campaigns/{id}` | `{nome, descricao?, capaPath?, bannerPath?}` | 200 detalhe · 400 · 403 · 404 |
| `DELETE /api/campaigns/{id}` | `{confirmacaoNome, confirmacaoFrase}` | 204 · 400 · 403 · 404 |

**Formatos** (nenhum tem e-mail)

- **Card:** `{id, nome, sistema: {slug, nome}, papel: "mestre"|"jogador", capaUrl, mestre: {userId, nome, nick, avatarUrl}, jogadores: [{userId, nome, nick, avatarUrl}], proximaSessao}`. `papel` é o de quem pediu; os jogadores vêm na ordem em que entraram. `proximaSessao`: `{id, titulo, inicio, fim}` ou null.
- **Detalhe:** os campos do card, mais `descricao`, `bannerUrl`, `criadaEm`, `estatisticas: {sessoesJogadas, horasDeMesa, documentos}`, `ondeParamos`, `diario`, `atividadeRecente`, `meuPedidoDeSaida` e `bandeja`.
- `diario`: o documento marcado como diário da campanha, `{id, titulo}`, ou null. É o link "Ler o diário da campanha". Veja [Documentos](#documentos).
- `estatisticas.documentos`: os documentos que quem pede vê. Mestre: todos os da campanha; jogador: os dele mais os públicos dos outros.
- `meuPedidoDeSaida`: o pedido de saída pendente de quem pediu, `{id, mensagem, criadoEm}`, ou null (sempre null para o mestre). Alimenta o "Pedido enviado" e o botão de cancelar do jogador. Veja [Saída de player](#saída-de-player).
- `bandeja`: `{modo, abertaPor: [{userId, nome, nick, avatarUrl}], pedido}`, com o modo da bandeja, quem está com ela aberta agora e o pedido de teste aberto (ou null; a CD só para o mestre). Vem da porta `IBandejaDaCampanha`. Veja [Rolagens](#rolagens).
- **Membro:** `{userId, nome, nick, avatarUrl, papel, entrouEm, ficha, presenca}`. O mestre vem primeiro, com `entrouEm` = criação da campanha e `presenca: null`; depois os jogadores, na ordem em que entraram (`joined_at`), com `presenca: {foi, total}`.
- `capaUrl`, `bannerUrl` e `avatarUrl` são as URLs públicas do storage, ou null.

**Campos das sessões** (calculados pela porta `ISessoesDaCampanha`, implementada pelo `SessaoRepository`). Sessão **jogada** = passada (`inicio + duracao <= agora`) e não cancelada.

| Campo | Valor |
| --- | --- |
| `proximaSessao` (card) | a próxima sessão agendada que ainda não passou: `{id, titulo, inicio, fim}`, ou null |
| `proximaSessao` (detalhe) | `{id, titulo, inicio, fim, duracaoMin, contagem: {vou, talvez, naoVou, pendente}, convidados: [{userId, nome, nick, avatarUrl, status}]}`, ou null |
| `estatisticas.sessoesJogadas` | quantas sessões jogadas |
| `estatisticas.horasDeMesa` | soma das durações das sessões jogadas, em horas, com 1 casa decimal |
| `ondeParamos` | a última sessão jogada: `{sessionId, titulo, inicio, resumo}` (`resumo` pode ser null), ou null |
| `atividadeRecente` | as 10 últimas atividades, da mais nova para a mais antiga (veja abaixo) |
| `presenca` (membro) | `total` = sessões jogadas em que o jogador foi convidado; `foi` = dessas, as com resposta `vou` |

Os campos de documentos (`estatisticas.documentos` e `diario`) vêm da porta `IDocumentosDaCampanha`, implementada pelo `DocumentoRepository`. Ainda com `TODO`: `ficha` do membro (`null`, `TODO(conteudo-dnd)`).

**Atividade recente** (`campaign_activities`: `id`, `campaign_id` FK cascade, `user_id` (quem fez) FK cascade, `tipo`, `dados` JSONB, `created_at`; índice `(campaign_id, created_at desc)`)

- Só ações públicas da mesa, gravadas na mesma transação da ação.
- Item: `{id, tipo, autor: {userId, nome, nick, avatarUrl}, dados, criadaEm}`. O nome e o nick do autor são os de quando aconteceu (snapshot em `dados.autor`, que não volta em `dados`); o avatar é o de agora. O front monta a frase.

| Tipo | Quando | `dados` |
| --- | --- | --- |
| `sessao_marcada` | criação da sessão | `{sessaoId, titulo, inicio}` |
| `sessao_remarcada` | mudou o início | `{sessaoId, titulo, inicioAntigo, inicio}` |
| `sessao_cancelada` | cancelamento | `{sessaoId, titulo, inicio}` |
| `documento_publicado` | o documento fica público pela primeira vez | `{documentoId, titulo}` |

**Regras**

1. Quem cria é o mestre (`owner_id`). Os jogadores ficam em `campaign_members`; o mestre não entra lá. Não há limite de jogadores. Por enquanto ninguém entra como jogador pela API: quem cria a linha é o aceite do convite (parte 2).
2. Nome obrigatório, até 80 caracteres (sem os espaços das pontas); descrição opcional, até 2000.
3. `sistema` é o slug de um sistema **ativo** (na v1, só `dnd2024`). Inativo ou inexistente dá 400. **O sistema não muda depois de criada:** o `PUT` nem tem o campo (se vier, é ignorado).
4. `game_systems` tem o seed na migration `AddCampanhas`: `dnd2024` (ativo), `ordem2`, `t20`, `coc` e `deadlands` (inativos).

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

1. Os paths vêm do [`POST /api/uploads/sign`](#uploads) com `tipo` `capa` ou `banner`.
2. No `POST` e no `PUT`, o path precisa estar na pasta de campanhas do próprio usuário (`campaigns/{userId}/...`, mesma regra do avatar: sem `..`, `.`, `\` ou segmentos vazios); senão, 400. `null` deixa a campanha sem a imagem (no `PUT`, remove).
3. **Trocar ou remover a capa ou o banner apaga a imagem antiga do bucket**, depois de salvar. Se a exclusão falhar, a falha vai para o log (`Warning`, com o path) e a requisição segue.

**Editar**

- Só o mestre. Responde o detalhe atualizado.
- Se algo mudou, os jogadores recebem o aviso nº 17 `campanha_editada` (só sininho), com `{campanhaId, campanhaNome}`. O mestre não recebe. Um `PUT` sem mudança nenhuma não avisa ninguém.

**Excluir**

1. Só o mestre, com `confirmacaoNome` igual ao nome da campanha e `confirmacaoFrase` igual a `desejo excluir a campanha`. As duas são **exatas, ignorando só os espaços nas pontas**: maiúsculas e acentos contam (`ConfirmacaoDeExclusao`). Se não bater, 400 e nada é apagado.
2. Apaga a campanha e tudo dela: os jogadores (`campaign_members`) e as posições nas grades (`campaign_user_order`), pelo cascade do banco. Os documentos e as pastas vão junto, também pelo cascade. Capa e banner são apagados do bucket, e as imagens dos documentos da campanha também, menos as que algum documento de outra campanha ainda usa (falha vai para o log e a requisição segue com 204).
3. Os jogadores (lidos **antes** de apagar) recebem o aviso nº 18 `campanha_excluida` no sininho e por e-mail, com `{campanhaNome, mestreNome}`.

**Convites**

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `POST /api/campaigns` | `convidados?: [userId]` junto com o resto | 201 detalhe · 400 (nada é criado) |
| `POST /api/campaigns/{id}/invites` | `{userIds[]}` | 201 `[{id, convidado, criadoEm}]` · 400 · 403 · 404 · 409 |
| `GET /api/campaigns/{id}/invites` | — | 200 `[{id, convidado: {userId, nome, nick, avatarUrl}, criadoEm}]` · 403 · 404 |
| `GET /api/campaign-invites` | — | 200 `[{id, campanha: {id, nome, sistema: {slug, nome}, capaUrl}, mestre: {...}, criadoEm}]` |
| `GET /api/campaign-invites/{id}` | — | 200 card · 404 |
| `POST /api/campaign-invites/{id}/accept` | — | 204 · 404 · 409 |
| `POST /api/campaign-invites/{id}/decline` | — | 204 · 404 · 409 |
| `DELETE /api/campaign-invites/{id}` | — | 204 · 403 · 404 · 409 |

1. **Quem pode ser convidado:** só amigos do mestre (amizade aceita na Taberna). Cada usuário da lista é conferido e recebe um motivo:
   - `nao_amigo` e `mestre` (o próprio mestre) dão **400**;
   - `ja_jogador` e `ja_convidado` (já tem pendente) dão **409**;
   - com motivos dos dois grupos juntos, **400 vence**.
   - O ProblemDetails traz todos os recusados na extensão `convidados: [{userId, motivo}]`.
2. **Tudo ou nada:** com qualquer recusado, ninguém é convidado. Na criação, nem a campanha é criada. Lista vazia (no `/invites`) ou com usuário repetido dá 400 pela validação.
3. **Na criação**, campanha, posição na grade e convites são gravados na mesma transação (`ITransacao`), e os avisos nº 9 só saem depois.
4. **Um pendente por (campanha, usuário):** índice único parcial `ix_campaign_invites_pendente` (`status = 'pendente'`). Recusado ou cancelado vira histórico, e o mestre pode convidar de novo na hora (um convite novo).
5. **Listas:** só pendentes, os mais novos primeiro. A da campanha é só do mestre (jogador 403, quem não participa 404); ela alimenta o "Convite enviado" do modal, e o "Já na mesa" vem de `/members`.
6. **Card** (`GET /api/campaign-invites/{id}`, exige login; sem token dá 401 e o front mostra "Entre para responder"):
   - **Convidado e mestre:** `{id, status, podeResponder, campanha: {id, nome, descricao, sistema, capaUrl, bannerUrl}, mestre: {userId, nome, nick, avatarUrl}, naMesa: [mestre + jogadores], convidadoPor: {nome, nick}, para: {nick}, criadoEm}`.
   - **Qualquer outro usuário logado** (inclusive um jogador da campanha): só `{id, podeResponder: false, para: {nick}}`, sem nenhum dado da campanha ("Este convite é para outra pessoa").
   - `podeResponder` é true só para o convidado com o convite pendente. `status`: `pendente`, `aceito`, `recusado` ou `cancelado`. Id inexistente dá 404.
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

## Fichas

Fichas de personagem de uma campanha. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `GET /api/campaigns/{id}/characters` | — | 200 `[item]` (mestre: todas; jogador: só as dele) · 404 |
| `POST /api/campaigns/{id}/characters` | `{nome, retratoPath?, dados?, anotacoes?}` | 201 ficha · 400 · 404 |
| `GET /api/characters/{id}` | — | 200 ficha · 404 |
| `PATCH /api/characters/{id}` | JSON Merge Patch (`application/merge-patch+json`) | 200 ficha · 400 · 403 · 404 · 415 |
| `DELETE /api/characters/{id}` | `{confirmacaoNome, confirmacaoFrase}` | 204 · 400 · 403 · 404 |
| `GET /api/characters/{id}/layout` | — | 200 `{layout}` (`null` se nunca salvou) · 404 |
| `PUT /api/characters/{id}/layout` | `{layout}` | 204 · 400 · 404 |
| `DELETE /api/characters/{id}/layout` | — | 204 (mesmo sem layout salvo) · 404 |

**Formatos** (nenhum tem e-mail)

- **Item da lista:** `{id, nome, retratoUrl, dono: {userId, nome, nick}, npc, atualizadoEm}`, os atualizados mais recentemente primeiro.
- **Ficha:** `{id, campanhaId, nome, retratoUrl, dono: {userId, nome, nick, avatarUrl}, npc, podeEditar, dados, anotacoes, criadoEm, atualizadoEm}`. `podeEditar` é true só para o dono.

**Modelo:** tabela `characters` (`id`, `campaign_id`, `owner_id`, `nome`, `retrato_path`, `dados` JSONB, `anotacoes` JSONB, `created_at`, `updated_at`), migration `AddFichas`. A FK para `campaigns` é cascade: excluir a campanha leva as fichas. A FK para `users` (`owner_id`) é **restrict**: a ficha só troca de dono ou some por decisão do mestre na [saída de player](#saída-de-player), nunca em cascata.

**Acesso**

1. Qualquer membro (mestre ou jogador) cria fichas, sem limite por usuário; quem cria é o dono.
2. **NPC** é a ficha cujo dono é o mestre da campanha. Não há coluna: a resposta traz `npc`.
3. O **dono** vê, edita e exclui. O **mestre só vê** as fichas dos jogadores: `PATCH` ou `DELETE` nelas dá 403. Nas fichas dele (NPCs), o mestre é o dono.
4. Outro jogador, ou quem não é da campanha, recebe 404: a ficha "não existe". A lista de uma campanha da qual o usuário não participa também dá 404.

**Regras**

1. Nome obrigatório, até 80 caracteres (sem os espaços das pontas).
2. **`dados` e `anotacoes` são JSON livre:** a API não valida a estrutura (ela vem com o módulo Conteúdo D&D), só que os dois são objetos JSON. Ausentes no `POST`, viram `{}`.
3. **Limite de 512 KB** para `dados` + `anotacoes` somados, medido em bytes UTF-8 do JSON compacto (sem escapar acentos); acima disso, 400. No `PATCH`, o limite vale para o resultado depois do merge.

**Merge patch (`PATCH`)**

1. Só `application/merge-patch+json` ([RFC 7396](https://www.rfc-editor.org/rfc/rfc7396)). Outro `Content-Type` dá 415.
2. O corpo é um objeto com qualquer subconjunto de `{nome, retratoPath, dados, anotacoes}`. Outro campo, ou um corpo que não é objeto, dá 400.
3. `nome` precisa ser texto não vazio (null dá 400). `retratoPath` null remove o retrato.
4. Em `dados` e `anotacoes`, o merge é recursivo: objeto faz merge, `null` apaga a chave, qualquer outro valor substitui. `null` no campo inteiro deixa `{}`. Um valor que não é objeto nem null dá 400.
5. Sem controle de versão: vale a última alteração de cada campo. O merge roda com a linha travada (`SELECT ... FOR UPDATE`), então dois `PATCH` ao mesmo tempo em chaves diferentes de `dados` não se perdem.
6. O `updated_at` anda a cada `PATCH` com sucesso.

**Exclusão:** só o dono, com `confirmacaoNome` igual ao nome da ficha e `confirmacaoFrase` igual a `desejo excluir a ficha`. Os dois são exatos (maiúsculas e acentos contam) e só os espaços das pontas são ignorados, a mesma regra da exclusão de campanha. Confirmação errada dá 400. O retrato é apagado do bucket.

**Retrato**

1. Sobe pelo [`POST /api/uploads/sign`](#uploads) com `tipo: "retrato"`, com os mesmos `contentType` e o mesmo limite dos outros tipos. Path: `characters/{userId}/{guid}.{ext}`.
2. `retratoPath` só vale dentro da pasta do próprio usuário (a mesma regra do avatar); senão, 400.
3. Trocar ou remover o retrato (no `PATCH`) e excluir a ficha apagam o arquivo antigo do bucket, depois de salvar. Se a exclusão falhar, a falha vai para o log (`Warning`, com o path) e a requisição segue.
4. A URL pública pode continuar respondendo por um tempo depois da exclusão, por causa do cache da CDN do Supabase. Sem cache (outra query string), ela já responde 400.

**Layout ("Organizar ficha")**

1. Tabela `character_layouts` (`user_id`, `character_id`, `layout` JSONB, `updated_at`), PK (`user_id`, `character_id`), cascade nas duas FKs. Migration `AddLayoutDaFicha`.
2. O layout é JSON livre (o front define), mas precisa ser um objeto de até **64 KB**; senão, 400.
3. Quem pode ver a ficha (dono ou mestre) tem o **seu próprio** layout dela. O de um usuário nunca aparece para outro. Para quem não vê a ficha, 404.
4. `PUT` cria ou troca (upsert, vale o último). `DELETE` é o "Restaurar layout padrão": depois dele o `GET` devolve `{layout: null}`, e não dá erro se não havia layout.

**Tempo real:** `CharacterUpdated` (depois de um `PATCH` com sucesso) e `CharacterDeleted` (depois da exclusão), no `CampaignHub`, só para o dono e o mestre. Veja [CampaignHub](#campaignhub).

**Campos de outros módulos:** o `ficha` do `GET /campaigns/{id}/members` continua `null`, com `TODO(conteudo-dnd)`: classe, nível e PV dependem da estrutura de `dados`.

## Sessões

Sessões de jogo da campanha e a agenda. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `POST /api/campaigns/{id}/sessions` | `{titulo, descricao?, resumo?, inicio, duracaoMin, convidados: [userId]}` | 201 sessão · 400 · 403 · 404 |
| `GET /api/campaigns/{id}/sessions?upcoming=true\|false` | — | 200 `[sessão]` · 404 |
| `GET /api/sessions?from=&to=` | — | 200 `[sessão]` (agenda) · 400 |
| `GET /api/sessions/{id}` | — | 200 sessão (inclusive cancelada) · 404 |
| `PUT /api/sessions/{id}` | `{titulo, descricao?, resumo?, inicio, duracaoMin}` | 200 sessão · 400 · 403 · 404 · 409 cancelada |
| `PUT /api/sessions/{id}/invitees` | `{userIds[]}` (a nova lista completa; pode ser vazia) | 200 sessão · 400 · 403 · 404 · 409 cancelada ou corrida |
| `POST /api/sessions/{id}/cancel` | — | 204 · 403 · 404 · 409 já cancelada |
| `PATCH /api/sessions/{id}/invite` | `{status: "vou"\|"nao_vou"\|"talvez", motivo?}` | 200 sessão · 400 · 403 não convidado · 404 · 409 cancelada ou passada |

**Formato da sessão** (o mesmo no detalhe e nas listas, calculado para quem pede; nenhum leva e-mail):

```
{ id, campanha: {id, nome}, titulo, descricao, resumo, inicio, fim, duracaoMin, status, passada,
  mestre: {userId, nome, nick, avatarUrl}, souMestre,
  minhaResposta: {status, motivo} | null,
  podeResponder,
  conflitoCom: [{id, titulo, campanhaNome, inicio, fim}],
  convidados: [{userId, nome, nick, avatarUrl, status, motivo, respondidoEm}],
  contagem: {vou, talvez, naoVou, pendente} }
```

- `descricao` é o "recado do mestre" e `resumo`, o "Onde paramos". `status`: `agendada` ou `cancelada`. `passada`: `inicio + duracaoMin <= agora`.
- `minhaResposta` é null para quem não é convidado (o mestre nunca é). `podeResponder`: convidado, sessão agendada e que não passou.
- Os convidados vêm por nome.

**Modelo** (migrations `AddSessoes` e `AddLembretesEAtividades`)

- `game_sessions`: `id`, `campaign_id` (FK cascade), `titulo` (até 120), `descricao` (até 2000), `resumo` (até 4000), `inicio` (timestamptz, UTC), `duracao_min` (30 a 720), `status` (`agendada`/`cancelada`), `created_at`, `updated_at`. Índice `(campaign_id, inicio)`.
- `session_invites`: `session_id` (FK cascade), `user_id` (FK **restrict**), `status` (`pendente`/`vou`/`nao_vou`/`talvez`), `motivo` (até 200), `invited_at`, `responded_at`. PK `(session_id, user_id)`, índice em `user_id`.
- `session_reminders`: `id`, `session_id` (FK cascade), `tipo` (`24h`/`1h`), `job_id`, `enviar_em`, `enviado_em`. Índice único parcial `ix_session_reminders_pendente` em `(session_id, tipo)` **só para os não enviados** (`enviado_em IS NULL`): o enviado fica como histórico, e remarcar depois de um envio agenda outro.
- O mestre não é convidado: ele é o dono da campanha (`campaigns.owner_id`).

**Regras**

1. Só o mestre cria, edita, cancela e muda os convidados. Jogador: 403. Quem não é da campanha: 404.
2. Só jogadores da campanha podem ser convidados. Os recusados vêm num 400 com a extensão `convidados: [{userId, motivo}]` (o formato dos convites de campanha), com motivo `nao_jogador` ou `mestre`. A lista pode ser vazia; usuário repetido dá 400 pela validação.
3. `inicio` é ISO 8601 **com fuso** (`Z` ou `±hh:mm`), senão 400 em `inicio`. É gravado em UTC, cortado em microssegundos.
4. **Passada:** o mestre ainda edita e cancela; o convidado não responde mais (409).
5. **Cancelada:** some das listas (agenda e campanha) e continua no banco. O `GET /sessions/{id}` ainda a devolve, com `status: "cancelada"`, para o link do aviso abrir. Editar, cancelar, mudar convidados ou responder nela dá 409.
6. **Visibilidade:** todo membro vê as sessões da campanha (lista e detalhe). A agenda mostra só as sessões em que o usuário é mestre ou convidado (qualquer resposta).
7. **Resposta:** só o convidado (mestre ou jogador não convidado: 403). Motivo opcional; vazio vira null. Dá para trocar quantas vezes quiser enquanto a sessão não passou. Mudar data, hora ou duração **não** zera as respostas.
8. **Convidados (`PUT /invitees`):** a lista é a nova lista completa. Quem entrou ganha um convite `pendente`; o convite de quem saiu é apagado, e a sessão some da agenda dele (ele ainda a vê na campanha).
9. **Corridas:** o mesmo convidado entrando duas vezes ao mesmo tempo bate na PK `pk_session_invites` (23505), e um convite alterado ou removido por outra requisição no meio do caminho dá `DbUpdateConcurrencyException`. Os dois viram **409** ("A sessão mudou").
10. **Saída de player:** o jogador removido sai dos convites das sessões agendadas que ainda não passaram, na transação da remoção (`SessaoService.TirarDasFuturasAsync`), sem o aviso nº 22. Os convites das sessões passadas e das canceladas ficam, para o histórico e a presença. Veja [Saída de player](#saída-de-player).

**Listas**

- `GET /campaigns/{id}/sessions?upcoming=true` (padrão): agendadas que ainda não passaram, da mais próxima para a mais distante. `upcoming=false`: as que já passaram, da mais recente para a mais antiga. Sem paginação.
- `GET /sessions?from=&to=`: `from` e `to` obrigatórios, ISO 8601 com fuso, `to` depois de `from` e no máximo **62 dias** de intervalo (400 com as chaves `from`/`to`). Traz as sessões não canceladas que se sobrepõem a `[from, to)`, por início.

**Conflito de horário** (`conflitoCom`, calculado para quem pede)

- Só para quem participa da sessão (mestre ou convidado). Vazio na sessão cancelada e se o próprio usuário respondeu `nao_vou` nela.
- Conta as outras sessões agendadas em que o usuário é mestre ou convidado com resposta diferente de `nao_vou` e que se sobrepõem a `[inicio, inicio + duracao)`. Encostar (uma termina às 20h e a outra começa às 20h) não é conflito.
- Nas listas, os conflitos de todas as sessões saem de uma consulta só.

**Avisos** (pelo `INotificador`; veja [Notificações](#notificações)). Nenhum aviso sai para sessão passada, menos o nº 21.

| Nº | Quando | Para quem |
| --- | --- | --- |
| 19 | criação e entrada no `PUT /invitees` | quem foi convidado |
| 20 | mudou o título, o início ou a duração (mudar só o recado ou o resumo não avisa) | os convidados |
| 21 | cancelamento | os convidados |
| 22 | saída no `PUT /invitees` | quem saiu |
| 23 | resposta que mudou o status ou o motivo | o mestre |
| 24 e 25 | lembretes de 24h e 1h antes | os convidados com `vou` ou `talvez` na hora do envio |
| 26 | a sessão passou a conflitar com outra do usuário: convidado na criação ou no `PUT /invitees`; mestre e convidados quando muda o início ou a duração (só os conflitos novos) | o próprio usuário, um aviso por sessão em conflito |

Os e-mails da agenda escrevem a data no fuso de `Agenda:FusoHorario`, no formato "domingo, 29/11 às 20h (3 h)", e levam o link `{Front:BaseUrl}/agenda?sessao={id}`.

**Lembretes (24h e 1h antes)**

1. Ao criar a sessão e ao mudar o início ou a duração, os lembretes não enviados saem (linhas e jobs) e são agendados de novo, com `enviar_em` = início − 24h e início − 1h. Horário que já passou não é agendado: sessão marcada com menos de 24h só tem o de 1h, e sessão passada não tem nenhum.
2. Ao cancelar, os não enviados saem (linhas e jobs).
3. As linhas mudam **na transação da ação**; os jobs antigos são desagendados depois de confirmar (melhor esforço: um job que sobrar não acha a linha e não envia).
4. O job (`LembreteDeSessaoJob`) confere tudo de novo antes de enviar: a linha existe e `enviado_em` é null, a sessão existe, está agendada, **ainda não começou**, e o `enviar_em` da linha bate com o início atual. Depois marca o envio com `UPDATE ... WHERE enviado_em IS NULL` e só avisa se marcou. Rodar de novo, ou um job de horário antigo, não envia nada.
5. Destinatários: os convidados com `vou` ou `talvez` na hora do envio (não o mestre). Tipos `sessao_lembrete_24h` e `sessao_lembrete_1h`, só e-mail, pela fila.
6. Porta `IAgendadorDeLembretes`, implementada por `HangfireAgendadorDeLembretes` (`Schedule` e `Delete` do Hangfire). Sem Hangfire (ambiente Testing), a `RPGuildApiFactory` usa o `FakeAgendadorDeLembretes`, como já faz com a fila de e-mail.

**Atividade recente:** criar, remarcar (mudou o início) e cancelar registram `sessao_marcada`, `sessao_remarcada` e `sessao_cancelada` em `campaign_activities`, na mesma transação. Veja [Campanhas](#campanhas).

**Tempo real:** `SessionChanged` no grupo da campanha, depois de gravar. Veja [CampaignHub](#campaignhub).

**Configuração**

| Chave | Para quê | Padrão |
| --- | --- | --- |
| `Agenda:FusoHorario` | Fuso (id IANA) da data e hora nos e-mails da agenda. O banco guarda tudo em UTC. Fuso desconhecido: a API não sobe. | `America/Sao_Paulo` (`appsettings.json`) |

## Saída de player

O jogador pede para sair (e pode cancelar o pedido); o mestre recusa ou remove. **Só o mestre remove**, com ou sem pedido, decidindo o destino de cada ficha. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Quem | Entrada | Saída |
| --- | --- | --- | --- |
| `POST /api/campaigns/{id}/leave-requests` | jogador | `{mensagem?}` (o corpo é opcional) | 201 `{id, mensagem, criadoEm}` · 400 · 403 mestre · 404 · 409 já tem pendente |
| `GET /api/campaigns/{id}/leave-requests` | mestre | — | 200 `[{id, jogador: {userId, nome, nick, avatarUrl}, mensagem, criadoEm}]` · 403 · 404 |
| `DELETE /api/campaigns/{id}/leave-requests/{rid}` | o jogador do pedido | — | 204 · 403 mestre · 404 (outro jogador, ou pedido de outra campanha) · 409 não pendente |
| `POST /api/campaigns/{id}/leave-requests/{rid}/decline` | mestre | `{motivo?}` (o corpo é opcional) | 204 · 400 · 403 · 404 · 409 não pendente |
| `GET /api/campaigns/{id}/members/{userId}/removal-preview` | mestre | — | 200 prévia · 400 o próprio mestre · 403 · 404 não é jogador |
| `POST /api/campaigns/{id}/members/{userId}/removal` | mestre | `{fichas: [{id, acao: "npc" \| "excluir"}], docs: "integrar" \| "excluir"}` | 204 · 400 · 403 · 404 · 409 as fichas mudaram |

**Formatos** (nenhum tem e-mail)

- **Prévia:** `{jogador: {userId, nome, nick, avatarUrl}, pedidoPendente: {id, mensagem, criadoEm} | null, fichas: [{id, nome, retratoUrl, atualizadoEm}], documentos, sessoesFuturas}`. `fichas` são as fichas atuais do jogador na campanha, as atualizadas mais recentemente primeiro; `documentos` conta os documentos do jogador na campanha (privados e públicos); `sessoesFuturas` conta as sessões agendadas que ainda não passaram em que ele é convidado.
- **Detalhe da campanha:** o campo `meuPedidoDeSaida` (veja [Campanhas](#campanhas)).

**Modelo** (migration `AddPedidosDeSaida`)

- `campaign_leave_requests`: `id`, `campaign_id` (FK cascade), `user_id` (FK cascade), `mensagem` (até 500, opcional), `status` (`pendente`/`aprovada`/`recusada`/`cancelada`), `motivo_recusa` (até 500, opcional), `created_at`, `responded_at`.
- Índice único parcial `ix_campaign_leave_requests_pendente` em `(campaign_id, user_id)` com `status = 'pendente'`: um pendente por jogador e campanha. Os outros status ficam como histórico, e o jogador pode pedir de novo depois.

**Regras**

1. Só jogador pede para sair: o mestre recebe 403. A mensagem é opcional; vazia (ou só espaços) vira null.
2. Um pedido pendente por jogador e campanha: um segundo dá 409. Dois pedidos ao mesmo tempo batem no índice (23505) e também dão 409.
3. Enquanto o pedido está pendente, o jogador continua na campanha normalmente.
4. **Cancelar:** só o próprio jogador, e só pendente; o status vira `cancelada`. O mestre não recebe aviso (só o `LeaveRequestChanged`).
5. **Recusar:** só o mestre, e só pendente, com motivo opcional (vazio vira null); o status vira `recusada` e o jogador continua.
6. **Remover:** só o mestre, com ou sem pedido. O mestre não se remove (400), e um `userId` que não é jogador da campanha dá 404. Com pedido pendente, ele vira `aprovada`.
7. **Prévia:** não grava nada. Fechar o fluxo no meio não salva nada, e o pedido continua pendente.
8. **A lista de fichas** precisa trazer cada ficha atual do jogador exatamente uma vez:
   - id repetido, `acao` diferente de `npc`/`excluir` ou `docs` ausente ou inválido: 400 pela validação;
   - id de uma ficha que existe mas não é do jogador nesta campanha: 400;
   - o conjunto não bate com as fichas atuais (ele criou ou excluiu uma depois da prévia; um id que não existe conta como excluída): **409**, com a mensagem para abrir a prévia de novo.
9. Depois da remoção, o usuário pode ser convidado de novo como qualquer amigo, e pedir para sair de novo.

**A remoção é uma transação só** (`ITransacao`), com a linha do jogador em `campaign_members` travada (`SELECT ... FOR UPDATE`): duas remoções do mesmo jogador ao mesmo tempo rodam uma depois da outra, e a segunda dá 404. Na transação:

1. Cada ficha do jogador: `npc` passa para o mestre (troca o `owner_id`, mantém nome, retrato e dados; o `updated_at` anda); `excluir` apaga a ficha.
2. Os documentos do jogador, pelo `docs`:
   - `integrar`: se ele tem documentos, nasce uma pasta do mestre na raiz, no fim do nível, chamada `Documentos - ex player {nick}`. Todos os documentos dele vão direto para ela (sem subpastas, para não passar de 2 níveis), na ordem em que estavam na árvore dele (de cima para baixo, entrando nas pastas). Cada um vira do mestre, privado e fora do diário; o `updated_at` não anda. As imagens ficam onde estão (continuam aceitas por já estarem no documento). Sem documentos, não nasce pasta.
   - `excluir`: os documentos dele são apagados.
   - Nos dois casos, as pastas dele são apagadas.
3. Os layouts ("Organizar ficha") do jogador nas fichas da campanha são apagados.
4. Ele sai dos convites das sessões agendadas que ainda não passaram. Os das passadas e das canceladas ficam, para o histórico e a presença. Não sai o aviso nº 22.
5. A posição da campanha na grade dele (`campaign_user_order`) é apagada.
6. Ele sai dos chamados do pedido de teste aberto, que encerra se não sobrar ninguém ou se todos os que sobraram já rolaram (veja [Rolagens](#rolagens)).
7. Ele sai de `campaign_members`.
8. O pedido pendente, se houver, vira `aprovada`, com `responded_at`.

Depois de confirmar: os retratos das fichas excluídas e, no `excluir`, as imagens dos documentos que nenhum outro documento usa são apagados do storage (falha vai para o log, como no `DELETE` de ficha), o jogador recebe o aviso e saem os eventos. Se algo falhar antes do commit, nada muda.

**Avisos** (pelo `INotificador`, com os nomes de quando aconteceu em `dados`; veja [Notificações](#notificações)). Os outros jogadores não recebem aviso, só o tempo real.

| Nº | Tipo | Quando | Para quem | E-mail |
| --- | --- | --- | --- | --- |
| 14 | `saida_solicitada` | pedido criado | o mestre | com o link `{Front:BaseUrl}/campanhas/{id}` |
| 15 | `saida_respondida` | pedido recusado (`resultado: "recusada"`, com o motivo se houver) ou aprovado na remoção (`resultado: "aprovada"`) | o jogador | recusado: com o link da campanha; aprovado: sem link |
| 16 | `removido_da_campanha` | remoção sem pedido pendente | o jogador | sem link |

Na remoção sai o nº 15 (aprovada) **ou** o nº 16, nunca os dois.

**Tempo real** (no `CampaignHub`, só depois de gravar; veja [CampaignHub](#campaignhub))

- `LeaveRequestChanged` `{campaignId, requestId, tipo}` com `tipo` `criado`, `cancelado`, `recusado` ou `aprovado`, para o grupo `campaign:{id}:mestre` e para o próprio jogador (`Clients.User`).
- Na remoção, nesta ordem: `MemberChanged` com `tipo: "saiu"` no grupo `campaign:{id}` (o jogador ainda recebe), `LeaveRequestChanged` "aprovado" (se havia pedido), as conexões do jogador saem dos grupos da campanha (inclusive o da bandeja), `TrayPresenceChanged` (se ele estava com a bandeja aberta), `SessionChanged` "convidados" para cada sessão futura de que ele saiu, `RollRequestChanged` (se ele estava no pedido de teste aberto), `CharacterDeleted` (só para o mestre) para cada ficha excluída e o `DocumentChanged` dos documentos: a pasta nova do mestre ("criado", se nasceu) e cada documento do jogador ("movido" com `donoId` = mestre no `integrar`, "excluido" no `excluir`), para o grupo `campaign:{id}` se o documento era público, senão só para o mestre.
- A emissão fica no `EventosDaSaida`, com a porta `ISaidaTempoReal` (implementada por `HubSaidaTempoReal`). Uma falha ao empurrar só vira log, como nos outros eventos.

Regras no `SaidaDePlayerService`; repositório `SaidaRepository` (que também implementa a porta `IPedidosDeSaidaDaCampanha` do detalhe da campanha).

## Documentos

Pastas e documentos de texto rico (TipTap) de cada usuário dentro da campanha. Todos os endpoints exigem `Authorization: Bearer` (401 sem token).

| Endpoint | Entrada | Saída |
| --- | --- | --- |
| `GET /api/campaigns/{id}/documents/tree` | — | 200 árvore · 404 |
| `POST /api/campaigns/{id}/folders` | `{nome, parentId?}` | 201 `{id, nome, parentId}` · 400 · 404 |
| `PUT /api/folders/{id}` | `{nome}` | 200 `{id, nome, parentId}` · 400 · 403 · 404 |
| `DELETE /api/folders/{id}` | — | 204 · 403 · 404 |
| `POST /api/campaigns/{id}/documents` | `{titulo, folderId?}` | 201 documento · 400 · 404 |
| `GET /api/documents/{id}` | — | 200 documento · 404 |
| `PUT /api/documents/{id}` | `{titulo, conteudo, visibilidade: "privada" \| "publica", folderId?}` | 200 documento · 400 · 403 · 404 |
| `DELETE /api/documents/{id}` | — | 204 · 403 · 404 |
| `POST /api/campaigns/{id}/documents/move` | `{item: {tipo: "pasta" \| "documento", id}, destino: parentId \| null, antesDe: {tipo, id} \| null}` | 204 · 400 · 403 · 404 |
| `PUT /api/documents/{id}/diario` | `{marcado: true \| false}` | 200 documento · 400 · 403 · 404 · 409 |

**Formatos** (nenhum tem e-mail)

- **Árvore:** `{meus: [nó], outros: [{dono: {userId, nome, nick, avatarUrl, papel: "mestre" | "jogador"}, documentos: [nó de documento]}]}`.
  - Nó de pasta: `{tipo: "pasta", id, nome, itens: [nó]}`; nó de documento: `{tipo: "documento", id, titulo, visibilidade, atualizadoEm}`.
  - `meus` vem em árvore, na ordem manual.
  - `outros`, para o mestre: os documentos dos jogadores (privados e públicos); para o jogador: os públicos dos outros (mestre e jogadores). Sem pastas, agrupados por dono: o mestre primeiro, depois os jogadores na ordem em que entraram; grupo sem documento não aparece; em cada grupo, do atualizado mais recentemente para o mais antigo.
- **Documento:** `{id, campanhaId, titulo, conteudo, visibilidade, diario, pasta: {id, nome} | null, caminho: [{id, nome}] | null, dono: {userId, nome, nick, avatarUrl}, podeEditar, criadoEm, atualizadoEm}`. `pasta` e `caminho` (as pastas da raiz até a do documento; `[]` na raiz) só vêm para o dono; para os outros, os dois são null. `podeEditar` é true só para o dono.

**Modelo** (migrations `AddDocumentos` e `AddDiarioEAvisosDeDocumento`)

- `folders`: `id`, `campaign_id` (FK cascade), `owner_id` (FK **restrict**, como em `characters`), `parent_id` (FK para `folders`, cascade; null = raiz), `nome` (até 80), `posicao`, `created_at`, `updated_at`. Índice `(campaign_id, owner_id)`.
- `documents`: `id`, `campaign_id` (FK cascade), `owner_id` (FK restrict), `folder_id` (FK cascade; null = raiz), `titulo` (até 120), `conteudo` JSONB, `visibilidade` (`privada`/`publica`), `posicao`, `publicado_em` (a primeira vez que ficou público; nunca volta a null), `aviso_edicao_em` (o último aviso nº 28 ou 29), `diario` (bool), `created_at`, `updated_at`. Índice `(campaign_id, owner_id)` e o único parcial `ix_documents_diario` em `(campaign_id)` com `diario`.
- O `owner_id` restrict: pastas e documentos só trocam de dono ou somem pela decisão do mestre na [saída de player](#saída-de-player).

**Regras**

1. Cada usuário (mestre ou jogador) tem a própria árvore na campanha. Só o dono cria, edita, move e exclui.
2. **O mestre só vê:** ele vê tudo dos jogadores (documentos privados e públicos e as pastas), mas não altera (403). O jogador vê os próprios e os documentos públicos dos outros, sem as pastas deles; tentar alterar um público de outro dá 403. Qualquer outro caso, e quem não é membro, dá 404.
3. **No máximo 2 níveis de pastas:** a pasta fica na raiz ou dentro de uma pasta da raiz. Criar ou mover passando disso dá 400 ("Aqui não cabe mais um nível de pastas"), inclusive mover para dentro de outra uma pasta que já tem subpastas. Pasta para dentro dela mesma (ou de uma filha) dá 400.
4. `parentId`, `folderId` e `destino` precisam ser uma pasta do próprio usuário na mesma campanha (400).
5. Documento novo nasce privado, com `conteudo` = `{"type":"doc","content":[]}`.
6. `conteudo` é o JSON do TipTap: um objeto com `"type":"doc"`, até 1 MB serializado (400).
7. Salvar é `PUT` do documento inteiro; vale a última gravação. Dois `PUT` ao mesmo tempo gravam um depois do outro (`SELECT ... FOR UPDATE`).
8. Excluir a pasta apaga tudo dentro (subpastas e documentos, em cascata) e as imagens desses documentos.

**Ordem manual**

1. Pastas e documentos do mesmo nível (mesmo dono e mesma pasta-mãe) dividem uma única sequência de `posicao`; no empate, o mais antigo vem primeiro.
2. Item novo e documento que muda de pasta pelo `PUT` vão para o fim do nível.
3. `POST .../documents/move`: só itens do próprio usuário. O item vai para o `destino` antes de `antesDe` (que precisa estar no destino; senão 400), ou para o fim, com `antesDe` null. O nível de destino é renumerado (0, 1, 2...) na transação.
4. Criar, salvar e mover travam a árvore do dono na campanha (advisory lock) até o fim da transação.

**Imagens**

1. Sobem pelo [`POST /api/uploads/sign`](#uploads) com `tipo: "documento"` (mesmo bucket, mesmos tipos, 5 MB). Path: `documents/{userId}/{guid}.{ext}`.
2. No conteúdo, cada imagem é um nó `image` do TipTap com `attrs.src` = `publicUrl`. O servidor tira o path da URL.
3. Imagem **nova** (que não estava na versão anterior do documento) precisa estar na pasta do dono do documento; URL de fora do storage ou da pasta de outro usuário dá 400. As que já estavam continuam aceitas (por isso as imagens dos documentos integrados na saída de player seguem valendo para o mestre).
4. Depois do commit: no `PUT`, as imagens que saíram do conteúdo; no `DELETE` do documento ou da pasta, na remoção do jogador com `excluir` e na exclusão da campanha, as imagens dos documentos apagados. **Só é apagada a imagem que nenhum outro documento ainda usa** (o mesmo path pode estar em mais de um documento, por exemplo depois de copiar e colar). Falha ao apagar só vai para o log.

**Diário da campanha**

1. Só o mestre marca (jogador: 403), e só um documento **dele** e **público** (400). Desmarcar é sempre aceito.
2. Um por campanha: marcar um novo desmarca o anterior na mesma transação. Duas marcações ao mesmo tempo batem no índice único (23505) e dão 409.
3. O documento perde a marca sozinho se ficar privado ou for excluído (ou a pasta dele).
4. O detalhe da campanha traz `diario: {id, titulo}` (veja [Campanhas](#campanhas)).

**Avisos** (pelo `INotificador`, só sininho; veja [Notificações](#notificações)), para todos os membros menos o autor:

| Nº | Tipo | Quando |
| --- | --- | --- |
| 28 | `documento_publicado` | o documento fica público pela primeira vez (`publicado_em` era null). Grava `aviso_edicao_em`. |
| 29 | `documento_editado` | ao salvar um documento público que já tinha sido publicado, se `titulo` ou `conteudo` mudaram e `aviso_edicao_em` é null ou tem mais de 1 hora. Grava `aviso_edicao_em`. |

- Voltar para privado não avisa. Ficar público de novo depois de já publicado segue a regra do 29 (sem mudança de título ou conteúdo, não avisa).
- O conteúdo é comparado pelo valor do JSON (o JSONB devolve as chaves em outra ordem).

**Atividade recente:** `documento_publicado` (`{documentoId, titulo}`, com o autor), gravada na mesma transação, quando o documento fica público pela primeira vez.

**Tempo real:** `DocumentChanged` no `CampaignHub` (veja [CampaignHub](#campaignhub)).

| Ação | `acao` | Para quem |
| --- | --- | --- |
| criar pasta, renomear, mover, excluir | `criado`, `alterado`, `movido`, `excluido` | o dono e o mestre |
| criar documento | `criado` | o dono e o mestre (nasce privado) |
| salvar, mover, excluir documento | `alterado`, `movido`, `excluido` | o grupo da campanha se era público antes ou ficou público depois; senão, o dono e o mestre |
| marcar ou desmarcar diário | `alterado` (para o marcado e para o que perdeu a marca) | o grupo da campanha |
| excluir pasta com documentos públicos dentro | além do evento da pasta, `excluido` de cada documento público | o grupo da campanha |

Regras em `PastaService`, `DocumentoService` e `ArvoreDeDocumentos`; quem vê e quem mexe em `AcessoAosDocumentos`; imagens em `ImagensDosDocumentos`; repositório `DocumentoRepository` (que também implementa a porta `IDocumentosDaCampanha` do detalhe e da exclusão da campanha).

## Rolagens

Rolagens de dados da campanha, **sorteadas no servidor** (`RandomNumberGenerator`), e a bandeja da mesa (quem está com ela aberta, modo, espera e pedido de teste). Ninguém edita nem apaga uma rolagem: só a limpeza automática de 7 dias. Todos os endpoints exigem `Authorization: Bearer` (401 sem token), e **todas as listas só mostram os últimos 7 dias**.

| Endpoint | Quem | Entrada | Saída |
| --- | --- | --- | --- |
| `POST /api/campaigns/{id}/rolls` | membros | `{characterId?, origem: "ficha" \| "bandeja", descricao?, formula, modo?, visibilidade?, teste?: {tipo, chave}, pedidoId?}` | 201 rolagem (sempre com os valores) · 400 · 403 · 404 · 409 · 429 |
| `GET /api/characters/{id}/rolls?cursor=&limit=` | dono da ficha e mestre | — | 200 `{itens: [rolagem], proximoCursor}` · 400 · 404 |
| `GET /api/campaigns/{id}/rolls/feed?limit=` | membros | — | 200 `[{tipo: "rolagem", rolagem} \| {tipo: "pedido", pedido}]` · 400 · 404 |
| `GET /api/campaigns/{id}/rolls?cursor=&limit=&characterId=&userId=&livre=&teste=&dia=` | mestre (painel) | — | 200 `{itens: [rolagem], proximoCursor}` · 400 · 403 · 404 |
| `PUT /api/campaigns/{id}/tray` | mestre | `{modo: "livre" \| "so_quando_pedido" \| "pausada"}` | 200 `{modo}` · 400 · 403 · 404 |
| `POST /api/campaigns/{id}/roll-requests` | mestre | `{teste: {tipo, chave, rotulo}, userIds[], cd?}` | 201 pedido · 400 · 403 · 404 · 409 já tem um aberto |
| `POST /api/campaigns/{id}/roll-requests/{rid}/close` | mestre | — | 204 · 403 · 404 · 409 já encerrado |
| `GET /api/campaigns/{id}/roll-requests/current` | membros | — | 200 pedido aberto, ou `null` · 404 |

**Formatos** (nenhum tem e-mail)

- **Rolagem:** `{id, campanhaId, autor: {userId, nome, nick, avatarUrl}, personagem: {id, nome} | null, origem, descricao, formula, formulaFinal, modo, visibilidade, teste: {tipo, chave} | null, resultados, total, criadaEm}`.
  - `personagem` é null na rolagem livre. O `nome` é o de quando rolou; se a ficha foi excluída depois, `id` vem null.
  - `formula` é como foi enviada; `formulaFinal`, como foi rolada: sem espaços, em minúsculas e com a vantagem ou a desvantagem aplicada.
  - `resultados`, na ordem da fórmula: `{notacao, lados, dados: [{valor, descartado, explodido, rerrolado, valorAntes?}], subtotal}` em cada termo de dado e `{constante}` em cada número. Os dados vêm na ordem em que foram lançados (cada explosão logo depois do dado que explodiu), para o dado 3D (dice-box-threejs com resultado predeterminado) cair nos mesmos números.
- **Rolagem oculta, para quem não é o mestre:** os mesmos campos, mas `resultados` é só `[{lados, quantidade}]` de cada termo de dado (a quantidade da fórmula: as explosões não contam, porque revelariam o resultado) e `total` é null. Vale para **toda** resposta e **todo** evento que um jogador recebe: os valores nunca saem do servidor.
- **Pedido:** `{id, teste: {tipo, chave, rotulo}, status: "aberto" | "encerrado", chamados: [{userId, nome, nick, avatarUrl, rolagem: {id, total} | null, sucesso?}], cd?, criadoEm, encerradoEm}`. Os chamados vêm em ordem de nome. **`cd` e `sucesso` (total ≥ CD) só existem na versão do mestre**: os jogadores nunca recebem essas chaves.
- **Detalhe da campanha:** o campo `bandeja: {modo, abertaPor: [{userId, nome, nick, avatarUrl}], pedido: pedido aberto | null}` (veja [Campanhas](#campanhas)), com a mesma regra da CD.

**Modelo** (migrations `AddRolagens` e `AddBandeja`)

- `dice_rolls`: `id`, `campaign_id` (FK cascade), `user_id` (quem rolou; FK cascade), `character_id` (FK set null; null = rolagem livre), `personagem_nome` (snapshot), `origem` (`ficha`/`bandeja`), `descricao` (até 120), `formula` (até 100), `formula_final`, `modo` (`normal`/`vantagem`/`desvantagem`), `visibilidade` (`publica`/`oculta_mestre`), `teste` JSONB `{tipo, chave}`, `pedido_id` (FK para `roll_requests`, set null), `resultados` JSONB, `total`, `created_at`. Índices `(campaign_id, created_at desc)`, `(character_id, created_at desc)` e `created_at`.
- `roll_requests`: `id`, `campaign_id` (FK cascade), `criado_por` (FK cascade), `teste` JSONB `{tipo, chave, rotulo}`, `cd` (opcional), `status` (`aberto`/`encerrado`), `created_at`, `encerrado_em`. Índice único parcial `ix_roll_requests_aberto` em `campaign_id` com `status = 'aberto'`: um pedido aberto por campanha.
- `roll_request_targets`: `request_id` (FK cascade), `user_id` (FK cascade), `roll_id` (FK set null), PK `(request_id, user_id)`.
- `campaigns.modo_bandeja` (`livre`/`so_quando_pedido`/`pausada`), padrão `livre`.

**Fórmula** (`FormulaDeDados`). Sem diferença de maiúsculas e minúsculas; espaços ignorados.

1. Termo de dado `NdM`: N de 1 a 50 (omitido = 1) e M em 4, 6, 8, 10, 12, 20 e 100 (os dados do 3D). `d100` é um dado de 1 a 100.
2. Modificadores do termo, **nesta ordem** quando houver mais de um:
   - `rX`: rerrola uma vez cada dado com resultado ≤ X e fica o novo (`rerrolado: true`, `valorAntes`). X vai de 1 a M−1.
   - `!`: explode: cada dado que tira o máximo rola mais um, que soma (`explodido: true`), até 10 explosões por dado. Os dados de explosão não são rerrolados.
   - `khX` / `klX`: mantém os X maiores / menores (X de 1 a N); os outros ficam `descartado: true`. As explosões contam como dados.
3. Inteiros, `+ - *` (só entre dois termos: não há sinal de menos na frente) e parênteses, com a precedência normal.
4. **Limites:** fórmula até 100 caracteres; até 50 dados no total antes das explosões e rerrolagens; até 200 dados lançados (conferido ao rolar); total que caiba num inteiro.
5. **Vantagem / desvantagem** (`modo`): a fórmula precisa ter exatamente um `1d20` (ou `d20`) sem modificadores, trocado por `2d20kh1` / `2d20kl1` na `formulaFinal`. Sem ele, 400. Vale só para aquela rolagem.
6. Fórmula inválida ou acima de um limite: **400** com as extensões `posicao` (1 = primeiro caractere da fórmula enviada; o tamanho + 1 = o fim) e `motivo`.

**Quem rola** (na ordem em que o `POST /rolls` confere)

1. Só membros (404 para os outros). Com `characterId`: ficha de outra campanha, 404; ficha de outra pessoa, 403 (o jogador rola só com as dele; o mestre, só com as dele, os NPCs). Sem `characterId`: rolagem livre, de qualquer membro, por `ficha` ou `bandeja`.
2. `visibilidade`: `publica` (padrão) ou `oculta_mestre`, só do mestre (403) e só com `origem: "bandeja"` (400). `secreta` não existe nesta versão (400).
3. **Resposta a um pedido** (`pedidoId`): precisa de `characterId` (400 `pedido_sem_ficha`) e é sempre pública (400 `pedido_publica`). Veja abaixo.
4. **Modo da bandeja** (vale para `ficha` e `bandeja`, com ficha ou livre; **o mestre nunca é barrado**): em `livre`, todos rolam; em `so_quando_pedido` e `pausada`, o jogador só rola respondendo a um pedido aberto em que foi chamado. Fora disso, **409** com a extensão `codigo`: `bandeja_pausada` ou `fora_do_pedido`.
5. Fórmula (400, acima).
6. Na transação: o pedido (travado com `SELECT ... FOR UPDATE`) e a espera (abaixo).

**Espera de 4 s** (só `origem: "bandeja"`, para todos, inclusive o mestre): conferida no servidor pela última rolagem de bandeja daquele usuário na campanha, com uma trava (`pg_advisory_xact_lock`) por usuário e campanha, para duas requisições ao mesmo tempo conferirem uma depois da outra. Antes dos 4 s: **429** com o header `Retry-After` e as extensões `aguardeSegundos` e `codigo: "aguarde"`. Pela ficha, não há espera.

**Pedido de teste**

1. Só o mestre cria. `teste.tipo` em `pericia`, `atributo`, `salvaguarda` ou `iniciativa`; `chave` (até 50) e `rotulo` (até 80) obrigatórios; `cd` de 1 a 99, opcional. `userIds` com pelo menos 1, todos jogadores da campanha: senão, 400 com `recusados: [{userId, motivo: "nao_e_jogador"}]`.
2. Um aberto por campanha: outro dá **409** (dois ao mesmo tempo batem no índice, 23505, e também dão 409).
3. **Responder:** `POST /rolls` com `pedidoId`, valendo em qualquer modo e por `ficha` ou `bandeja` (a espera continua valendo na bandeja). Pedido de outra campanha: 404. Senão, com `codigo`: encerrado, 409 `pedido_encerrado`; quem rola não foi chamado (inclusive o mestre), 409 `nao_chamado`; já rolou, 409 `ja_rolou`; `teste` diferente do pedido (tipo e chave), 400 `teste_diferente`.
4. Ao gravar a rolagem, o `roll_id` do chamado é preenchido; quando **todos os chamados rolaram, o pedido encerra sozinho na mesma transação**.
5. **Encerrar** (`close`): só o mestre; já encerrado, 409.

**Listas**

1. **Histórico da ficha:** dono e mestre (para os outros, 404, como a ficha). Mais recentes primeiro; `limit` padrão 50, máximo 100.
2. **Feed** (histórico curto da bandeja): rolagens e pedidos encerrados da campanha, misturados pela data (`criadaEm` da rolagem; `encerradoEm` do pedido). No empate, o pedido vem antes da rolagem que o encerrou. `limit` (padrão 20, máximo 50) conta os dois. Ocultas mascaradas e pedido sem CD para os jogadores.
3. **Painel do mestre:** `characterId`, `userId`; `livre=true` só as sem ficha (`false`, só as com ficha); `teste` filtra por texto na `descricao`, sem diferenciar maiúsculas (o banco não tem a extensão `unaccent`, então os acentos contam); `dia` (`yyyy-MM-dd`) no fuso de `Agenda:FusoHorario`. `limit` padrão 50, máximo 100.
4. As listas com cursor seguem o padrão das notificações: `created_at` decrescente com desempate pelo `id`, cursor opaco `Base64Url("{ticks}:{id}")` (`CursorDeRolagens`), `proximoCursor` null na última página, cursor ou `limit` inválido dá 400. Acima do máximo vira o máximo.

**Bandeja aberta**

- O front chama `OpenTray(campanhaId)` e `CloseTray(campanhaId)` no `CampaignHub` (veja [CampaignHub](#campaignhub)). O usuário conta como presente se pelo menos uma conexão dele está com a bandeja aberta. Desconectar ou ser removido da campanha tira da bandeja.
- Quem está com a bandeja fechada não recebe as rolagens dos outros (só as próprias).

**Tempo real** (no `CampaignHub`, só depois de gravar; falha ao empurrar só vira log)

| Evento | Quando | Para quem | Payload |
| --- | --- | --- | --- |
| `RollCreated` | rolagem gravada | quem rolou (`Clients.User`), o mestre (`campaign:{id}:mestre`, e as conexões dele com a bandeja aberta fora desse grupo) e `campaign:{id}:bandeja` | a rolagem; completa para quem rolou e para o mestre, mascarada na oculta para os jogadores da bandeja |
| `TrayPresenceChanged` | a lista de quem está com a bandeja aberta mudou (abrir, fechar, desconectar, remoção) | `campaign:{id}` | `{campaignId, usuarios: [{userId, nome, nick, avatarUrl}]}` |
| `TrayModeChanged` | `PUT /tray` que mudou o modo | `campaign:{id}` | `{campaignId, modo}` |
| `RollRequestChanged` | pedido criado, respondido ou encerrado (pelo mestre, sozinho ou na remoção) | completo para `campaign:{id}:mestre`; sem `cd`/`sucesso` para as outras conexões de `campaign:{id}` | `{pedido}` |

- **Ninguém recebe a mesma rolagem duas vezes:** quem rolou recebe só pelo `Clients.User`, e as conexões dele e do mestre ficam de fora do envio para a bandeja (`GroupExcept`). O mestre não recebe a versão sem CD do pedido.
- Emissão em `EventosDasRolagens` (porta `IRolagemTempoReal`, implementada por `HubRolagemTempoReal`) e `EventosDaBandeja` (porta `IBandejaTempoReal`, implementada por `HubBandejaTempoReal`). A presença vem da porta `IPresencaNaBandeja`, implementada pela `ConexoesNaCampanha`.

**Saída de player:** na remoção, o jogador sai dos chamados do pedido aberto; se não sobrar ninguém, ou se todos os que sobraram já rolaram, o pedido encerra (sai o `RollRequestChanged`). As conexões dele saem do grupo da bandeja e, se ele estava com ela aberta, sai o `TrayPresenceChanged`.

**Limpeza:** o job recorrente diário `limpeza-de-rolagens` (`LimpezaDeRolagens`), às **04:00 no fuso de `Agenda:FusoHorario`**, apaga em lotes de 1000 os pedidos (abertos ou encerrados, com os chamados) e as rolagens com `created_at` de mais de **7 dias**. Veja [Jobs](#jobs-hangfire).

Regras no `RolagemService`, `PedidoDeTesteService` e `BandejaService` (que implementa a porta `IBandejaDaCampanha` do detalhe da campanha); respostas e ocultação no `RespostasDasRolagens`; repositório `RolagemRepository`.

## Notificações

Um serviço central, o `Notificador` (`INotificador.NotificarAsync(userId, aviso, emailDestino?)`), decide os canais de cada tipo, grava o sininho e manda o e-mail. Contas, Taberna e Campanhas só chamam esse serviço; ninguém mais manda e-mail direto.

- Cada tipo é um record (`Aviso`): `BoasVindas`, `RedefinicaoDeSenha(link)`, `SenhaAlterada`, `EmailAlterado(emailNovo)`, `ConfirmacaoDeEmail(link)`, `AmizadeRecebida(...)`, `AmizadeAceita(...)`, `AmizadeRecusada(...)`, `ConviteRecebido(...)`, `ConviteAceito(...)`, `ConviteRecusado(...)`, `ConviteCancelado(...)`, `JogadorEntrou(...)`, `SaidaSolicitada(...)`, `SaidaRespondida(...)`, `RemovidoDaCampanha(...)`, `CampanhaEditada(...)`, `CampanhaExcluida(...)` e os da agenda: `ConvidadoParaSessao`, `SessaoAlterada`, `SessaoCancelada`, `RemovidoDaSessao`, `RespostaDeSessao`, `ConflitoDeHorario`, `LembreteDe24h` e `LembreteDe1h`, e os de documentos: `DocumentoPublicado` e `DocumentoEditado`.
- O `emailDestino` é para quando o e-mail não vai para o endereço atual do usuário: o antigo no nº 4 e o novo na confirmação.

**Matriz** (`MatrizDeNotificacoes`, o único lugar com os canais):

| Tipo | Nº | Sininho | E-mail | Para quem | `dados` |
| --- | --- | --- | --- | --- | --- |
| `boas_vindas` | 1 | sim | fila | o próprio usuário | `{}` |
| `redefinicao_senha` | 2 | — | **direto** | o próprio usuário | — |
| `senha_alterada` | 3 | — | fila | o próprio usuário | — |
| `email_alterado` | 4 | — | fila | o e-mail **antigo** | — |
| `confirmacao_email` | — | — | **direto** | o e-mail novo | — |
| `amizade_recebida` | 5 | sim | fila | destinatário do pedido | `{pedidoId, deUserId, deNome, deNick}` |
| `amizade_aceita` | 6 | sim | — | quem enviou o pedido | `{userId, nome, nick}` |
| `amizade_recusada` | 7 | sim | — | quem enviou o pedido | `{userId, nome, nick}` |
| `convite_recebido` | 9 | sim | fila | o convidado | `{conviteId, campanhaId, campanhaNome, mestreNome, mestreNick}` |
| `convite_aceito` | 10 | sim | — | o mestre | `{conviteId, campanhaId, campanhaNome, userId, nome, nick}` |
| `convite_recusado` | 11 | sim | — | o mestre | `{conviteId, campanhaId, campanhaNome, userId, nome, nick}` |
| `convite_cancelado` | 12 | sim | — | o convidado (cancelado pelo mestre, amizade desfeita ou campanha excluída) | `{campanhaId, campanhaNome}` |
| `jogador_entrou` | 13 | sim | fila | os outros jogadores | `{campanhaId, campanhaNome, userId, nome, nick}` |
| `saida_solicitada` | 14 | sim | fila | o mestre | `{pedidoId, campanhaId, campanhaNome, userId, nome, nick, mensagem}` |
| `saida_respondida` | 15 | sim | fila | o jogador do pedido | `{pedidoId, campanhaId, campanhaNome, resultado: "aprovada" \| "recusada", motivo}` (`motivo` só na recusa, e pode ser null) |
| `removido_da_campanha` | 16 | sim | fila | o jogador removido sem pedido | `{campanhaId, campanhaNome, mestreNome}` |
| `campanha_editada` | 17 | sim | — | os jogadores (não o mestre) | `{campanhaId, campanhaNome}` |
| `campanha_excluida` | 18 | sim | fila | os jogadores (não o mestre) | `{campanhaNome, mestreNome}` |
| `sessao_convite` | 19 | sim | fila | o convidado | `{sessaoId, titulo, campanhaId, campanhaNome, mestreNome, mestreNick, inicio, duracaoMin}` |
| `sessao_alterada` | 20 | sim | fila | os convidados | `{sessaoId, titulo, campanhaId, campanhaNome, inicio, duracaoMin}` |
| `sessao_cancelada` | 21 | sim | fila | os convidados | `{sessaoId, titulo, campanhaId, campanhaNome, inicio, duracaoMin}` |
| `sessao_removido` | 22 | sim | fila | quem saiu da lista | `{sessaoId, titulo, campanhaId, campanhaNome, inicio, duracaoMin}` |
| `sessao_resposta` | 23 | sim | fila | o mestre | `{sessaoId, titulo, campanhaId, campanhaNome, inicio, duracaoMin, userId, nome, nick, status, motivo}` |
| `sessao_lembrete_24h` | 24 | — | fila | convidados com vou/talvez | — |
| `sessao_lembrete_1h` | 25 | — | fila | convidados com vou/talvez | — |
| `documento_publicado` | 28 | sim | — | os membros, menos o autor | `{documentoId, titulo, campanhaId, campanhaNome, nome, nick}` (`nome` e `nick` do autor) |
| `documento_editado` | 29 | sim | — | os membros, menos o autor | `{documentoId, titulo, campanhaId, campanhaNome, nome, nick}` |
| `sessao_conflito` | 26 | sim | — | o próprio usuário | `{sessaoId, titulo, campanhaId, campanhaNome, inicio, duracaoMin, conflitoComId, conflitoComTitulo, conflitoComCampanhaId, conflitoComCampanhaNome, conflitoComInicio, conflitoComDuracaoMin}` |

- O amigo removido (nº 8) não tem tipo: ninguém é avisado.
- O front monta o texto: a API guarda e devolve só `tipo` e `dados`. Os `dados` levam os ids e os nomes **de quando a notificação foi criada** (não são atualizados se a pessoa mudar o nome ou o nick).
- Tabela `notifications`: `id`, `user_id` (FK para `users`, cascade), `tipo`, `dados` (JSONB), `lida_em`, `created_at`. Índice `(user_id, created_at desc, id)`.

**Endpoints** (todos com Bearer, 401 sem token; cada usuário só vê as dele, e a de outro usuário dá 404, sem revelar que existe):

| Endpoint | Saída |
| --- | --- |
| `GET /api/notifications?naoLidas=&cursor=&limite=` | 200 `{itens: [{id, tipo, dados, lida, criadoEm}], proximoCursor}` · 400 cursor ou limite inválido |
| `GET /api/notifications/unread-count` | 200 `{total}` |
| `POST /api/notifications/{id}/read` | 204 (idempotente) · 404 |
| `POST /api/notifications/read-all` | 204 |
| `DELETE /api/notifications/{id}` | 204 · 404 |

**Paginação** (`GET /api/notifications`)

1. As mais novas primeiro: `created_at` decrescente, com desempate pelo `id`, na mesma ordem do índice.
2. `limite`: padrão 20, máximo 50 (acima de 50 vira 50). Menor que 1 ou não numérico dá 400.
3. O cursor é opaco: `Base64Url("{ticks do created_at}:{id}")` do último item da página (`CursorDeNotificacoes`). A próxima página vem com `?cursor=<proximoCursor>`.
4. É paginação por chave (o que vem depois de `created_at`/`id`), então notificações novas chegando no topo não fazem a página seguinte repetir nem pular itens.
5. `proximoCursor` vem null na última página. Cursor que não decodifica dá 400.
6. `naoLidas=true` filtra na consulta (`lida_em` nulo).

Nos testes, `NotificacoesDeTeste` grava notificações direto no banco, com o `created_at` controlável (`CriarNotificacaoAsync`), e lê as do usuário (`NotificacoesNoBancoAsync`).

## Tempo real

SignalR (sem backplane: a API roda numa VM só). São dois hubs, os dois com `[Authorize]` e a mesma autenticação:

- `NotificationHub`, em **`/hubs/notifications`**: o sininho. O cliente não chama nenhum método; o hub só empurra os eventos para o usuário.
- `CampaignHub`, em **`/hubs/campaign`**: o que muda numa campanha aberta. Veja [CampaignHub](#campaignhub).

**Autenticação**

- É o mesmo JWT da API. No navegador, o WebSocket não manda header, então o token vai na query: `/hubs/notifications?access_token=<token>` ou `/hubs/campaign?access_token=<token>` (no `@microsoft/signalr`, use o `accessTokenFactory`).
- A query `access_token` **só vale em caminhos que começam com `/hubs`** (`JwtBearerEvents.OnMessageReceived`). Num endpoint REST ela é ignorada, e sem header dá 401.
- Token ausente, inválido ou expirado: a conexão é recusada (401 no negotiate).
- O token não vai para o log. O único log que imprime a URL com a query é o de início e fim de requisição (`Microsoft.AspNetCore.Hosting.Diagnostics`). O `Program` trava esse log em `Warning`, mesmo que a configuração suba `Microsoft.AspNetCore` para Information.
- **O front precisa reconectar com um token novo depois do refresh:** o access token vale 15 min, e a conexão aberta não troca de token sozinha.

**Destino:** `Clients.User(userId)`, com o `UsuarioPeloSub` (`IUserIdProvider`) lendo a claim `sub`. Todas as conexões do usuário recebem: várias abas e vários aparelhos.

**Eventos** (payload em camelCase; saem só **depois** de gravar no banco):

| Evento | Quando | Payload |
| --- | --- | --- |
| `NotificationCreated` | o serviço central grava uma notificação no sininho | o item no mesmo formato do `GET /api/notifications`: `{id, tipo, dados, lida, criadoEm}` |
| `UnreadCount` | depois de criar, ler, ler todas ou apagar | `{total}` (recontado no banco) |
| `NotificationRead` | `POST /api/notifications/{id}/read` que mudou o estado | `{id}` |
| `NotificationsReadAll` | `POST /api/notifications/read-all` | `{}` |
| `NotificationDeleted` | `DELETE /api/notifications/{id}` | `{id}` |

- Ler de novo uma notificação já lida não manda nada: nem `NotificationRead` nem `UnreadCount`.
- Ação na notificação de outro usuário (404) não manda nada para ninguém.
- A emissão fica num lugar só, o `EventosDoSininho` (Application), usado pelo `Notificador` e pelo `NotificacoesService`. A porta é a `INotificacoesTempoReal`, implementada na Api por `HubNotificacoesTempoReal` (`IHubContext<NotificationHub>`).
- **Falha ao empurrar não quebra a requisição:** o `EventosDoSininho` loga um Warning (só o nome do evento, sem dados pessoais) e segue. O que foi gravado aparece no `GET`.
- CORS: os hubs usam a mesma policy `Front`, com credenciais.

### CampaignHub

**O front entra no grupo ao abrir a campanha e sai ao fechar.** Sem `JoinCampaign`, a conexão não recebe nada da campanha.

| Método (o cliente chama) | O que faz |
| --- | --- |
| `JoinCampaign(campanhaId)` | Só o mestre ou um jogador, conferido a cada chamada. Põe a conexão no grupo `campaign:{id}` e, se for o mestre, também no `campaign:{id}:mestre`. Quem não participa, ou campanha inexistente, recebe `HubException` com a mensagem genérica "Campanha não encontrada" (não revela que a campanha existe). |
| `LeaveCampaign(campanhaId)` | Tira a conexão dos dois grupos. Não dá erro se ela não estava neles. |
| `OpenTray(campanhaId)` | Abre a bandeja: a mesma checagem do `JoinCampaign` (e a mesma `HubException`), e a conexão entra no grupo `campaign:{id}:bandeja`. Se era a primeira conexão do usuário com a bandeja aberta, sai o `TrayPresenceChanged`. |
| `CloseTray(campanhaId)` | Tira a conexão do grupo da bandeja. Não dá erro se ela não estava nele. Se era a última conexão do usuário com a bandeja aberta, sai o `TrayPresenceChanged`. |

- Os grupos são por conexão: cada aba (ou aparelho) entra no seu. Os nomes ficam em `GruposDaCampanha` (`Todos(id)`, `Mestre(id)` e `Bandeja(id)`).
- Depois de reconectar (por exemplo, com o token novo do refresh), o front chama `JoinCampaign` de novo: a conexão nova não está em grupo nenhum.

**Eventos** (payload em camelCase; saem só **depois** de gravar no banco; nenhum leva e-mail):

| Evento | Quando | Para quem | Payload |
| --- | --- | --- | --- |
| `MemberChanged` | aceite de convite (o jogador entrou) ou remoção (saiu) | `campaign:{id}` | `{campanhaId, tipo: "entrou" \| "saiu", membro}`, com `membro` no formato do `GET /campaigns/{id}/members`: `{userId, nome, nick, avatarUrl, papel, entrouEm, ficha, presenca}` |
| `CampaignUpdated` | `PUT /campaigns/{id}` que mudou algo | `campaign:{id}` | `{id, nome, descricao, sistema: {slug, nome}, capaUrl, bannerUrl}`, sem `papel` (o evento é igual para todos) |
| `CampaignDeleted` | `DELETE /campaigns/{id}` | `campaign:{id}` | `{campanhaId, campanhaNome}` |
| `CharacterUpdated` | `PATCH /characters/{id}` com sucesso | só o dono da ficha e o mestre (`Clients.Users`, todas as conexões deles) | `{characterId, campanhaId, patch, atualizadoEm}`, com `patch` exatamente o merge patch aplicado |
| `CharacterDeleted` | `DELETE /characters/{id}`; na remoção do jogador, cada ficha excluída | só o dono da ficha e o mestre (`Clients.Users`); na remoção, só o mestre | `{characterId, campanhaId}` |
| `InvitesChanged` | convite criado (na criação da campanha ou depois), aceito, recusado ou cancelado (inclusive pela amizade desfeita) | só `campaign:{id}:mestre` | `{campanhaId, acao: "criado" \| "aceito" \| "recusado" \| "cancelado", convite: {id, status, convidado: {userId, nome, nick, avatarUrl}, criadoEm}}` |
| `SessionChanged` | sessão criada, alterada (algo mudou), convidados mudaram (inclusive na remoção do jogador, para cada sessão futura de que ele saiu), cancelada ou resposta que mudou algo | `campaign:{id}` | `{sessionId, campaignId, tipo: "criada" \| "alterada" \| "convidados" \| "cancelada" \| "resposta"}`; o front busca a sessão de novo |
| `DocumentChanged` | pasta ou documento criado, alterado, movido ou excluído; diário marcado ou desmarcado; documentos do jogador na remoção | pasta, ou documento privado antes e depois da ação: o dono (`Clients.User`) e `campaign:{id}:mestre`; documento público antes ou depois: `campaign:{id}` | `{campaignId, donoId, itemTipo: "pasta" \| "documento", itemId, acao: "criado" \| "alterado" \| "movido" \| "excluido"}`, sem título nem conteúdo; o front busca de novo |
| `RollCreated` · `TrayPresenceChanged` · `TrayModeChanged` · `RollRequestChanged` | rolagens e bandeja | veja [Rolagens](#rolagens) | veja [Rolagens](#rolagens) |
| `LeaveRequestChanged` | pedido de saída criado, cancelado, recusado ou aprovado (na remoção) | `campaign:{id}:mestre` e o jogador do pedido (`Clients.User`, todas as conexões dele, mesmo sem `JoinCampaign`) | `{campaignId, requestId, tipo: "criado" \| "cancelado" \| "recusado" \| "aprovado"}`; o front busca a lista (mestre) ou o detalhe (jogador) de novo |

- O `PUT` igual ao estado atual não manda `CampaignUpdated` (nem o aviso nº 17).
- Os jogadores não recebem `InvitesChanged`: os convites são só do mestre.
- `CharacterUpdated` e `CharacterDeleted` **não usam o grupo**: vão direto para o dono e o mestre, em todas as conexões deles no `CampaignHub`, mesmo sem `JoinCampaign`. Os outros jogadores nunca recebem, mesmo com a campanha aberta. Na ficha de NPC o dono é o mestre, e ele recebe uma vez só. A emissão fica no `EventosDaFicha`, com a porta `IFichaTempoReal` (implementada por `HubFichaTempoReal`), e uma falha ao empurrar só vira log, como nos eventos de campanha.
- `DocumentChanged` em documento do mestre (ou pasta dele) vai só pelo `Clients.User` do mestre, uma vez. A emissão fica no `EventosDosDocumentos`, com a porta `IDocumentoTempoReal` (implementada por `HubDocumentoTempoReal`); falha ao empurrar só vira log.
- `JoinCampaign` confere de novo, depois de pôr a conexão nos grupos, se o usuário ainda é membro: se a remoção aconteceu no meio, a conexão sai dos grupos e recebe a mesma `HubException`.
- Na criação da campanha com convidados, ninguém está no grupo ainda, mas o `InvitesChanged` sai do mesmo jeito.
- Na exclusão, os convites pendentes apagados junto com a campanha não geram `InvitesChanged`: vale o `CampaignDeleted`. Depois dele, `JoinCampaign` na mesma campanha dá "Campanha não encontrada".
- A emissão fica num lugar só, o `EventosDaCampanha` (Application), usado pelo `CampanhaService` e pelo `ConviteService`. A porta é a `ICampanhaTempoReal`, implementada na Api por `HubCampanhaTempoReal` (`IHubContext<CampaignHub>`). Na amizade desfeita, a Taberna executa, depois de confirmar a transação, o que o `ConviteService` devolve (os avisos nº 12 e o `InvitesChanged`).
- **Falha ao empurrar não quebra a requisição:** o `EventosDaCampanha` loga um Warning (só o nome do evento, sem dados pessoais) e segue.
- Na remoção de um jogador, o `MemberChanged` "saiu" sai **antes** de tirar as conexões dele dos grupos, para ele também receber e fechar a campanha. Depois, as conexões dele saem dos dois grupos, e o `JoinCampaign` dá "Campanha não encontrada".
- **Conexões nos grupos:** o SignalR não lista quem está num grupo, então o `CampaignHub` anota as conexões em `ConexoesNaCampanha` (singleton, em memória) no `JoinCampaign` e no `OpenTray`, tira no `LeaveCampaign` e no `CloseTray` e esquece todas no `OnDisconnectedAsync` (as bandejas que ficaram sem conexão do usuário mandam o `TrayPresenceChanged`). Dá certo porque a API roda numa VM só, sem backplane; com mais de uma instância, isso precisaria ir para um backplane ou para o banco.

Nos testes, `ConexaoNoHub` abre a conexão num dos hubs (`AbrirAsync` com a rota) pelo TestServer, com transporte LongPolling e o token na query, sem header. Ele guarda os eventos recebidos e tem `EsperarAsync`/`NaoRecebeAsync`, com timeout curto, além de `EntrarNaCampanhaAsync`/`SairDaCampanhaAsync` para o hub de campanha. `TempoRealDeTeste.EntrarNaCampanhaAsync` abre e já entra no grupo. `TempoRealGravado` substitui o hub quando ninguém pode estar no grupo. `LogsCapturados` captura as linhas de log da API.

## Jobs (Hangfire)

Hangfire (`Hangfire.AspNetCore` + `Hangfire.PostgreSql`) com storage no mesmo Postgres, no schema `hangfire`, que a própria lib cria. Não há migration do EF para essas tabelas, e o Respawn dos testes não mexe nesse schema. O Hangfire puxa o `Newtonsoft.Json` 11.0.1, que tem vulnerabilidade conhecida; o `RPGuild.Infrastructure` fixa a 13.0.4.

- **Fila de e-mail** (`IFilaDeEmail`, implementada por `HangfireFilaDeEmail`): a requisição só enfileira e o job `EnvioDeEmailJob` envia. Se o envio falhar, o job loga o assunto e o destinatário mascarado (`MascaraDeEmail`, como no envio direto, sem o corpo) e deixa a exceção subir para o Hangfire tentar de novo (tentativas automáticas padrão). A mensagem inteira fica gravada nos argumentos do job, com o destinatário em claro, e aparece no painel.
- **Exceções com token:** `redefinicao_senha` e `confirmacao_email` **não passam pela fila**, porque o token não pode ficar nas tabelas do Hangfire. Eles saem na hora pelo `EnvioDeEmail`; se falhar, loga mascarado e não quebra (veja [E-mail](#e-mail)).
- **Lembretes de sessão:** `LembreteDeSessaoJob`, agendado (Scheduled) para 24h e 1h antes de cada sessão pelo `IAgendadorDeLembretes`. Veja [Sessões](#sessões).
- **Limpeza:** o job recorrente diário `limpeza-de-notificacoes` (`LimpezaDeNotificacoes`) apaga as notificações com `created_at` de mais de **90 dias**, lidas ou não. O `limpeza-de-rolagens` (`LimpezaDeRolagens`), às 04:00 no fuso de `Agenda:FusoHorario`, apaga em lotes os pedidos de teste e as rolagens com mais de **7 dias** (veja [Rolagens](#rolagens)). Os dois são registrados no `Program`.
- **Painel** em `/hangfire`, **só em Development** (e, pelo padrão do Hangfire, só para requisições locais). Em produção o painel não é mapeado.
- **Liga/desliga:** o Hangfire sobe em todos os ambientes, menos no `Testing`. A chave `Hangfire:Habilitado` força um ou outro.
- **Testes:** no `Testing`, a `RPGuildApiFactory` usa uma `FakeFilaDeEmail`, que "executa o job" na hora para o `FakeEmailSender` e engole a falha, como um job faria. Com `usarHangfire: true`, a factory sobe o Hangfire de verdade no container; os testes da fila (`FilaHangfireTests`) usam isso para conferir os jobs gravados.

## E-mail

E-mails em texto simples, em PT-BR, enviados por SMTP com MailKit (`SmtpEmailSender`) pelo Gmail, em dev e em produção. Os textos ficam todos em `src/RPGuild.Application/Notificacoes/EmailTemplates.cs`. Saem dezenove: boas-vindas (depois do register), redefinição de senha (no forgot-password), confirmação do novo e-mail (no `PUT /api/me/email`, para o endereço novo), e-mail alterado (no `confirm`, para o endereço **antigo**), senha alterada (no `PUT /api/me/password`), pedido de amizade (no `POST /api/friends/requests`, para o destinatário), convite de campanha (com o link `{Front:BaseUrl}/convites/{conviteId}`), jogador que entrou (com o link `{Front:BaseUrl}/campanhas/{campanhaId}`), campanha excluída (no `DELETE /api/campaigns/{id}`, para os jogadores), os quatro da saída de player (pedido de saída para o mestre e pedido recusado, com o link da campanha; pedido aprovado e removido pelo mestre, sem link) e os seis da agenda (convite para sessão, sessão alterada, sessão cancelada, removido da sessão, resposta para o mestre e o lembrete de 24h/1h), todos com o link `{Front:BaseUrl}/agenda?sessao={id}` e a data no fuso de `Agenda:FusoHorario`.

**Senha de app do Gmail**

1. Na conta Google que vai enviar, ative a verificação em duas etapas (myaccount.google.com/security).
2. Abra myaccount.google.com/apppasswords, crie uma senha de app (por exemplo "RPGuild") e copie os 16 caracteres.
3. Use essa senha em `Email__Senha`. A senha normal da conta não funciona por SMTP.

**Configuração**

| Chave | Valor | Onde |
| --- | --- | --- |
| `Email:Host` · `Email:Port` · `Email:UseStartTls` | `smtp.gmail.com` · `587` · `true` | `appsettings.json` |
| `Email:RemetenteNome` | `RPGuild` | `appsettings.json` |
| `Email:Usuario` | o endereço Gmail que envia | `.env` (dev) / `Email__Usuario` (produção) |
| `Email:Senha` | a senha de app | `.env` (dev) / `Email__Senha` (produção) |
| `Email:RemetenteEmail` | o endereço do remetente (o mesmo Gmail) | `.env` (dev) / `Email__RemetenteEmail` (produção) |

Em dev, as credenciais ficam no `.env` da raiz do monorepo, que está no `.gitignore`. Copie do `.env.example` e preencha `Email__Usuario`, `Email__Senha` e `Email__RemetenteEmail`. A API carrega o `.env` com o DotNetEnv **só em Development**. As variáveis de ambiente valem mais que o `.env`: ele só preenche o que o ambiente não definiu e não altera as variáveis do processo. Em produção, tudo vem de variáveis de ambiente. Nenhuma credencial vai para arquivo versionado.

**Comportamento**

- Sem `Email:Host`, `Email:Port`, `Email:Usuario`, `Email:Senha` ou `Email:RemetenteEmail`, a API **não sobe**, e a mensagem diz quais chaves faltam. Isso também vale para os comandos `dotnet ef`, que sobem a API em Development: o `.env` precisa estar preenchido.
- Os e-mails saem pelo [serviço central de notificações](#notificações): a maioria pela fila do [Hangfire](#jobs-hangfire), com novas tentativas, e os dois com token direto.
- Se o envio direto falhar (SMTP fora, senha errada...), a requisição **segue normalmente** (204 no forgot-password e no `PUT /api/me/email`). A falha vai para o log (`ILogger`) com o assunto e o destinatário mascarado (`ma***@gmail.com`; com 2 caracteres ou menos antes do `@`, `***@gmail.com`), sem o corpo, o token ou a senha. Isso fica em `EnvioDeEmail`.
- Nos testes, a `RPGuildApiFactory` troca o SMTP por um `FakeEmailSender`, que guarda as mensagens em memória (`factory.Emails.UltimaPara(email)`), e a fila por uma `FakeFilaDeEmail` (`factory.Fila`). O `SmtpEmailSender` não tem teste automatizado; ele é validado manualmente com o Gmail.

## Testes

- `RPGuild.UnitTests`: regras de Domain e Application, organizadas por módulo (`Contas/`, `Fichas/`, ...). `Arquitetura/` verifica a regra de dependência entre camadas (NetArchTest).
- `RPGuild.IntegrationTests`: endpoints, banco e EF Core. `Infra/` tem a `PostgresFixture` (container `postgres:17-alpine` reaproveitado entre execuções em dev, compartilhado pela coleção `Integration`, com as migrations já aplicadas e os dados limpos pelo Respawn) e a `RPGuildApiFactory` (ambiente `Testing`, `ConnectionStrings:Default` apontando para o container).
- Bibliotecas: xUnit, Shouldly, NSubstitute, NetArchTest, Testcontainers.

```bash
dotnet test RPGuild.sln                                       # tudo (precisa do Docker rodando)
dotnet test RPGuild.sln --filter FullyQualifiedName~UnitTests  # só os unitários, sem Docker
```

Regras de testes em [CONTRIBUTING.md](../CONTRIBUTING.md#testes).
