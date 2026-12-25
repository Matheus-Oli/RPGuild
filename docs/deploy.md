# RPGuild — Deploy

Passo a passo da **etapa 2** (colocar no ar). A etapa 1, deste repositório, já deixou tudo pronto: Dockerfile, `deploy/`, workflows e o proxy do Pages. Custo zero em todas as peças.

## Como as peças se encaixam

```
Navegador ──► Cloudflare Pages (site + Pages Functions)
                 │   /api/*  e  /hubs/*  (repassados, com o IP real em X-Forwarded-For)
                 ▼
            https://<subdominio>.duckdns.org  ──► Caddy (80/443, HTTPS automático)
                                                    ▼
                                                  API (.NET, contêiner, porta 8080)
                                                    ▼
                                             Supabase (Postgres + Storage)
```

- O navegador só fala com o endereço do site. O Pages repassa `/api` e `/hubs` para a VM, então o **cookie do refresh token é first-party** (`SameSite=Lax`) e não há CORS em produção.
- A imagem da API é publicada no GHCR (`ghcr.io/matheus-oli/rpguild-api`) pelo GitHub Actions, que depois entra na VM por SSH e atualiza os contêineres.

## Passo a passo

### 1. VM Oracle

1. Crie a instância (Always Free, Ampere A1 ARM ou AMD Micro). O script funciona em **Ubuntu** (22.04 ou 24.04) e em **Oracle Linux 9**; a VM do RPGuild é Oracle Linux 9 (usuário `opc`). A imagem da API é multi-arquitetura (amd64 e arm64).
2. No painel: **Networking → VCN → Security List** da sub-rede → **Add Ingress Rules**: origem `0.0.0.0/0`, TCP, portas `80` e `443` (e UDP `443` para HTTP/3, opcional).
3. Do seu computador, mande os dois arquivos e rode o setup (como o usuário normal: `opc` no Oracle Linux, `ubuntu` no Ubuntu):

   ```bash
   # Oracle Linux
   scp deploy/setup-vm.sh deploy/.env.example opc@<IP-DA-VM>:~/
   ssh opc@<IP-DA-VM> 'bash setup-vm.sh'

   # Ubuntu
   scp deploy/setup-vm.sh deploy/.env.example ubuntu@<IP-DA-VM>:~/
   ssh ubuntu@<IP-DA-VM> 'bash setup-vm.sh'
   ```

   O script é idempotente e detecta a distribuição pelo `/etc/os-release`. Ele instala Docker e Compose (apt no Ubuntu, dnf no Oracle Linux), cria 2 GB de swap (só se a RAM for menor que 2 GB), libera 80/443 no firewall da VM, cria `~/rpguild` com um `.env` a preencher e instala o cron do DuckDNS (a cada 5 minutos).

   - **Swap:** a VM Always Free AMD (VM.Standard.E2.1.Micro) tem 1 GB de RAM, por isso a swap.
   - **Firewall:** a Security List da Oracle (passo 2) e o firewall da VM são dois bloqueios diferentes, e os dois precisam liberar 80/443. O script cuida do firewall da VM: `firewalld` no Oracle Linux, `iptables` (persistente) no Ubuntu.
   - **SELinux:** no Oracle Linux ele fica ativo (enforcing). Por isso o Caddyfile é montado com `:ro,z` no `docker-compose.prod.yml`; em Ubuntu o `z` não faz nada.

### 2. DuckDNS

1. Em https://www.duckdns.org crie um subdomínio (ex.: `rpguild`) apontando para o IP da VM e guarde o **token**.
2. No `.env` da VM: `DOMAIN=rpguild.duckdns.org`, `DUCKDNS_SUBDOMAIN=rpguild`, `DUCKDNS_TOKEN=<token>`.
3. Confira: `tail ~/rpguild/duckdns.log` deve mostrar `OK`.

### 3. Supabase (banco)

