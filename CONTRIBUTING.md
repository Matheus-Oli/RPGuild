# Contribuindo

## Branches (Git Flow)

| Branch | Para quê | Sai de | Volta para |
| --- | --- | --- | --- |
| `main` | Produção. Cada merge aqui é um deploy. | — | — |
| `develop` | Integração do que está pronto para a próxima versão. | `main` | `main` (via release) |
| `feature/<descricao>` | Uma funcionalidade. | `develop` | `develop` |
| `release/<versao>` | Ajustes finais antes de publicar. | `develop` | `main` e `develop` |
| `hotfix/<descricao>` | Correção urgente em produção. | `main` | `main` e `develop` |

Exemplos: `feature/s1-auth-jwt`, `feature/s5-criacao-ficha`, `release/1.0.0`, `hotfix/login-refresh`.

## Commits (Conventional Commits)

```
<tipo>(<escopo>): <descrição no imperativo>
```

- Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`.
- Escopos: `web`, `api`, `docs`, `infra`, ou o módulo (`auth`, `campanhas`, `fichas`, `rolagens`, `agenda`, `documentos`, `taberna`, `notificacoes`).
- Exemplos: `feat(api): adiciona endpoint de rolagem`, `fix(web): corrige alinhamento das perícias na ficha`.

## Pull requests

- Todo código entra por PR, nunca direto em `main` ou `develop`.
- Título no padrão dos commits; descrição pelo template.
- O PR só entra com o CI verde (build e testes).
- Prefira squash merge em `feature/*` → `develop`, e merge commit em `release/*` e `hotfix/*`.

## Versionamento

SemVer (`MAJOR.MINOR.PATCH`), com tag em `main` a cada release (`v1.0.0`).

## Testes

- Os testes existentes ficam no repositório: `RPGuild.UnitTests` (domínio/aplicação) e `RPGuild.IntegrationTests` (endpoint, banco, EF Core, com Postgres real via Testcontainers; precisa do Docker rodando).
- Eles precisam passar antes de cada push: `dotnet test api/RPGuild.sln`.
- Os módulos novos não exigem testes novos nem TDD.
- Nunca use `git checkout -- <arquivo>`, `git restore` ou `git reset --hard` com trabalho não commitado: eles apagam o trabalho junto. Para guardar mudanças temporariamente, use `git stash` / `git stash pop`.
- O container de testes (`rpguild-tests-db`) é reaproveitado em dev: ele fica rodando entre as execuções, numa porta aleatória, e os dados são limpos (Respawn) ao subir a suíte. Não precisa de flag do Testcontainers. Em CI (`CI=true`) o container é sempre novo e removido no fim. Para recriar: `docker rm -f rpguild-tests-db`.

## PRs por módulo

- Uma feature branch por módulo do back (`feature/<modulo>`).
- Vários commits e pushes durante o módulo.
- PR para `develop` só quando o módulo fecha, com todos os testes verdes.

## Como rodar os testes

```bash
dotnet test api/RPGuild.sln                                       # tudo (precisa do Docker)
dotnet test api/RPGuild.sln --filter FullyQualifiedName~UnitTests  # só os unitários, sem Docker
```