1. Projeto **RPGuild-DB** (São Paulo) → **Connect** → aba **Session pooler** (porta **5432**).
2. Monte a `ConnectionStrings__Default` no `.env` (modelo no `.env.example`), com `Maximum Pool Size=10`.
3. **Não use o Transaction pooler (porta 6543):** o Hangfire usa locks de sessão e o Npgsql usa prepared statements. A API, o EF e o Hangfire usam o mesmo banco.
4. As migrations rodam sozinhas na subida da API (`Database__MigrateOnStartup=true`).
5. Para as imagens, preencha `Supabase__Url`, `Supabase__ServiceKey` e `Supabase__Bucket` (o bucket público já existe).

### 4. `.env` na VM

Edite `~/rpguild/.env` (permissão `600`, nunca vai para o Git) e preencha todas as variáveis da lista abaixo. Gere a `Jwt__Key` com `openssl rand -base64 48`.

### 5. Secrets do GitHub

Repositório → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Valor |
| --- | --- |
| `VM_HOST` | IP público (ou domínio) da VM |
| `VM_USER` | usuário SSH: `opc` (Oracle Linux) ou `ubuntu` (Ubuntu), conforme a imagem |
| `VM_SSH_KEY` | chave privada SSH inteira de um par **só do deploy** (veja abaixo) |

O `VM_SSH_KEY` **não** é a chave que a Oracle gerou na criação da instância. Gere um par novo só para o deploy (`ssh-keygen -t ed25519 -f rpguild-deploy -C rpguild-deploy`), acrescente a pública (`rpguild-deploy.pub`) ao `~/.ssh/authorized_keys` da VM e cole a privada (`rpguild-deploy`) no secret.

Depois do primeiro deploy, em **Packages → rpguild-api → Package settings**, deixe a visibilidade **Public**: a VM baixa a imagem sem login.

### 6. Cloudflare Pages

1. **Workers & Pages → Create → Pages → Connect to Git** e escolha o repositório.
2. **Root directory:** `web` · **Build command:** `npm run build` · **Output directory:** `dist` · **Production branch:** `main`.
3. **Variáveis de ambiente** (Production e Preview): `API_ORIGIN=https://rpguild.duckdns.org` (sem barra no fim). Não defina `VITE_API_URL`: o front usa URLs relativas.
4. Variável de build: `NODE_VERSION=24`. Para o login com Google, também `VITE_GOOGLE_CLIENT_ID` (veja [Login com Google](#login-com-google)).
5. Copie o endereço do site (`https://<projeto>.pages.dev` ou um domínio próprio) para `Front__BaseUrl` no `.env` da VM.

### 7. DNS e primeiro deploy

1. Confirme que `rpguild.duckdns.org` resolve para o IP da VM (`nslookup`).
2. Faça o merge de `develop` em `main`: o workflow **API deploy** publica a imagem, copia `deploy/` para `~/rpguild` e sobe os contêineres. O Caddy emite o certificado no primeiro acesso (portas 80 e 443 abertas).
3. Teste `https://rpguild.duckdns.org/health` (deve responder `Healthy`) e depois o site.

### Login com Google

1. No Google Cloud Console, **Google Auth Platform → Clients → Create client**, tipo **Aplicativo da Web**.
2. **Origens JavaScript autorizadas:** o endereço do site (ex.: `https://rpguild.pages.dev`) e, para desenvolvimento, `http://localhost:5173`. Não precisa de URI de redirecionamento nem de client secret.
3. Copie o Client ID para `Google__ClientId` no `.env` da VM e para `VITE_GOOGLE_CLIENT_ID` no Cloudflare Pages, e faça um novo deploy do site.
4. Para publicar o app, o Google pede a página inicial, a [Política de Privacidade](https://rpguild.pages.dev/privacidade) e os [Termos de Serviço](https://rpguild.pages.dev/termos) do site.

### Operação

- Logs: `docker compose -f docker-compose.prod.yml logs -f api` (em `~/rpguild`).
- Voltar a uma versão: `API_TAG=<sha curto>` no `.env` e `docker compose -f docker-compose.prod.yml up -d`.
- Memória: `docker stats`. A API tem `mem_limit` de 600 MB e o teto do heap do .NET é 70% disso.

## Variáveis

### Na VM (`~/rpguild/.env`)

| Variável | Obrigatória | Para quê |
| --- | --- | --- |
| `DOMAIN` | sim | Domínio da API (Caddy e certificado). Ex.: `rpguild.duckdns.org` |
| `DUCKDNS_SUBDOMAIN` | sim | Nome do subdomínio no DuckDNS (cron) |
| `DUCKDNS_TOKEN` | sim | Token do DuckDNS (cron) |
| `API_TAG` | não | Tag da imagem (padrão `latest`) |
| `Uso__BancoMb`, `Uso__ImagensMb`, `Uso__MusicasMb` | não | Os limites das barras da Visão geral (padrão 500, 1024 e 6144). Mude se o plano do Supabase mudar |
| `BACKUP_URL` | não | Link só de gravação do bucket de backup ([Backup](#backup)). Vazio: sem backup |
| `ASPNETCORE_ENVIRONMENT` | não | `Production` (padrão da imagem) |
| `Database__MigrateOnStartup` | sim | `true` em produção: aplica as migrations ao subir |
| `Logging__LogLevel__Default` | não | Nível de log (padrão `Information`) |
| `Agenda__FusoHorario` | não | Fuso da agenda e dos lembretes (padrão `America/Sao_Paulo`) |
| `ConnectionStrings__Default` | sim | Session pooler do Supabase, `Maximum Pool Size=10` |
| `Jwt__Key` | sim | Chave HS256, no mínimo 32 bytes |
| `Jwt__Issuer` | sim | Emissor do token (`rpguild-api`) |
| `Jwt__Audience` | sim | Público do token (`rpguild-web`) |
| `Front__BaseUrl` | sim | Endereço público do site, nos links dos e-mails |
| `Email__Host`, `Email__Port`, `Email__UseStartTls` | sim | SMTP (Gmail: `smtp.gmail.com`, `587`, `true`) |
| `Email__Usuario`, `Email__Senha` | sim | Conta e senha de app do Gmail |
| `Email__RemetenteNome`, `Email__RemetenteEmail` | sim | Remetente dos e-mails |
| `Supabase__Url`, `Supabase__ServiceKey`, `Supabase__Bucket` | sim | Storage de imagens |
| `Google__ClientId` | não | Client ID OAuth do "Continuar com Google" (o mesmo do `VITE_GOOGLE_CLIENT_ID`). Sem ele, `/api/auth/google` responde 503 |

| `COMPOSE_PROFILES`, `Turn__Host`, `Turn__Secret` | não | Ligam o servidor de passagem da [chamada de voz](#chamada-de-voz) |
| `TURN_EXTERNAL_IP` | não | IP público da VM para o servidor de passagem. Vazio: descobre sozinho |

As variáveis de memória do .NET (`DOTNET_gcServer=0`, `DOTNET_gcConcurrent=0`, `DOTNET_GCHeapHardLimitPercent=46` [hex, 70%], `DOTNET_TieredPGO=0`) já vêm na imagem; só mexa nelas no `.env` se precisar.

### No Cloudflare Pages

| Variável | Para quê |
| --- | --- |
| `API_ORIGIN` | Origem da API para onde o Pages repassa `/api` e `/hubs` (ex.: `https://rpguild.duckdns.org`) |
| `NODE_VERSION` | `24` (build) |
| `VITE_GOOGLE_CLIENT_ID` | Client ID OAuth do "Continuar com Google" (o mesmo do `Google__ClientId` da VM). Lida no build: mude e faça um novo deploy. Sem ela, o botão do Google não aparece |

### No GitHub (secrets)

`VM_HOST`, `VM_USER`, `VM_SSH_KEY`. O login no GHCR usa o `GITHUB_TOKEN` do próprio workflow.

### Músicas das campanhas

As músicas que os mestres enviam ficam **só na VM**, no volume Docker `rpguild_musicas` (montado em `/data/musicas` na API). O [backup diário](#backup) manda uma cópia para fora da VM. Ao trocar de VM (ex.: para a Ampere), copie o volume antes de apagar a antiga:

```bash
# na VM antiga
docker run --rm -v rpguild_musicas:/m -v "$PWD":/b alpine tar czf /b/musicas.tgz -C /m .
# copie musicas.tgz para a nova e, lá, depois do primeiro "up -d":
docker run --rm -v rpguild_musicas:/m -v "$PWD":/b alpine tar xzf /b/musicas.tgz -C /m
```

Espaço: até 200 MB por campanha; a API recusa envios com menos de 3 GB livres no disco. Ver o uso: `docker system df -v | grep musicas`.

### Chamada de voz

A voz vai direto de um navegador para o outro; a API só apresenta as pessoas. Em algumas redes (4G, faculdade, empresa) essa conexão direta é bloqueada, e aí a voz precisa passar pela VM: é o contêiner `coturn`. Sem ele a chamada funciona, menos para quem está numa rede dessas. Para ligar:

1. No painel da Oracle, na **Security List** da VM, libere a entrada de `3478/udp`, `3478/tcp` e `49152-50151/udp`.
2. Na VM, libere as mesmas portas: `sudo firewall-cmd --permanent --add-port=3478/udp --add-port=3478/tcp --add-port=49152-50151/udp && sudo firewall-cmd --reload`.
3. No `~/rpguild/.env`: `COMPOSE_PROFILES=voz`, `Turn__Host` com o mesmo valor do `DOMAIN` e `Turn__Secret` com o resultado de `openssl rand -hex 32`.
4. `docker compose -f docker-compose.prod.yml up -d` (a API reinicia para ler o segredo) e confira com `docker compose -f docker-compose.prod.yml logs coturn`.

O segredo não sai da VM: cada pessoa recebe da API uma senha que vale 12 horas. O `coturn` recusa repassar para a rede interna da VM.

Para desligar, esvazie as três variáveis e rode `docker compose -f docker-compose.prod.yml --profile voz rm -sf coturn` e `docker compose -f docker-compose.prod.yml up -d`.

### Administrador

Quem vê a página Administração é a conta marcada no banco. Rode uma vez, no SQL Editor do Supabase, depois do deploy que tem a migration `Moderacao`:

```sql
UPDATE users SET is_admin = true WHERE normalized_email = upper('email-da-conta@exemplo.com');
```

Tem que responder 1 linha alterada. Para tirar, o mesmo comando com `false`. Vale na hora; no site, basta recarregar a página.

### Backup

O `deploy/backup.sh` roda todo dia às 07:30 UTC (04:30 em Brasília) pelo cron da VM e manda as cópias para um bucket **privado** do Object Storage da Oracle. Numa conta Pay As You Go, os 10 GB Standard são grátis e o que passar é **cobrado**; os tetos abaixo mantêm tudo dentro disso.

| O quê | Pasta no bucket | Guardado por |
| --- | --- | --- |
| Banco, todo dia (`pg_dump` dos schemas `public` e `hangfire`) | `banco/diario/` | 30 dias |
| Banco, a primeira cópia de cada mês | `banco/mensal/` | 90 dias |
| Músicas: só as novas; as antigas são reenviadas a cada 30 dias | `musicas/` | 90 dias depois do último envio |

- O plano grátis do Supabase não faz backup, por isso a cópia do banco também sai daqui.
- **Peso:** um contêiner por vez, com no máximo 192 MB, meia CPU e envio a 5 MB/s.
- **Falha:** o script manda um e-mail para a conta do `Email__Usuario`. Log: `tail ~/rpguild/backup.log`. Se a VM inteira cair, não há e-mail.
- **Na página Administração:** cada execução grava no volume das músicas o arquivo `.backup-status`, que a API lê para mostrar o último backup.
- **Limite:** até 6 GB de músicas e 90 MB por cópia do banco. Acima disso, o script não envia o excedente e avisa por e-mail. Os tetos supõem que o bucket só guarda este backup, com o versionamento desligado e as regras de limpeza ativas.
- **Fora do backup:** as imagens (Supabase Storage) e o `.env` da VM.

#### Configurar (uma vez)

1. Oracle → **Storage → Buckets → Create bucket**: nome `rpguild-backup`, tier Standard, visibilidade **privada**, sem versionamento.
2. **Identity → Policies → Create policy**, no compartimento raiz, para o bucket poder apagar as cópias antigas (troque o compartimento se o bucket não estiver na raiz):

   ```
   Allow service objectstorage-sa-saopaulo-1 to manage object-family in tenancy
   ```

3. No bucket, **Lifecycle policy rules**, três regras de **Delete** para objetos, com filtro por prefixo: `banco/diario/` com 30 dias, `banco/mensal/` com 90 dias e `musicas/` com 90 dias.
4. No bucket, **Pre-authenticated requests → Create**: alvo **Bucket**, acesso **Permit object writes** (só gravação, sem listagem) e validade longa. O link aparece **uma vez** e vale como senha.
5. Na VM, ponha o link em `BACKUP_URL` no `~/rpguild/.env`, rode `bash ~/rpguild/setup-vm.sh` (instala o cron) e teste com `bash ~/rpguild/backup.sh`.

Quando o link vencer, o backup falha e o e-mail avisa: crie outro e troque no `.env`.

#### Restaurar o banco

1. Baixe o `.dump` pelo painel da Oracle (bucket → `banco/diario/`).
2. Tenha um banco **vazio**: um projeto novo no Supabase (**Session pooler**, porta 5432) ou um Postgres 17 local para só consultar. O script recusa um banco que já tenha tabelas, então nunca mexe na produção.
3. Numa máquina com Docker (caracteres especiais da senha precisam de URL encoding):

   ```bash
   RESTAURAR_PARA='postgresql://usuario:senha@host:5432/postgres' bash restaurar.sh banco rpguild-AAAAMMDD.dump
   ```

4. Para voltar a produção, troque a `ConnectionStrings__Default` no `.env` e suba com `docker compose -f docker-compose.prod.yml up -d`. Os lembretes agendados voltam junto: os que já venceram podem ser enviados na subida.

#### Restaurar as músicas

Crie no bucket um link temporário de **leitura com listagem** (validade de um dia) e, na VM, depois do primeiro `up -d`:

```bash
LINK_DE_LEITURA='https://objectstorage...' bash ~/rpguild/restaurar.sh musicas
```

As que já estão no volume não são trocadas.

## Riscos conhecidos

- **WebSocket pelo Pages Function:** o proxy repassa o upgrade, mas se a plataforma não o completar, o SignalR cai sozinho para Server-Sent Events e depois para **long polling** (o front não força transporte). Tudo continua funcionando, com mais requisições.
- **Cota das Pages Functions:** cada chamada a `/api` e `/hubs` conta nas 100 mil requisições por dia do plano grátis. Long polling gasta muito mais. Se a cota apertar, a saída é um domínio próprio na frente da VM (sem mudar a API).
- **Músicas pelo Pages Function:** o áudio (`/api/music/...`) também passa pelo proxy. Cada música baixa em poucas requisições e o navegador guarda o arquivo, então o peso na cota é pequeno; o tráfego sai da VM (Oracle: 10 TB por mês grátis).
- **Memória da VM de 1 GB:** API (600 MB) + Caddy (128 MB) + sistema ficam justos. Por isso a swap de 2 GB, o GC enxuto e o Hangfire com 2 workers. Acompanhe com `docker stats`.
- **API fora do ar ou reiniciando:** cada publicação troca o contêiner da API, que fica cerca de 1 minuto sem responder. O Caddy segura os pedidos por até 20 s (`lb_try_duration`). Passou disso, ou se a VM caiu, a Pages Function troca o erro da Cloudflare por um 502 em português (`web/functions/_lib/proxy.js`) e o site mostra o aviso, tenta de novo sozinho e mantém a pessoa logada (`web/src/lib/servidor.ts`). Nada disso depende do painel da Cloudflare.
- **IP real:** o Caddy só confia no `X-Forwarded-For` de IPs da Cloudflare (lista fixa no `Caddyfile`). Se a Cloudflare mudar as faixas, atualize a lista.
