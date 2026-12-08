# web

Front-end do RPGuild: React + Vite + TypeScript, Tailwind v4 + shadcn/ui, React Bits, React Router, TanStack Query, Zustand, React Hook Form + Zod, TipTap, FullCalendar e Lucide.

## Como rodar

Precisa do Node 22 ou mais novo.

```bash
cd web
cp .env.example .env   # opcional: API_PROXY_TARGET se a API local não estiver na 5180
npm i
npm run dev            # http://localhost:5173
```

A API (`/api`) precisa estar rodando para a sessão funcionar (veja `api/README.md`). Sem ela, o site abre normalmente, como deslogado.

O front chama `/api/...` e `/hubs/...` no próprio endereço (URLs relativas), em desenvolvimento e em produção:

- **Desenvolvimento:** o proxy do Vite (`vite.config.ts`) leva `/api` e `/hubs` (com WebSocket) para a API local, `http://localhost:5180` (perfil `http` do `launchSettings.json`). Para outra porta, defina `API_PROXY_TARGET` ao rodar o `npm run dev`.
- **Produção:** as Pages Functions em `functions/` (`/api` e `/hubs`) repassam para a VM, no endereço da variável `API_ORIGIN` do Cloudflare Pages, mandando o IP real em `X-Forwarded-For`. O `public/_redirects` faz o fallback do React Router. Como o site e a API ficam no mesmo endereço, o cookie do refresh token é first-party. Passo a passo em `docs/deploy.md`.

| Variável       | Para quê                                                                                    | Padrão |
| -------------- | ------------------------------------------------------------------------------------------- | ------ |
| `VITE_API_URL` | Origem da API, sem barra no fim. Só preencha para chamar outra origem direto (exige o CORS) | vazio  |

## Scripts

| Script                            | O que faz                                          |
| --------------------------------- | -------------------------------------------------- |
| `npm run dev`                     | Servidor de desenvolvimento                        |
| `npm run build`                   | Confere os tipos (`tsc -b`) e gera o `dist/`       |
| `npm run lint`                    | ESLint                                             |
| `npm run format` / `format:check` | Prettier (com a ordenação das classes do Tailwind) |
| `npm run preview`                 | Serve o `dist/`                                    |

## Estrutura

```
src/
  app/                 rotas (React Router) e providers (TanStack Query, restauração da sessão)
  components/
    ui/                componentes do shadcn (o Button é o "specular" da Início)
    reactbits/         componentes do React Bits, como vieram do registro (SideRays, FadeContent, AnimatedContent)
    layout/            menu (PC e celular), rodapé, botão de som e música de fundo
    comum/             peças reaproveitadas entre telas (título com fade, empty state, página, avatar, botão de segurar, modal)
  features/<modulo>/   telas de cada módulo (inicio, contas, taberna, notificacoes, campanhas, sessoes, agenda, documentos, fichas, rolagens, tours, acesso, em-construcao...)
  lib/api/             cliente HTTP, ProblemDetails, sessão, usuário logado, contas, uploads, Taberna, notificações, campanhas, sessões e agenda, documentos, fichas, tours vistos e erros nos formulários
  lib/tempo-real/      conexões com o NotificationHub e o CampaignHub (SignalR) e os hooks para ouvir os eventos
  styles/              tema do Tailwind (paleta papiro), estilos do layout e da Início
public/                vídeo do hero, música, imagens e sons (os dos dados ficam em public/dados/)
```

Componentes novos do shadcn: `npx shadcn@latest add <nome>`. Do React Bits (variante TS + Tailwind): `npx shadcn@latest add @react-bits/<Nome>-TS-TW` e mova o arquivo para `src/components/reactbits/`.

## Sessão

- O access token fica só em memória (Zustand, `src/lib/api/session.ts`). O refresh token vive no cookie HttpOnly da API.
- Ao abrir o site, o front chama `POST /api/auth/refresh` (com `credentials: "include"`) para restaurar a sessão.
- `api()` (`src/lib/api/client.ts`) manda o `Authorization: Bearer` e, em 401, faz **um** refresh por vez e repete a requisição. Se o refresh falhar, sai da sessão. Erros viram `ApiError` com o ProblemDetails.
- `useUsuario()` (`src/lib/api/me.ts`) diz se está logado e quem é (`GET /api/me`); o menu e os empty states usam.
- **Entrar:** o login (e o cadastro, que já entra com os mesmos dados depois do 201) guarda o access token com `iniciarSessao` e volta para o `?redirect=`. Só vale caminho interno começando com uma barra (`destinoSeguro` em `src/lib/rotas.ts`); qualquer outro vai para `/`. "Entrar" no menu, no rodapé e nos empty states leva `?redirect=<página atual>` (`linkDeLogin`).
- **Sair:** `useSair()` (`src/lib/api/auth.ts`) chama `POST /api/auth/logout`, limpa a sessão e os dados do TanStack Query e vai para `/`.
- **Conta excluída:** o `DELETE /api/me` já apaga o cookie; o front limpa a sessão, vai para `/` e mostra o aviso "Sua conta foi excluída.".

## Telas de conta

Em `src/features/contas/`, iguais ao protótipo (PC e celular). Formulários com React Hook Form + Zod; os erros do ProblemDetails (`errors` por campo, em camelCase) vão para o campo de mesmo nome (`aplicarErrosDaApi`), e o resto para o aviso do formulário.

| Rota                      | Tela                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `/login`                  | e-mail e senha; 401 "E-mail ou senha incorretos.", 423 conta bloqueada por 15 minutos                                         |
| `/cadastro`               | nome, nick (consulta ao vivo), e-mail, senha e confirmar, com a lista da regra da senha (8+ caracteres, uma letra, um número) |
| `/esqueci-senha`          | sempre a mesma mensagem ("Se existir uma conta com esse e-mail...")                                                           |
| `/redefinir-senha?token=` | nova senha e confirmar; token inválido mostra "Este link expirou ou já foi usado"                                             |
| `/confirmar-email?token=` | confirma sozinha ao abrir (com Bearer, se houver sessão): sucesso, link inválido (400) ou e-mail tomado (409)                 |
| `/perfil`                 | perfil público (nome, nick, foto), e-mail, senha e Zona de perigo; deslogado, o empty state                                   |

- **Nick ao vivo** (`useNickDisponivel`): `GET /api/auth/nick-available` 400 ms depois de parar de digitar, só com o nick dentro da regra. No Perfil, o nick atual mostra "Este é o seu nick atual." e trocar só a caixa dele vale. O 409 no envio continua tratado.
- **Foto do perfil:** recortada no centro em quadrado (até 512×512, WebP ou JPEG) no navegador (`recortarFoto.ts`, que usa `recortarNaProporcao` de `src/lib/recortarImagem.ts`), enviada pela URL assinada de `POST /api/uploads/sign` (`enviarImagem` em `src/lib/api/uploads.ts`) e gravada com `PUT /api/me`.
- **Excluir conta:** senha atual e o botão de segurar (2 s). O 409 lista as campanhas em que a pessoa é mestre, com link para cada uma.
- **Aviso flutuante:** `avisar(texto)` (`src/lib/avisos.ts`) mostra o aviso do canto da tela por 3,2 s; `avisar(texto, 'erro')` mostra em vinho, com o ícone de alerta. `avisarComDesfazer(texto, desfazer)` põe o botão "Desfazer" e fica 6 s.
- **Botão de segurar:** `BotaoDeSegurar` (`src/components/comum/`), usado no Perfil e na Taberna.

## Tempo real

Uma conexão só com o `NotificationHub` (`/hubs/notifications`, `@microsoft/signalr`) para o site inteiro, em `src/lib/tempo-real/sininho.ts`.

- **Quando abre:** `useConexaoDoSininho()` (montado uma vez nos providers) abre a conexão quando a pessoa está logada e fecha no logout.
- **Token:** vai pelo `accessTokenFactory` (a query `access_token` do hub). A cada refresh do access token, a conexão é trocada por outra com o token novo (a aberta não troca de token sozinha). Se o token estiver vencendo na hora de (re)conectar, o `accessTokenFactory` renova a sessão antes.
- **Reconexão:** automática, com esperas de 0, 2 e 10 s e depois a cada 30 s, sem desistir. Se a primeira conexão falhar (API fora do ar), tenta de novo no mesmo ritmo.
- **Falhas:** nunca quebram a tela. Só aparecem no console em desenvolvimento; em produção, nada é logado.

**Ouvir um evento** (`NotificationCreated`, `UnreadCount`, `NotificationRead`, `NotificationsReadAll`, `NotificationDeleted`), com o payload já tipado (`EventosDoSininho`):

```tsx
import { useEventoDoSininho } from '@/lib/tempo-real/sininho'

useEventoDoSininho('UnreadCount', ({ total }) => setNaoLidas(total))
```

O ouvinte vale enquanto o componente estiver montado e continua valendo depois de reconectar; o callback pode mudar a cada render. Para ouvir fora das telas (ex.: manter um cache em dia), monte o hook no `TempoReal` de `src/app/providers.tsx`, como faz a Taberna.

**CampaignHub:** a conexão com `/hubs/campaign` fica em `src/lib/tempo-real/campanha.ts`, com o mesmo `accessTokenFactory`, as mesmas esperas de reconexão e a mesma troca de conexão a cada refresh do token (as duas usam `src/lib/tempo-real/comum.ts`). Ela só fica aberta enquanto alguma campanha estiver na tela:

```tsx
import { useCampanhaAoVivo, useEventoDaCampanha } from '@/lib/tempo-real/campanha'

useCampanhaAoVivo(campanhaId) // abre a conexão e chama JoinCampaign(id); sai do grupo ao desmontar
useEventoDaCampanha('SessionChanged', ({ campaignId }) => recarregar(campaignId))
```

- `useCampanhaAoVivo(id)` chama `JoinCampaign(id)` ao conectar e de novo a cada reconexão (a conexão nova não está em grupo nenhum) e `LeaveCampaign(id)` ao desmontar. Sem campanha aberta, a conexão fecha. Várias telas da mesma campanha podem chamar ao mesmo tempo: o grupo só é deixado quando a última desmonta.
- `useEventoDaCampanha(nome, cb)` funciona como o `useEventoDoSininho`. Os eventos ficam tipados em `EventosDaCampanha` (inclusive os de rolagens e bandeja: `RollCreated`, `TrayModeChanged`, `TrayPresenceChanged` e `RollRequestChanged`). O `JoinCampaign` recusado ("Campanha não encontrada") só vai para o console em desenvolvimento.

## Taberna

`/taberna` (`src/features/taberna/`), igual ao protótipo no PC e no celular; deslogado, o empty state "Necessário entrar".

- **Dados** com TanStack Query (`src/lib/api/taberna.ts`): `GET /api/friends` (`['taberna', 'amigos']`) e `GET /api/friends/requests` (`['taberna', 'pedidos']`). As duas buscam de novo quando a janela volta a ter foco (cancelar pedido e remover amigo não geram aviso para o outro lado).
- **Tempo real:** `useTabernaAoVivo()` (nos providers) ouve o `NotificationCreated` e, em `friend_request_received`, `friend_request_accepted` e `friend_request_declined`, invalida as listas: a tela aberta busca na hora e o cache busca ao abrir.
- **Enviar:** ENVIAR SOLICITAÇÃO abre o painel "E-mail ou nick do amigo" (`POST /api/friends/requests`). Vazio, o formulário balança. Os erros ficam no campo: 404 "Ninguém encontrado com esse e-mail ou nick.", 400 e 409 com a mensagem da API. Deu certo: o pedido entra no topo dos enviados com o destaque de chegada e o aviso "Pedido de amizade enviado para @nick.".
- **Listas** em seções recolhíveis (Pedidos recebidos, Pedidos enviados, Amigos, com o total); Amigos abre logo depois da página, com os itens subindo um a um. Pedido recebido mostra a data relativa (`quandoFoi` em `src/lib/datas.ts`: "agora", "há 5 min", "há 2 h", "ontem", "há 3 dias" e, depois de 6 dias, a data). Enviado mostra o @nick (nunca o e-mail) e "aguardando". Amigo mostra "N campanhas em comum", "1 campanha em comum" ou "nenhuma campanha em comum".
- **Ações:** ACEITAR, RECUSAR, CANCELAR e o botão de segurar do amigo ("SEGURE PARA REMOVER" no PC, "REMOVER" no celular, 2 s, vira "REMOVIDO"). Arrastar a linha para a esquerda também recusa ou cancela um pedido (amigo não: remover é só segurando). Ao recusar, cancelar ou remover, a linha vira pó (`src/lib/virarPo.ts`) e sai da lista; depois as listas são buscadas de novo. Cada ação mostra o aviso do protótipo ("Pedido de X recusado.", "X foi removido da Taberna."...). Erro da API (ex.: o pedido já foi cancelado do outro lado) aparece no aviso flutuante em vinho, e as listas são buscadas de novo.

## Sininho (notificações)

O sino do menu (`src/components/layout/Sininho.tsx`), com o painel em `src/features/notificacoes/`, igual ao protótipo no PC e no celular. Deslogado, o sino só leva ao login (sem contador e sem painel).

- **Contador:** `useNaoLidas()` (`src/lib/api/notificacoes.ts`, `['notificacoes', 'nao-lidas']`) busca `GET /api/notifications/unread-count` ao entrar; depois, quem atualiza é o `UnreadCount`. Sem número quando é 0 (acima de 99, "99+"). O mesmo total vai para o título da aba: "(3) RPGuild".
- **Notificação nova** (`NotificationCreated`): o contador sobe e o sino dá uma balançada curta (sem aviso flutuante e sem som; sem a balançada com o movimento reduzido no sistema).
- **Painel:** só as não lidas, as mais novas primeiro (`GET /api/notifications?unread=true&limit=20`, `useInfiniteQuery` em `['notificacoes', 'lista']`). Só busca na primeira vez que abre; a próxima página vem pelo `nextCursor` ao rolar até o fim (ou em "Carregar mais"). Abre e fecha como no protótipo: clique fora e Esc fecham, e com Esc o foco volta ao sino.
- **Ações** (`useAcoesDasNotificacoes`), que mudam a lista e o contador na hora, antes da resposta:
  - Clicar no aviso marca como lido (`POST /api/notifications/{id}/read`) e abre o link do tipo; sem link, só marca como lido. Lido sai da lista: as lidas não aparecem em lugar nenhum.
  - "Marcar todas como lidas" (`POST /api/notifications/read-all`) esvazia a lista.
  - Arrastar para a esquerda apaga (`DELETE /api/notifications/{id}`), no PC e no celular.
  - Erro da API aparece no aviso flutuante em vinho e tudo é buscado de novo; 404 (já lida ou apagada em outra aba) é ignorado.
- **Tempo real** (`useNotificacoesAoVivo`, nos providers): `NotificationCreated` entra no topo da lista em cache; `NotificationRead` e `NotificationDeleted` tiram da lista; `NotificationsReadAll` esvazia. Ler numa aba some nas outras. Contador e lista também buscam de novo quando a janela volta a ter foco (cobre eventos perdidos numa queda da conexão).
- **Datas:** `quandoFoi` ("agora", "há 5 min"...) no aviso e `dataDaSessao` ("sábado, 29/11, às 20h", no fuso do navegador) nos textos de sessão, as duas em `src/lib/datas.ts`.

**Adicionar um tipo novo:** o texto é montado no front a partir do `type` e do `data` (a API manda só os dois). Acrescente uma entrada em `TIPOS` (`src/features/notificacoes/textos.ts`) com:

```ts
novo_tipo: (d) => ({
  categoria: 'convite', // convite, sessao, conflito, amigo ou doc (escolhe o ícone e as cores)
  partes: [n(pessoa(d, 'name', 'nick')), t(' fez algo em '), n(texto(d, 'campaignName')), t('.')],
  acao: abrirCampanha(d), // ou { rotulo, para }, ou null (sem botão: clicar só marca como lida)
}),
```

`n()` é o trecho em negrito (pessoas, campanhas, sessões, documentos) e `t()` o texto normal; `texto(d, chave)` lê um campo do `data` sem quebrar se ele faltar. Tipo que o front ainda não conhece aparece como "Nova notificação", sem botão.

## Campanhas

Em `src/features/campanhas/`, iguais ao protótipo no PC e no celular. Dados com TanStack Query em `src/lib/api/campanhas.ts`: a grade em `['campanhas', 'grade']`, os meus convites em `['campanhas', 'convites']`, o detalhe em `['campanha', id]` e, debaixo dele, `['campanha', id, 'membros']` e `['campanha', id, 'convites']`. `useCampanhasAoVivo()` (nos providers) recarrega a grade e os convites quando chega pelo sininho um aviso de convite, entrada, saída, edição, exclusão ou sessão.

| Rota             | Tela                                                                                                                                                                                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/campanhas`     | a grade (`GET /api/campaigns`), os convites pendentes no topo (`GET /api/campaign-invites`, com VER CONVITE) e o empty state "Nenhuma campanha ainda"; NOVA CAMPANHA abre o modal                                                                                                                                |
| `/convites/:id`  | o card do convite (`GET /api/campaign-invites/{id}`): aceitar ou recusar, "para outra pessoa", "Entre para responder" (deslogado, com volta para o convite) e convite que não está mais pendente                                                                                                                 |
| `/campanhas/:id` | a página da campanha (com `#sec-documentos` e as outras âncoras, vai direto até a seção): hero, menu "NESTA CAMPANHA", Jogadores, Visão geral, Próximas sessões, Configurações (mestre) e Sair da campanha (jogador); Fichas, Documentos e Rolagens também ficam na página. 404 mostra "Campanha não encontrada" |

- **Grade:** cada card tem a alça de arrastar (mouse, toque ou setas do teclado). Ao soltar, a ordem nova entra na hora e vai inteira para `PUT /api/campaigns/order`; se der erro, volta a ordem antiga e aparece o aviso em vinho. A próxima sessão sai no fuso do navegador ("Próxima: dom, 29/11 · 20h", `diaEHora` em `src/lib/datas.ts`). A etiqueta do sistema usa o nome curto ("D&D 2024", `siglaDoSistema`).
- **Nova campanha** (modal): sistemas de `GET /api/systems` (os inativos aparecem com "em breve" e não podem ser escolhidos), nome, descrição, capa (recortada em 4:3) e banner (3:1) no navegador e enviados por `enviarImagem` com o tipo `cover` / `banner`, e os convidados escolhidos entre os amigos (`GET /api/friends`). O 400 com a extensão `invitees` mostra o motivo de cada recusado. Deu certo: vai para a página da campanha.
- **Capa e banner na edição:** o detalhe só traz a URL, e o `PUT` precisa do path para manter a imagem; o path sai da própria URL pública do Storage (`pathDaUrl` em `imagens.ts`).
- **Página da campanha:** o papel ("VOCÊ É O MESTRE" ou "JOGADOR") vem do `role` da API. As seções abrem e fecham pelo título; "Abrir tudo" e "Recolher tudo" ficam no menu, que marca a seção que está na tela. No celular o menu não aparece, como no protótipo.
- **Jogadores:** a faixa de jogadores com avatar, nome e @nick; no cartão do próprio jogador, ABRIR FICHA leva à ficha mais recente dele. O mestre abre o painel do jogador: ABRIR FICHA (a ficha mais recente do jogador, se ele tiver), classe, nível e PV com "—" (vêm do Conteúdo D&D), presença ("2 de 3 sessões"), última rolagem pública (`lastRoll` do membro) e "na mesa desde". O ponto colorido é a resposta à próxima sessão. CONVIDAR (só o mestre) abre a lista de amigos com "Já na mesa", "Convite enviado" (com cancelar, `DELETE /api/campaign-invites/{id}`) e CONVIDAR (`POST /api/campaigns/{id}/invites`).
- **Visão geral:** descrição, "Onde paramos" (com "Ler o diário da campanha" quando há diário), próxima sessão com a contagem de dias e as respostas, estatísticas e atividade recente (a frase é montada no front em `pagina/textos.ts`; "Você" quando o autor é quem está vendo).
- **Configurações** (só o mestre): nome, descrição, capa e banner com "Você tem alterações não salvas" (`PUT /api/campaigns/{id}`), jogadores na mesa (com "Remover"), "Regras da mesa" (dois interruptores, desligados por padrão, que salvam na hora em `PUT /api/campaigns/{id}/rule-options`: rolar os atributos 4d6 e rolar o PV ao subir de nível; `optionalRules` volta como está), solicitações de saída (só aparece quando há pedido) e excluir campanha em dois passos (o nome e a frase "desejo excluir a campanha").
- **Próximas sessões** (`SecaoSessoes`, `GET /api/campaigns/{id}/sessions?upcoming=true`, em `['campanha', id, 'sessoes']`): a primeira em destaque (dia, "PRÓXIMA · EM N DIAS", recado do mestre, "QUEM VAI" com a resposta e o motivo, VER NA AGENDA em `/agenda?sessao={id}`) e as seguintes em "DEPOIS DISSO". O mestre marca, edita e cancela (`POST .../cancel`, com confirmação). A resposta do jogador (vou, talvez, não vou) fica na Agenda. O MARCAR SESSÃO da Visão geral abre o mesmo modal.
- **Modal de sessão** (`src/features/sessoes/ModalSessao.tsx`): marca ou edita, e serve à Agenda sem mudar nada:

  ```tsx
  // Na página da campanha: campanha fixa (sem o seletor).
  <ModalSessao aberto={aberto} onFechar={fechar} campanhaId={id} />
  // Na Agenda: o seletor lista só as campanhas em que a pessoa é mestre (e a data pode vir do dia clicado).
  <ModalSessao aberto={aberto} onFechar={fechar} campanhas={[{ id, name }]} dataInicial="2026-12-06" onSalva={irParaASessao} />
  // Editar: com a sessão (os mesmos campos mais o "Resumo da sessão").
  <ModalSessao aberto={aberto} onFechar={fechar} sessao={sessao} />
  ```

  Data e hora vão no fuso do navegador, em ISO 8601 com o offset (`inicioComOffset` em `regras.ts`). Criar é `POST /api/campaigns/{id}/sessions`; editar é `PUT /api/sessions/{id}` e, se os convidados mudaram, `PUT /api/sessions/{id}/invitees` com a lista completa. Os erros da API ficam nos campos (`start` aparece sob a data); o 400 com `invitees` mostra quem foi recusado. Se a resposta vem com `conflictsWith`, o modal mostra o aviso de conflito antes de fechar. `onSalva` recebe a sessão devolvida. Criar, editar e cancelar invalidam a agenda e a campanha (`invalidarSessoes` em `lib/api/sessoes.ts`). `SessionChanged` recarrega a seção e a Visão geral. A confirmação de cancelar (`ModalCancelarSessao`, com `onCancelada` opcional) também fica em `src/features/sessoes/`.

- **Saída de player** (`lib/api/saida.ts`): o jogador, em "Sair da campanha", escreve uma mensagem opcional e pede a remoção (`POST .../leave-requests`; 409 = já existe pedido, o detalhe é buscado de novo). Com `myLeaveRequest` aparece "Pedido enviado..." e CANCELAR PEDIDO (`DELETE .../leave-requests/{rid}`). O mestre vê as solicitações em Configurações (avatar, nome, quando e a mensagem): RECUSAR abre o campo de motivo opcional (`.../decline`) e APROVAR SAÍDA abre o fluxo de remoção, o mesmo de "Remover" (na lista de jogadores das Configurações e no painel do jogador). O fluxo (`ModalRemocao`) busca a prévia (`removal-preview`), pede o destino de cada ficha ("virar NPC" ou "excluir") e dos documentos ("integrar à pasta Documentos - ex player {nick}" ou "excluir"), mostra as sessões futuras que o jogador perde e grava em `POST .../removal`; o 409 (as fichas mudaram) avisa e abre a prévia de novo, e fechar no meio não salva nada. `LeaveRequestChanged` recarrega as solicitações (mestre) e o detalhe (jogador); `MemberChanged` recarrega jogadores e membros.
- **Tempo real:** a página abre a campanha no `CampaignHub`. `CampaignUpdated` atualiza os dados na hora; `RuleOptionsChanged` atualiza as regras da mesa (`useOpcoesDeRegras`, também nos assistentes de ficha); `MemberChanged`, `SessionChanged` e `DocumentChanged` recarregam o detalhe; `InvitesChanged` recarrega os convites do modal. Se quem saiu foi a própria pessoa (ou a campanha foi excluída), ela volta para a grade com um aviso.
- **Fichas** (`SecaoFichas`, `GET /api/campaigns/{id}/characters`, `lib/api/fichas.ts`): o mestre tem as abas "Minhas fichas" (os NPCs, com o selo "Ficha de NPC") e "Outras fichas" (as dos jogadores, com o dono); o jogador só vê as dele, sem a aba "Outras" (as fichas são privadas). O cartão mostra retrato (ou iniciais), nome e dono; classe e nível chegam com o Conteúdo D&D. O filtro é por nome (e pelo jogador, no mestre). Clicar leva a `/campanhas/:id/fichas/:fichaId` (veja [Ficha](#ficha)). "Nova ficha" ("Novo NPC" para o mestre) abre o modal de criar ficha (veja [Ficha](#ficha)). `CharacterUpdated` e `CharacterDeleted` recarregam a lista.
- **Documentos** (`SecaoDocumentos`, `ArvoreDeDocumentos`, `GET .../documents/tree`, `lib/api/documentos.ts`): "Meus documentos" é a árvore própria, com pastas em até 2 níveis; "Documentos públicos" mostra os dos outros agrupados por dono, sem pastas (mestre: os dos jogadores, privados e públicos; jogador: só os públicos). Em cada nível, "Adicionar · Pasta / Documento" (`POST .../folders` e `.../documents`); a pasta tem renomear (`PUT /folders/{id}`) e excluir, e o documento tem excluir, os dois com confirmação (excluir pasta apaga tudo dentro). Arrastar e soltar (HTML5, só com mouse) usa `POST .../documents/move {item, destination, before}`: soltar numa pasta move para dentro; soltar num documento coloca antes dele. Os erros da API (por exemplo "Aqui não cabe mais um nível de pastas") aparecem como aviso sob a árvore. Cada item mostra o nome, o "há quanto tempo" e as etiquetas de visibilidade (Privado/Público) e de Diário (o documento de `journal` do detalhe). O filtro por nome abre as pastas com resultado. Clicar num documento abre a página dele (veja [Documentos](#documentos)). `DocumentChanged` recarrega a árvore.
- **Rolagens** (`SecaoRolagens`, `GET .../rolls` com cursor, `lib/api/rolagens.ts`): "Minhas rolagens" e, só para o mestre, "Todas as rolagens" (o jogador recebe da API apenas as dele). A tabela é agrupada por dia (Personagem, Jogador, Teste, Dados, Total, Hora), com o grupo "Rolagens livres · Sem ficha" e o selo "oculta" nas ocultas do mestre; a página seguinte vem ao rolar até o fim (`IntersectionObserver`, com o botão CARREGAR MAIS de reserva). "Filtrar" abre o modal com personagem (`characterId`), jogador (`userId`, só o mestre em "Todas"), dia (`date`, os últimos 7), teste (`search`) e "só as sem ficha" (`free`), com as fichas ativas e "Limpar filtros". "Rolagem livre" (em "Minhas") manda fórmula e descrição opcional em `POST .../rolls {source: "tray", formula, description}` e mostra "Saiu N em fórmula."; os erros ficam no campo (fórmula inválida com a posição, 409 `tray_paused` e `not_requested`, 429 com os segundos de espera). Sem o dado 3D: ele é da bandeja. `RollCreated` recarrega a lista.
- **Modal:** `Modal` e `FecharModal` (`src/components/comum/Modal.tsx`) fecham com Esc e clique fora, travam a rolagem da página e devolvem o foco.

## Documentos

`/campanhas/:id/documentos/:documentoId` (`src/features/documentos/`), igual ao protótipo no PC e no celular. A rota é carregada sob demanda (`DocumentoSobDemanda`): o TipTap fica fora do pacote principal. Dados em `src/lib/api/documentos.ts`: o documento em `['documento', id]` (`GET /api/documents/{id}`, sem busca ao voltar o foco).

- **Topo:** "Voltar para a campanha" e o caminho levam a `/campanhas/:id#sec-documentos`. O caminho é "Campanha / Documentos / pasta / subpasta" (o `breadcrumb` da API); para quem não é dono, só "Campanha / Documentos".
- **Dono (`canEdit`):** título (até 120), Privado / Público com o texto do protótipo, a chave "Diário da campanha" (só o mestre), o seletor de pasta (as pastas dele na campanha, subpastas recuadas, e "Sem pasta"; não cria pasta) e SALVAR.
- **Quem não é dono:** o mesmo layout, com o editor só para leitura, sem barra, seletores, salvar e excluir; o autor (avatar e nome) fica no lugar dos controles, e o rodapé mostra "Atualizado há 5 min".
- **Editor** (`useEditorDoDocumento`, TipTap 3): StarterKit (títulos 1 e 2, lista, citação, sublinhado e link) mais `Image` e `Placeholder` ("Comece a escrever..."). A barra (`BarraDoEditor`) tem Negrito (Ctrl B), Itálico (Ctrl I), Sublinhado (Ctrl U), Título 1, Título 2, Lista, Citação, Link (Ctrl K) e Imagem, com a dica "morna" do protótipo (`Dica`: a primeira espera, as vizinhas abrem na hora). No Mac, as dicas mostram ⌘. No celular, a barra rola na horizontal e as dicas somem.
  - **Link:** o modal pede a URL; só http e https (sem protocolo, ganha `https://`). Abre em nova aba (`target="_blank"`, `rel="noopener noreferrer"`). Com o link já na seleção, dá para editar ou remover.
  - **Imagem:** PNG, JPEG, WebP ou GIF de até 5 MB (`problemaDaImagem`), enviada por `subirImagem(arquivo, 'document')` (`src/lib/api/uploads.ts`) e inserida com `src` = `publicUrl`.
- **Salvar (manual):** SALVAR vira "SALVAR •" com mudança; Ctrl S (Cmd S) também salva. `PUT /api/documents/{id}` com `{title, content, visibility, folderId}`; a pasta nova só vale ao salvar. O rodapé mostra "Alterações não salvas" ou "Salvo às 21:52" ("Salvo em 28/11 às 21:52" quando não é de hoje). 400 vai para o aviso flutuante em vinho; 403 e 404 trocam a página por "Documento não encontrado".
- **Sair sem salvar:** link interno e voltar abrem "Salvar as alterações?" (Continuar editando, DESCARTAR, SALVAR), pelo `useBlocker` do React Router (`useSaidaProtegida`). Fechar ou recarregar a aba mostra só o aviso nativo (`beforeunload`).
- **Diário:** `PUT /api/documents/{id}/journal {marked}`, desativado enquanto o documento (salvo ou na tela) estiver privado ("Só um documento público pode ser o diário"). 409 avisa e busca o documento de novo. Salvar como privado tira a marca (a chave segue a resposta).
- **Excluir:** EXCLUIR DOCUMENTO abre "Excluir este documento?". "Puxe para amassar" (`useAmassar` e `PecasDoPapel`): segurar a orelha da folha troca a folha por um `PaperCrumple` no mesmo lugar (num portal, com a foto da folha desenhada num canvas) e passa para ele o mesmo toque; soltar na lixeira encolhe o papel para dentro dela e abre o mesmo modal, soltar fora devolve a folha. O three.js só é baixado quando o ponteiro chega na orelha. Pelo teclado (Enter ou Espaço na orelha) e com o movimento reduzido, a orelha abre o modal direto. Se o WebGL falhar (`onError`), a orelha e a lixeira somem e fica só o botão. Depois de excluir, volta para a seção Documentos com o aviso "Documento “X” excluído.".
- **Tempo real:** a página abre a campanha no `CampaignHub` e ouve o `DocumentChanged` do documento: `deleted` (ou a pasta dele excluída) avisa "Este documento foi excluído." e volta para a campanha; `updated` e `moved` buscam o documento de novo, e uma versão nova entra no editor se não houver mudança local. Com mudança local (o dono em outra aba), aparece "Este documento foi alterado em outra aba. Salvar aqui sobrescreve.". A própria gravação também chega como evento e é ignorada. Salvar, marcar o diário e excluir invalidam a árvore e o detalhe da campanha.

## Ficha

`/campanhas/:id/fichas/:fichaId` (`src/features/fichas/`), igual ao protótipo no PC; abaixo de 1024 px, a versão do celular. A rota é carregada sob demanda (`FichaSobDemanda`): o react-grid-layout fica fora do pacote principal. Dados em `src/lib/api/fichas.ts`: a ficha em `['ficha', id]` (`GET /api/characters/{id}`, sem busca ao voltar o foco) e o layout em `['ficha', id, 'layout']`.

- **A ficha segue o sistema da campanha** (`system.slug` do detalhe). A página é genérica e só conhece a definição do sistema (veja [Como adicionar um sistema](#como-adicionar-um-sistema)). Sistema sem definição no front: "Este sistema ainda não tem ficha no RPGuild." no lugar dos cards. 403/404 ou ficha de outra campanha: "Ficha não encontrada".
- **Cabeçalho:** "Voltar para a campanha" (`/campanhas/:id#sec-fichas`), retrato (ou iniciais), nome da campanha, nome, o resumo da definição ("Elfo · Patrulheiro 5 · Andarilho"), o lápis do "Editar personagem", o indicador de salvamento e ORGANIZAR FICHA. Ficam de fora por enquanto: descansos, Ajustes e a bandeja da mesa (veja [Rolagens pela ficha](#rolagens-pela-ficha)).
- **Editar personagem** (`ModalEditarPersonagem`): o nome (`name`, até 80) e os campos que a definição pedir (`CamposDoPersonagem`; no D&D, espécie, antecedente e a classe inicial: nome, nível com − e + e dado de vida). É um rascunho: só vale ao SALVAR.
- **Quem não é dono** (`canEdit` false, o mestre vendo a ficha de um jogador): tudo só leitura, sem lápis, sem adicionar nem remover. "Organizar ficha" continua (o layout é de quem vê).
- **Nova ficha** (`ModalNovaFicha`, aberto pelo cartão da seção Fichas): se a definição do sistema tem `AssistenteDeCriacao` (D&D 2024), abre o assistente (veja "Assistente de criação" abaixo); o link "Criar ficha livre" leva ao formulário simples: nome (obrigatório, até 80), retrato opcional (recortado em quadrado, 512 px, enviado como `portrait`) e os campos de identidade da definição (no D&D: espécie, antecedente e a classe inicial, com nível começando no 1 e dado de vida). Para o mestre, o título é "Novo NPC", com o selo "Ficha de NPC". Sistema sem definição: só nome e retrato. `POST /api/campaigns/{id}/characters` com `{name, portraitPath?, data}` (`useCriarFicha`), em que `data` é o do sistema e `system` = slug da campanha. Deu certo: a lista é buscada de novo e a ficha nova abre.
- **Assistente de criação** (`sistemas/dnd2024/criacao/`, seção 12.1 da especificação): sempre nível 1, tudo lido do catálogo. Passos: Classe → Antecedente → Espécie → Atributos → Equipamento → Magias (só se a classe conjura) → Detalhes → Resumo. O estado fica só na memória (sem rascunho no banco): fechar com algo escolhido pede confirmação e o navegador avisa ao sair da aba. O "Próximo" só avança com o passo completo (clicado antes, mostra o que falta); os passos anteriores ficam clicáveis. O resumo mostra os números do motor (`numerosDaFicha` na ficha montada) e "Criar ficha" grava com `hp.current` = PV máximo.
  - **Escolhas:** as `choices` da classe, das características de nível 1 (Estilo de Luta, Maestria em Arma, Ordem Divina/Primitiva, Invocação, Gíria de Ladrão), do antecedente, da espécie/subespécie e dos talentos (o de origem e os escolhidos), cada uma no passo do dono, gravadas em `choices` com `<type>:<slug>:<id>`. A Especialização do Ladino aparece no passo da Espécie (depende das perícias da origem). Talento escolhido por uma escolha (Estilo de Luta, Versátil) entra também em `feats` com `source` = dono (`feature:guerreiro-estilo-de-luta`, `species:humano`); o de origem do antecedente entra com `source: "background:<slug>"`. A lista do Iniciado em Magia vem fixa do antecedente. "Sugestão do livro" aplica o `recommended`.
  - **Antecedente:** +2/+1 ou +1/+1/+1 entre os 3 atributos dele, em `abilityIncreases` (`source.kind: "background"`).
  - **Idiomas:** Comum + 2 da tabela padrão (não raros, com faixa no d12) em `extraProficiencies` (`type: "language"`, `key` = slug).
  - **Atributos:** arranjo padrão (começa na `standardArrayByClass` da classe; escolher um valor já usado troca os dois), compra de pontos (27, de 8 a 15) ou rolagem: uma chamada `POST /rolls` (`source: "character"`, sem ficha) com `4d6kh3` seis vezes; os 6 valores ficam travados (sem rolar de novo) e o jogador distribui. **A rolagem só aparece ("Rolagem 4d6") se a campanha ligar `ruleOptions.allowRolledAbilities`**; desligada, só arranjo padrão e compra de pontos, e quem estava na rolagem com a opção desligada no meio do assistente volta ao arranjo padrão com um aviso. Vale também para NPC do mestre; a "ficha livre" não rola nada.
  - **Equipamento:** opção da classe e do antecedente escolhidas à parte (todas as do catálogo: o Guerreiro tem A, B e C). Armadura, escudo e armas vão para `inventory.equipment` com `equipped: true`; o resto para a mochila. Pacotes abrem nos itens de dentro; munição conta as unidades do pacote (Flechas = 20, peso por unidade); itens iguais somam. Item "um à escolha" pede o item. O Mago sempre recebe o grimório. Moedas = soma das duas opções.
  - **Magias:** as escolhas `spell` das características de conjuração (truques + extra do Taumaturgo/Mago primitivo, preparadas; Mago: grimório 6 → `spellcasting.spellbook`, prepara 4 do grimório) e dos talentos (Iniciado em Magia: truques e a magia de nível 1 `alwaysPrepared`) vão para `spellcasting.spells` com `ref`, nível, concentração e o dano do nível da magia; não entram em `choices`.
  - **Detalhes:** nome, retrato, tendência (nome do catálogo em `identity.alignment`) e personalidade. PV do nível 1 = máximo do dado (`hpByLevel[0]`) + mod. de CON (motor).
- **Retrato** (`RetratoDaFicha`, só o dono): clicar no retrato abre "Trocar retrato" (escolher, recortar em quadrado, `POST /api/uploads/sign` com `portrait` e `PATCH {portraitPath}` pelo salvamento automático) e "Remover retrato" (`PATCH {portraitPath: null}`, sem confirmação). Os erros são os do site ("Use uma imagem PNG, JPEG, WebP ou GIF.", "Não foi possível enviar a imagem. Tente de novo."). Sem retrato, as iniciais.
- **NPC** (`isNpc`): o selo "Ficha de NPC" ao lado do nome e, para o mestre, a faixa "Ficha de NPC. Fulano é um personagem do mestre: só você vê esta ficha." Fora isso, igual à do jogador.
- **Excluir** (só o dono): menu ⋯ do cabeçalho → "Excluir ficha" (`ModalExcluirFicha`), em dois passos como a campanha: o nome exato da ficha e a frase "desejo excluir a ficha" (exatos, ignorando os espaços das pontas). `DELETE /api/characters/{id}` com `{confirmName, confirmPhrase}`; o 400 mostra o texto da API. Deu certo: "Ficha excluída.", volta para `/campanhas/:id#sec-fichas` e a lista é buscada de novo.
- **Tempo real:** a página mantém o `CampaignHub` aberto (`useCampanhaAoVivo`); `CharacterUpdated` e `CharacterDeleted` chegam direto para o dono e o mestre. `CharacterUpdated` de outra conexão entra no cache (`aplicarRemoto`) se o `updatedAt` for mais novo que o local; o que está pendente aqui vale por cima e sai logo depois, e o eco do próprio PATCH é ignorado. Retrato trocado busca a ficha de novo (o evento só traz o path). `CharacterDeleted` avisa "Esta ficha foi excluída." e volta para a campanha (menos quando a exclusão foi nesta aba). Na página da campanha, os dois eventos recarregam a lista.
- **Edição no próprio lugar** (`componentes/`): `CampoNumerico` (só inteiros, ou decimais com `decimal`; vazio ou inválido volta ao último válido; salva ao sair do campo ou com Enter), `CampoDeTexto` e `TextoLongo` (salvam enquanto digita), `Contador` (marcas de uso), `SeletorDeProficiencia` (o losango vazio, meio cheio e cheio), `ListaEditavel` (excluir some na hora e mostra o aviso com "Desfazer", que põe o item de volta no mesmo lugar), `DicaInfo` (o "i": abre no hover, foco ou toque; fecha ao tocar fora ou com Esc) e `useTextoQueCabe` (texto de botão que não cabe diminui até 9 px).

**Salvamento automático** (`useSalvamentoAutomatico`)

- Cada mudança entra na hora no cache (otimista) e vira um `PATCH /api/characters/{id}` com `application/merge-patch+json` só com o que mudou (ex.: `{"data":{"hp":{"current":12}}}`). Listas vão inteiras, porque o merge patch substitui listas.
- As mudanças de ~600 ms se juntam num PATCH só; um PATCH por vez (o que chega no meio espera o anterior).
- Indicador: "Salvando…", "Salvo" ou "Não foi possível salvar. Tentar de novo" (as mudanças ficam guardadas até dar certo).
- 400 (ex.: passou de 512 KB): aviso em vinho com o texto da API, e a mudança some da tela.
- Sair da página com PATCH na fila manda na hora; fechar a aba com pendência mostra o aviso nativo.
- O merge patch fica em `src/features/fichas/remendo.ts` (`aplicarRemendo`, `juntarRemendos` e o tipo `Remendo<T>`).

**Organizar ficha** (`useLayoutDaFicha`, `layout.ts`)

- **PC (≥ 1024 px):** react-grid-layout com 12 colunas (linha de 32 px, espaço de 12 px). Layout padrão da definição; cada card tem tamanho mínimo. No modo organizar, a faixa "Organizando a ficha." com RESTAURAR PADRÃO e CONCLUIR; arrasta pelo título e redimensiona pelo canto. Fora dele, nada se mexe. Recolher (a seta do card) vale sempre.
- **Celular:** topo fixo (retrato, nome e o `TopoDoCelular` da definição) e as abas da definição, cada uma com os seus cards numa coluna. Organizar no celular só muda a ordem dentro da aba (setas ↑ ↓ ou arrastando pela alça) e recolhe; não redimensiona.
- **Minimizar tudo / Expandir tudo:** botão no cabeçalho, perto de "Organizar ficha" (PC e celular, com ou sem o modo organizar). Mostra "Minimizar tudo" quando algum card recolhível está aberto e "Expandir tudo" quando todos já estão recolhidos. Usa o mesmo caminho dos cards (a lista `collapsed` do layout, `recolhidosValidos`, o salvamento automático): no PC, `recolherTudoNoPC` mantém as posições e as alturas de aberto, então expandir devolve cada card ao tamanho que tinha; no celular, `recolherTudoNoCelular` vale para todas as abas. O layout é de quem vê, então o mestre vendo a ficha de um jogador também pode usar (salva o layout dele, como o recolher de cada card).
- **Layout salvo** (`GET/PUT/DELETE /api/characters/{id}/layout`, ~600 ms depois de mexer), um objeto só, com as duas partes independentes:

  ```json
  {
    "version": 1,
    "desktop": {
      "items": [{ "i": "pv", "x": 7, "y": 0, "w": 5, "h": 6 }],
      "collapsed": ["moedas"]
    },
    "mobile": { "tabs": { "atributos": ["salvas", "atributos", "sentidos"] }, "collapsed": [] }
  }
  ```

  RESTAURAR PADRÃO no PC tira só `desktop`; no celular, só `mobile` (PUT com a outra parte). Se as duas ficarem vazias, DELETE. Card que não existe mais na definição é ignorado; card novo entra na posição padrão.

## Rolagens pela ficha

Clicar num número da ficha rola na hora (sorteio no servidor). Código em `src/features/fichas/rolagens/` (o que é da ficha) e `src/features/rolagens/` (o que a bandeja do R2 também usa).

- **O que rola:** a definição do sistema diz, em `testes(data)`, tudo o que a ficha rola: `{categoria, key, label, formula, usaD20}`, com a categoria em `skill`, `ability`, `saving_throw`, `initiative`, `attack`, `damage`, `spell` ou `other`. No D&D 2024 (`sistemas/dnd2024/testes.ts`): as 18 perícias, os 6 atributos, as 6 salvaguardas e a iniciativa (1d20 + o bônus calculado, com as chaves do `data`, porque o pedido de teste do mestre compara `type` e `key`), o acerto de cada ataque (1d20 + `toHit`) e, só quando o texto do campo é uma fórmula válida, o dano de cada ataque e o dano/cura de cada magia (o campo `damage` da magia). Acerto e dano são cliques separados.
- **Fórmula válida** (`formulaValida` em `features/rolagens/formula.ts`): espelha a regra da API (`NdM` com M em 4, 6, 8, 10, 12, 20 e 100; `rX`, `!`, `khX`/`klX`; `+ - *` e parênteses; até 100 caracteres e 50 dados) só para decidir se é clicável. A palavra final é da API (400 com `position` e `reason`, que vira aviso).
- **Clicável:** os cards usam `Rolavel` (o número vira um botão com o estilo "rolável" do protótipo, `aria-label` "Rolar Furtividade") e `BotaoDeRolar` (o dadinho ao lado dos campos que continuam editáveis: acerto, dano e dano/cura). Quem não é dono da ficha (o mestre vendo a de um jogador) não rola: os números ficam como texto.
- **Rolar** (`useRolagensNaFicha`): `POST /api/campaigns/{id}/rolls` com `{characterId, source: "character", description: label, formula, mode, check: {type, key}}` (o `check` só em perícia, atributo, salvaguarda e iniciativa).
  - **Modo da bandeja** (`tray.mode` do detalhe da campanha, mantido em dia por `useBandejaAoVivo` com `TrayModeChanged`, `RollRequestChanged` e `TrayPresenceChanged`): o mestre nunca é barrado; em `paused` e `only_on_request` o clique do jogador não chama a API e mostra "A bandeja está pausada pelo mestre." ou "Agora o mestre só libera o teste que ele pedir.". O 409 `tray_paused` / `not_requested` mostra o mesmo aviso e busca a campanha de novo.
  - **Pedido de teste:** com um pedido aberto em que a pessoa foi chamada (e ainda não rolou), clicar no teste pedido (mesmo `type` e `key`) manda o `rollRequestId`, em qualquer modo. O card do pedido fica para a bandeja (R2).
  - **Vantagem e desvantagem:** o seletor do painel ("Próxima rolagem de d20": NORMAL, VANTAGEM, DESVANT.) vale só para a próxima rolagem com `usaD20` e volta para NORMAL depois que a API aceita. Teste sem d20 não consome o seletor.
- **Dado 3D e alerta:** cada rolagem da própria pessoa entra numa fila (`useFilaDosDados`, uma por vez) e vai para um destino (`DestinoDosDados`): hoje, `DadosNaTela`, uma camada transparente na tela inteira, que não segura clique, com o `Dados3D` caindo nos valores do servidor (`notacaoDoDado3D`: os dados na ordem dos `results`, descartados e explosões incluídos). Com a bandeja aberta, o destino é o pote (sem o alerta; o resultado aparece no pote). Quando os dados param, aparece o `AlertaDaRolagem` (teste, personagem, `finalFormula` com "vantagem"/"desvantagem", os dados com os descartados riscados e o total; 20 e 1 naturais em destaque), que fecha sozinho em 5 s ou no clique. Só então a rolagem entra no histórico. Com o movimento reduzido, mais de 20 dados ou o 3D falhando (uma vez basta), só o alerta. O som dos dados segue o botão de som da bandeja (veja [Bandeja da mesa](#bandeja-da-mesa)).
- **Painel ROLAGENS** (`PainelDeRolagens`): no PC, ao lado da ficha (sticky, recolhe numa coluna estreita; a escolha fica no `localStorage`, `rpguild-painel-rolagens`). No celular, o botão flutuante "Rolagens" abre o mesmo conteúdo num bottom sheet. O conteúdo: o seletor de vantagem e "Clique em qualquer bônus da ficha para rolar." (só para o dono) e o histórico (`GET /api/characters/{id}/rolls` com cursor e "Carregar mais", em `['ficha', id, 'rolagens']`): quando, teste, fórmula, dados e total; o mestre vê também quem rolou. No fim, "As rolagens ficam guardadas por 7 dias.".
- **Tempo real:** o `RollCreated` desta ficha feito em outro lugar (outra aba, ou o jogador quando o mestre está olhando) entra no topo do histórico, sem animação. O da própria aba é ignorado (entra quando o alerta aparece), mesmo se chegar antes da resposta do POST.
- **Botões flutuantes:** `BotoesFlutuantes` (`src/components/comum/`) empilha os botões do canto inferior direito de baixo para cima, sem um cobrir o outro ("Rolagens", só no celular, e a bandeja). O "Tour" fica no canto esquerdo.

## Bandeja da mesa

Rolagens compartilhadas da campanha, na ficha e na página da campanha (`src/features/rolagens/`). Não é popup: fica ao lado do que está na tela.

- **Abrir e fechar:** o botão flutuante "Bandeja" (`BotaoDaBandeja`, em `BotoesFlutuantes`), com quantas outras pessoas estão com ela aberta, abre o `PainelDaBandeja`. Na ficha, no PC, a bandeja ocupa a coluna da direita no lugar do painel ROLAGENS (que volta ao fechar). Na página da campanha, no PC, ela fica presa na lateral direita; no celular, nas duas telas, sobe de baixo, sem fundo escuro. O estado é de `useBandeja` (`estado.ts`), uma bandeja por aba; sair da tela fecha (`useFecharBandejaAoSair`). Ao abrir, o foco vai para o título; Esc e o X fecham, e o foco volta para o botão.
- **Presença:** com o painel na tela, `useBandejaAoVivoNoHub` (`lib/tempo-real/campanha.ts`) chama `OpenTray` e, ao fechar ou sair, `CloseTray`; depois de reconectar (ou trocar a conexão no refresh do token) chama `OpenTray` de novo. "Na bandeja agora" mostra até 5 avatares e "+N", de `tray.openBy` do detalhe, mantido em dia pelo `TrayPresenceChanged` (`useBandejaAoVivo`).
- **Pote** (`PoteDaBandeja`): a imagem da bandeja da Início com o `Dados3D` no feltro. Ele se registra como o `DestinoDosDados` da aba: toda rolagem da campanha (o `RollCreated` e as feitas nesta aba, pela ficha ou pela bandeja) passa por ele, com o nome de quem rolou e os valores do servidor; o total aparece quando os dados param. Uma anima por vez; as outras esperam ("+N na fila") e, com mais de 3 esperando, as novas vão direto para o histórico. A mesma rolagem entra uma vez só (o POST desta aba e o evento). Com a bandeja fechada, cada um continua vendo só as próprias rolagens, na tela (como em [Rolagens pela ficha](#rolagens-pela-ficha)). A presença e o pote ficam fora da rolagem do painel, sempre à vista (em telas baixas o pote encolhe, até ~32% da altura); só o card do pedido, o rolar e as últimas rolagens rolam.
- **Tamanho dos dados** (`escalaDosDados`): 1 ou 2 dados no tamanho cheio; cada dado a mais encolhe um pouco, até 45% com 12 ou mais. No pote, o tamanho cheio é 75% do da tela.
- **Cor dos dados** (`EscolhaDaCorDosDados`, `useCorDosDados` em `src/lib/corDosDados.ts`): o botão de paleta do cabeçalho da bandeja e a seção "Dados e bandeja" do Perfil escolhem entre 8 conjuntos prontos (Dourado, o padrão, Marfim, Vinho, Safira, Esmeralda, Ametista, Prata, Obsidiana) ou "Personalizada" (o corpo na cor escolhida; números claros ou escuros pelo contraste, arestas um tom mais escuro). **Fica na conta** (`preferences.diceColor` do `GET /api/me`, gravada por `PUT /api/me/preferences`, que sempre leva os dois campos; atualização otimista com volta se der erro, em `lib/api/preferencias.ts`). O texto é o id da pronta (`dourado`) ou o hexadecimal `#rrggbb`; null, id desconhecido ou hexadecimal inválido caem no dourado. Sem sessão ou carregando, vale o dourado.
  - **Migração do navegador:** a cor ficava em `rpguild-cor-dados` (localStorage). Uma vez por aba, o `useMigrarCorDoNavegador` (no `SiteLayout`) manda a escolha antiga ao back se o servidor está sem cor e limpa a chave; quem não tinha escolha não vê nada.
  - **Cor de quem rolou:** a rolagem traz `diceColor` (no `POST` e no `RollCreated`; o histórico não traz). O pote e a tela da ficha chamam `Dados3D.rolar(notacao, { cores: coresDoTexto(rolagem.diceColor) })`, então cada rolagem sai na cor de quem rolou, inclusive a oculta do mestre vista pelos jogadores. O `Dados3D` troca só o conjunto de cores da caixa (`updateConfig`), sem baixar a biblioteca de novo; sem `cores`, vale a cor da própria pessoa (a Início).
- **Cor da bandeja** (`EscolhaDaCorDaBandeja`, `bandejaDeDados.ts`): a original (forro vermelho, `trayColor` null) e `blue`, `white`, `black`, `pink`, `purple`, `red`, em rádios com miniatura, no Perfil e no painel da bandeja (junto da cor do dado). Vem de `preferences.trayColor` e **só a própria pessoa vê a sua**. O mapa `BANDEJAS` (valor → imagem grande e miniatura) alimenta o pote da mesa e a bandeja da Início (`useImagemDaBandeja`); valor desconhecido cai na original. Os WebP ficam em `public/img/inicio/` (`bandeja-de-dados-<cor>.webp`, 1059×884, e `-mini.webp`, 240×200), todos com o mesmo feltro da original, então o `FELTRO` vale para todos.
  - **Como adicionar uma cor:** aceite o valor no back (`RegrasDePreferencias.CoresDaBandeja`), exporte os dois WebP (1059×884 com a mesma geometria e a miniatura de 240 px), acrescente a entrada em `BANDEJAS` e o valor em `CorDaBandeja` (`lib/api/preferencias.ts`).
- **Rolar** (`RolarNaBandeja`), com `POST .../rolls {source: "tray", ...}`:
  - **Da ficha:** a ficha (o jogador, as dele; o mestre, todas da campanha), a categoria (Perícias, Atributos, Salvaguardas, Ataques, Outros) e o teste, dos `testes(data)` do sistema, com o `check` como a API pede. Teste com d20 tem NORMAL / VANTAGEM / DESVANT., que vale uma rolagem e volta para NORMAL. Com a ficha de um jogador (só leitura), o mestre rola com o bônus dela como rolagem sem ficha, com a descrição "Furtividade · Rowan": a API só aceita o `characterId` das fichas da própria pessoa (do mestre, os NPCs). Essa rolagem não entra no histórico da ficha nem responde a um pedido. No D&D, o ataque e o dano da ficha passam pelo mesmo caminho do botão da ficha (`uso/criticos.ts`): o 20 natural marca o crítico daquele ataque, o 1 natural avisa "Erro automático" e o dano seguinte rola todos os dados em dobro (`dobrarDados`) com os modificadores uma vez, voltando ao normal ao rolar o dano ou outro ataque. O pedido de teste do mestre só pede teste (atributo, perícia, salvaguarda, iniciativa): não tem dano nem crítico.
  - **Dados livres:** d4, d6, d8, d10, d12, d20 e d100 (clique adiciona; o "−" e o botão direito tiram), até 12 dados, e o modificador. A fórmula ("2d6+1d20+3") passa pelo `formulaValida`.
  - **Oculta (só o mestre):** o interruptor "Oculta (só o mestre vê)" manda `visibility: "gm_hidden"` na próxima rolagem da bandeja (depois volta a pública). As rolagens pela ficha são sempre públicas. Para os jogadores, a API manda só os dados, sem valores (`semValores`): o pote rola os mesmos dados sem resultado definido e fica borrado, e o histórico mostra "?" borrado. Nenhum número que a API não mandou aparece.
  - **Espera:** depois de rolar, o botão fica em "AGUARDE Xs" por 4 s; no 429, pelo `retryAfterSeconds` da API. Só na bandeja (pela ficha não há espera).
  - **Erros:** o modo da bandeja é conferido antes (`conferirBandeja`, o mesmo da ficha) e o 409 `tray_paused` / `not_requested` mostra o mesmo aviso; falha de rede mostra "Não foi possível rolar agora..." e o que a pessoa montou continua lá. O envio (espera, 429, 409) fica em `useEnviarPelaBandeja`, usado também pelo card do pedido; a espera é uma só (`useBandeja.esperaAte`).
- **Últimas rolagens da mesa** (`FeedDaBandeja`, `GET .../rolls/feed?limit=20`, em `['campanha', id, 'bandeja', 'feed']`, buscado a cada vez que a bandeja abre): quem, o que, fórmula, dados, quando e total, sem animação. Cada rolagem entra quando para no pote. Pedido encerrado aparece como uma linha ("Pedido · Percepção — Rowan 18 · Selene 7"); o `RollRequestChanged` encerrado busca o feed de novo.
- **Som:** o botão do cabeçalho silencia os dados do pote e da tela da ficha (os sons da própria dice-box-threejs). Preferência de cada pessoa no navegador (`rpguild-som-dados`, `useSomDosDados`); o `Dados3D` muda o volume sem recarregar.
- **Movimento reduzido:** sem o dado 3D (no pote e na tela); só o resultado.
- **Reconexão:** quando a conexão com o `CampaignHub` volta (ou é trocada no refresh do token), `useReconexaoDaCampanha` avisa e o `useBandejaAoVivo` busca o detalhe da campanha de novo, refazendo o modo e o pedido (eventos do meio podem ter se perdido).

### Modo da mesa

- **Selo** (`SeloDoModo`, em `ModoDaMesa.tsx`): no cabeçalho da bandeja, para todos, com o texto e a cor do protótipo: "Livre" (verde), "Só quando pedido" (azul) e "Pausada" (vinho). Vem de `tray.mode` do detalhe e muda na hora com o `TrayModeChanged`.
- **Seletor** (`SeletorDoModo`, só o mestre): "Modo da mesa" no cabeçalho, com Livre / Só quando pedido / Pausada (botões com `aria-pressed`). `PUT /api/campaigns/{id}/tray {mode}`: o modo muda na hora no cache; se a API recusar, volta e avisa.
- **Para o jogador:** em "Só quando pedido" e "Pausada", o seletor de rolagem da bandeja dá lugar a um aviso ("Só quando pedido: aguarde o mestre pedir um teste.", "Bandeja pausada pelo mestre. Ninguém rola agora."); se ele foi chamado num pedido aberto, o aviso aponta para o card. Na ficha, clicar num bônus fora do pedido mostra o aviso do R1 e não rola. O mestre nunca é barrado.

### Pedido de teste

- **Pedir** (aba "Pedir teste", `PedirTeste`, só o mestre): o teste (Perícias, Atributos, Salvaguardas, Iniciativa; a `key` e o `label` saem dos `testes` do sistema sobre uma ficha vazia), quem rola (os jogadores da campanha, todos marcados para começar) e a CD opcional, de 1 a 99, que só ele vê. `POST /api/campaigns/{id}/roll-requests {check: {type, key, label}, userIds, dc?}`; o pedido entra no cache na hora. Com um pedido aberto, a aba mostra o aviso no lugar do formulário. O 409 (outro pedido abriu no meio) avisa e busca a campanha; o 400 com `rejected` avisa e busca os jogadores.
- **Card** (`CardDoPedido`, no topo da bandeja, para todos): "O mestre pediu" com o teste e os chamados ("aguardando" ou o total), numa lista com `aria-live="polite"`. Fonte: `tray.rollRequest` do detalhe, atualizado pelo `RollRequestChanged` (que não traz a campanha: vale para a da tela) e, quando um chamado rola o teste pedido (`RollCreated`), pela busca do detalhe.
- **Responder:** o chamado que ainda não rolou tem o botão "ROLAR PERCEPÇÃO (+5)" com o bônus da ficha dele (a aberta na tela, se for dele; senão, a primeira), em qualquer modo. Vai pela bandeja com `characterId`, `check` e `rollRequestId` (a espera de 4 s vale). Também dá para responder clicando o bônus certo na ficha (R1). Depois de rolar, o botão some e aparece o resultado.
- **Mestre:** vê a CD, ✓ ou ✗ de cada um (o `success` que só ele recebe) e "Encerrar pedido" (`POST .../roll-requests/{rid}/close`). O 404 ou 409 (já encerrado) avisa "Este pedido já foi encerrado." e busca a campanha. Encerrado (pelo mestre ou sozinho, quando todos rolam), o card some e o pedido vira uma linha nas últimas rolagens ("Pedido · Percepção — Rowan 18 · Selene 7"). Os jogadores nunca recebem a CD.

## Como adicionar um sistema

1. Crie a pasta `src/features/fichas/sistemas/<slug>/` (o mesmo `system.slug` da API).
2. Exporte uma `DefinicaoDeSistema` (`sistemas/tipos.ts`): `slug` e `nome`; `versao`, `lerDados` (schema Zod com os padrões e a migração de versão) e `dadosIniciais`; os `cards` (id, título, dica, ícone, componente, tamanho mínimo, se recolhe); o `layoutPadrao` do PC e as `abas` do celular; o `TopoDoCelular`; o `resumo` do cabeçalho; os `CamposDoPersonagem` do "Editar personagem"; os `testes` (tudo o que a ficha rola, veja [Rolagens pela ficha](#rolagens-pela-ficha)); as contas (`calculos`) e as `dicas`. Os cards leem a ficha com `useFichaAberta<SeusDados>()` (`dados`, `mudarDados`, `mudarNotas`, `podeEditar`) e podem usar os componentes de `fichas/componentes/` (inclusive `Rolavel` e `BotaoDeRolar`, com os mesmos testes da definição).
3. Registre a definição em `sistemas/registro.ts`.
4. Ative o sistema no back (`game_systems.is_active`), para as campanhas poderem escolhê-lo.

A página, a grade, o organizar, o salvamento, o "Editar personagem", os avisos com Desfazer e as dicas não importam nada de sistema nenhum.

## Estrutura do `data` (D&D 2024)

Versão **2** (seção 12.16 da [especificação do Conteúdo D&D](../docs/conteudo-dnd/especificacao.md)). O front define (`sistemas/dnd2024/dados.ts`, schema Zod); a API não valida. A ficha guarda as **escolhas** do jogador, com referência opcional ao catálogo (`ref = {type, slug, origin: "2024" | "legacy"}`, lido pela [API de catálogo](../api/README.md#catálogo-api)); os números saem das contas (`calculos.ts`). Chaves em inglês e camelCase. Na leitura, `{}`, chave faltando ou valor inválido viram o padrão (o que veio continua gravado até o campo ser editado); item de lista que não dá para ler é ignorado, e item sem `id` ganha um pela posição. **Sem migração:** `data` sem `version: 2` (as fichas v1, de teste) é lido como os padrões da v2. Toda ficha tem ao menos a classe inicial (`classes[0]`). Por enquanto nada cria `ref` (vem com "adicionar do catálogo"); o esquema só aceita e preserva.

| Chave | Formato (padrão) |
| --- | --- |
| `version`, `system` | `2`, `"dnd2024"` |
| `identity` | `{speciesRef?, subspeciesRef?, backgroundRef?, speciesText, backgroundText, classes: [{ref?, name, subclassRef?, level (1–20), hitDie (d6 \| d8 \| d10 \| d12), hpByLevel: number[]}], xp?, alignment?}`. `classes[0]` = classe inicial; `hpByLevel[0]` = PV do 1º nível dela, sem a CON. Padrão: uma classe sem nome, nível 1, d8, `[8]` |
| `abilities` | `{method: standard \| pointBuy \| rolled \| manual ("manual"), base: {str…cha} (1–30, 10)}` |
| `abilityIncreases` | `[{id, ability, amount, source: {kind: background \| species \| feat \| item \| adjustment, ref?, note?}}]` |
| `choices` | `{"class:guerreiro:pericias": ["athletics", …]}`: chave `<type>:<slug>:<id da escolha>` do registro dono (`class`, `background`, `species`, `subspecies`, `feat`, `feature`) |
| `feats` | `[{id, ref, source, atLevel?}]` |
| `extraProficiencies` | `[{type: armor \| weapon \| tool \| language \| other \| skill \| save \| expertise, key?, name, note?}]`; `key` = chave da perícia ou do atributo em `skill`, `save` e `expertise` |
| `hp` | `{current (8), temp (0)}`; o máximo é calculado |
| `hitDice` | `{used: {d6, d8, d10, d12}}` (0); o total de cada dado sai dos níveis das classes |
| `deathSaves`, `conditions`, `exhaustion` | como na v1: `{successes, failures}` (0–3); lista de condições (`blinded` … `unconscious`); 0–6 |
| `inspiration` | booleano (saiu de `combat`) |
| `inventory` | `{equipment: [item], backpack: [item]}`, item = `{id, ref?, baseRef?, name, qty, weight (kg), notes, equipped, attuned}` (no máximo 3 `attuned`). `baseRef` = a armadura ou o escudo comum de um item mágico que serve em várias bases (Armadura +1); sem ele, só o bônus do item soma na CA |
| `coins` | `{cp, sp, gp, ep, pp, showEp, showPp}` (`pp` aparece como "PL", platina) |
| `spellcasting` | `{spells: [{id, ref?, name, level (0 = truque), prepared, alwaysPrepared, source, concentration, damage, notes}], spellbook: [ref], slotsUsed: {"1".."9"}, pactSlotsUsed}` |
| `resources` | `{"usos-de-furia": {used}}` |
| `activations` | `[{id, active, concentration?}]` |
| `concentration` | `{kind: spell \| activation, id}?` |
| `attacks` | `[{id, name, range, toHit, damage, damageType, notes}]` (só os customizados) |
| `features` | `[{id, ref?, name, source, text}]` (só as customizadas) |
| `companions` | `[{id, ref?, name, type: companion \| mount \| familiar \| other, hp, ac, speed, notes}]` |
| `adjustments` | `[{id, target, key?, value, source, note?}]`; `target` como o `Effect.target` (`ac`, `initiative`, `hpMax`, `speed`, `abilityScore`, `savingThrow`, `abilityCheck`, `passive`, `spellSaveDc`, `spellAttack`…) |
| `manual` | `{speedMeters: {walk (9), swim?, climb?, fly?, burrow?}, size (tiny … gargantuan, "medium"), senses: {darkvision, other}, defenses: [{type, text}], spellcastingAbility ("int"), slotsMax: {"1".."9"}}`: o que só o catálogo daria, para a ficha sem `ref` |
| `levelUps` | `[{level, classRef, newClass, subclassSet, choicesBefore: {chave: string[] \| null}, featIds, abilityIncreaseIds, spellIds, spellbook: [ref]}]`: o que cada "Subir de nível" acrescentou (o "Desfazer último nível" desempilha); os níveis da criação não têm registro |
| `personality` | `{appearance, personality, allies, enemies, history}` |

O `notes` da ficha (campo separado da API) guarda a aba Anotações: `{text}` (texto livre). "Só você e o mestre veem as anotações."

**Motor** (`sistemas/dnd2024/motor/`, sem React): `numerosDaFicha(data, catálogo)` devolve todos os números da ficha, cada um com as partes que o formam (`explicar` monta a dica: "CA 16 = Cota de Malha 16 + Escudo 2") e os lembretes dos efeitos com `when`. Só regras 2024 (o `abilityBonuses` das raças Legacy é ignorado). Calcula: nível total e proficiência; atributos = base + `abilityIncreases` (teto 20; 30 com uma Dádiva Épica) + efeitos `abilityScore` de itens (bônus com `max`, "vira no mínimo"); salvaguardas (só da classe inicial, mais `grants` e `extraProficiencies`), perícias (Sem treino, Proficiente, Especialista) e as passivas (+5/−5 com vantagem/desvantagem sem `when`); PV máximo (Σ `hpByLevel` + CON × nível + `hpBonus` + efeitos `hpMax`); CA (a maior entre sem armadura, armadura equipada com o `dexCap`, e as `acFormula`; escudo +2 só com treino; depois efeitos `ac` e ajustes); iniciativa; deslocamento, tamanho e sentidos da espécie e dos `grants` (força mínima da armadura pesada: −3 m); defesas do catálogo; CD e ataque de magia por atributo (`conjuracao.porAtributo`; cada magia usa o da classe de origem, `source` = slug da classe, ou o atributo escolhido no talento; sem `source`, o da 1ª classe que conjura) e por classe (`porClasse`, com o limite de preparadas da tabela dela); espaços de magia (a tabela da classe quando só uma conjura; com duas ou mais, `multiclassSpellSlots` pelo nível de conjurador: Bardo, Clérigo, Druida, Feiticeiro e Mago inteiros + metade, para cima, de Paladino e Patrulheiro) e os de Pacto separados; recursos (`resources` das classes, subclasses, características, traços e talentos, com `byLevel` pelo nível da classe dona; os de máximo 0 ficam de fora); ataques por ação (o maior `attacksPerAction`, sem somar entre classes); truques escalam pelo nível total; capacidade de carga (FOR × 7,5 kg × multiplicador do tamanho); proficiências em armaduras, armas, ferramentas e idiomas com a origem; aviso de armadura sem treino. Efeitos com `when` não entram na conta (viram lembrete na dica); `requires` olha equipado (empunhado = equipado), sintonizado, armadura, escudo, ativação ligada e Incapacitado; item que exige sintonização só vale sintonizado. Ajustes manuais somam por último.

**Catálogo na ficha** (`useCatalogoDaFicha`): com alguma `ref`, busca em lote (`POST .../content/batch`, `lib/api/conteudo.ts`) só o que a ficha usa (classes, subclasses, espécie, subespécie, antecedente, talentos, itens e a base dos itens mágicos, características até o nível, nomes de ferramentas, idiomas e armas), repetindo até não faltar nada. Cache só em memória (TanStack Query, `staleTime`/`gcTime` infinitos por sessão). A ficha abre na hora com as contas provisórias e troca pelos números do motor quando a identidade chega; ficha sem `ref` fica nas provisórias. O `testes` (bandeja, pedido do mestre e números clicáveis) usa os mesmos números (`useCatalogo` na definição do sistema). Com o catálogo, os campos manuais de deslocamento, tamanho (só escolhe entre as opções da espécie) e atributo de conjuração ficam ocultos; sentidos, defesas e proficiências do catálogo aparecem antes dos manuais, que somam.

**Adicionar do catálogo** (`sistemas/dnd2024/catalogo/`): o botão "Do catálogo", ao lado do "Adicionar" do Inventário (`equipment` e `magicItem`), das Magias (`spell`), das Características (`feature` e `feat`) e dos Companheiros (`monster`), abre o `ModalDoCatalogo` (um componente só): busca por nome (com pausa de 250 ms, mín. 2 letras; o servidor ignora acento), filtros da API por tipo (magia: nível, escola, classe; equipamento: tipo; item mágico: raridade; criatura: ND e tipo; característica: classe; talento: categoria), Legacy junto com o 2024 com o selo e a caixa "Mostrar Legacy" (ligada; desligada pede `origin=2024`), a lista com nome e `summary` e o detalhe com a descrição completa (`GET` do registro) em markdown (`react-markdown` + `remark-gfm`, carregados com `lazy` só no detalhe). O modal fica aberto depois de adicionar ("Adicionado à ficha: …"); o rodapé leva a `/creditos` (nova aba). O que grava: item com `ref` (o que já está no inventário soma na quantidade; item mágico que exige sintonização é sempre uma linha nova; equipamento em pacote, como Flechas (20), entra por unidade, com "Pacotes de 20" no modal), magia com `ref`, `level`, `concentration`, `damage` e `source` = `''`, característica em `features` com `ref` (o motor aplica os `grants`/`effects` dela, sem contar duas vezes a que a classe já dá), talento em `feats` com `source` = `'manual'` (pré-requisito não cumprido vira aviso na lista e no card, sem bloquear) e companheiro com `ref`, PV, CA e deslocamento do bloco (editáveis depois) e o tipo escolhido no modal. Magia, característica e talento já na ficha ficam bloqueados no modal ("já está na ficha"), menos o talento repetível.

**Registro com `ref` na ficha** (`motor/leitura.ts`): nome, peso, nível, concentração, dano e descrição vêm do catálogo na hora (`lerRef`, `nomeDoItem`, `pesoDoItem`, `magiaNaFicha`, `cargaDaFicha`); o gravado é só a reserva enquanto carrega. O nome vira um link para a descrição (`NomeDoCatalogo`), com o selo Legacy; ref que não existe mais mostra o nome gravado e "não encontrado no catálogo". Quantidade, equipado, sintonizado, preparada, PV do companheiro e anotações continuam da ficha. As rolagens de magia usam o dano do catálogo. A carga usa o peso do catálogo (item mágico pesa a base, quando ela é conhecida).

**"Editar personagem" com o catálogo** (`catalogo/SeletoresDoPersonagem.tsx`, só fora do "Nova ficha"): seletores de espécie, subespécie (as da espécie), antecedente, classe e subclasse (as da classe), com "— Fora do catálogo" para voltar ao texto livre. Só gravam as `ref`; com a `ref`, o campo de texto daquele item some. Trocar a classe também grava o nome e o dado de vida dela, refaz os PV por nível com o valor fixo e tira a subclasse; trocar a espécie tira a subespécie. Se o dono trocado (classe, espécie e a subespécie que sai junto, ou antecedente) tem escolhas gravadas, aparece a confirmação "Isso apaga as escolhas de …"; ao confirmar, só as `choices` com `<type>:<slug>:` desse dono são apagadas (merge patch com `null`). Sem confirmar, nada troca.

**Subir de nível** (`sistemas/dnd2024/nivel/`, botão no cabeçalho pela `AcoesDoCabecalho` da definição): só para quem edita e só com a `ref` da classe inicial; desativado no nível total 20 ("nível máximo"). Assistente de um nível por vez, só na memória (aviso ao sair com algo escolhido): Classe (continuar numa atual ou começar outra; XP atual e o que a tabela `characterAdvancement` pede, só como sugestão; pré-requisito de multiclasse da nova e das atuais só avisa), PV (fixo, padrão, ou 1 dado rolado pelo servidor com `rolarSemFicha`, **só se a campanha ligar `ruleOptions.allowRolledHp`**; desligada no meio do assistente, quem escolheu rolar volta ao fixo; mostra o total com a CON, mínimo 1; grava só o dado em `hpByLevel`), Características (as do nível da classe e da subclasse, a subclasse no `subclassLevel` e as escolhas: as do próprio nível, as que crescem com a tabela, `atLevel`/`atClassLevel`, `multiclass.choices` na classe nova), Talentos (Aumento no Valor de Atributo, outro talento ou Dádiva Épica, com o aviso de pré-requisito; os "+1" de `abilityIncrease` com o teto do talento), Magias (truques, preparadas e grimório pela tabela, até o maior espaço da classe; Mago prepara do grimório; as "sempre preparadas" da subclasse entram sozinhas) e o Resumo (antes → depois com o motor na ficha já alterada). Confirmar grava a classe (`level` + 1 e o PV, ou a classe nova com `level: 1`), as `choices` somadas às que já havia, `feats` com `atLevel` (nível total), `abilityIncreases` com origem `feat`, as magias com `source` = slug da classe e o registro em `levelUps`; o PV atual sobe o que o máximo subiu. "Desfazer último nível" (com confirmação) reverte o último registro: tira o PV, o nível (ou a classe), a subclasse escolhida nele, devolve as `choices` de antes e apaga talentos, aumentos, magias e grimório dele; PV atual e dados de vida gastos não passam do novo máximo. As opções de característica e os talentos com pré-requisito não cumprido aparecem com o aviso em vinho (não bloqueiam).

**Descansos, recursos, ativações e concentração** (`sistemas/dnd2024/uso/`, prompt 9a): a ficha só guarda o que foi usado e o que está ligado; o motor calcula os máximos e os efeitos. Os botões "Descanso curto" e "Descanso longo" (só o dono) ficam no cabeçalho, ao lado do "Subir de nível" (`AcoesDoPersonagem`, que também mostra a concentração ativa com "Encerrar"); sem 1 PV, avisam e não abrem; nada é gravado até confirmar. **Curto:** gasta Dados de Vida um por vez, do tipo que o jogador escolher, rolando (servidor, `rolarSemFicha`, sai na bandeja) ou pela média fixa; cada dado cura dado + CON (mín. 1), sem passar do máximo; voltam os recursos `shortRest`, a parte `partialRecharge` de descanso curto e os espaços de Pacto. **Longo** (com confirmação): PV cheios e temporários zerados, todos os Dados de Vida, −1 de exaustão, espaços de magia e de Pacto, recursos `longRest` e `dawn` (`dawn` conta como longo), item com cargas `dawn` sem fórmula de `regain` (com fórmula, o jogador ajusta à mão), ativações desligadas e concentração encerrada. **Recursos** (card novo, `cards/Recursos.tsx`): os `resources` de classe, subclasse, espécie, talento e item, mais o contador das conjurações grátis sem recurso próprio (`livre:<magia>`) e as cargas dos itens (`carga:<id do item>`); o máximo vem do motor (`counter`, `byLevel`, `perClassLevel`, `rechargeFromLevel`), as bolinhas gravam `resources[id].used` (até 12; acima disso, um campo com os usos restantes). **Ativações** (no card "Ataques e ações", por tipo de ação, e em "Ligadas agora"): o interruptor paga o `cost` em ordem (o recurso, se tem usos; senão o espaço de magia, com a escolha do nível ou do Pacto); ligada, os `effects` e `grants` entram no motor (bônus, penalidade, `set`, `setMin`, `multiply`, resistência, imunidade, vulnerabilidade); os de d20 (vantagem etc.), os de dado ("1d4") e os com `when` ficam como lembrete. `endsWhen` e `duração` são texto; desligam sozinhas só `incapacitated` e `heavyArmor`. `tempHp` soma ao PV temporário (fica o maior). Dano de ativação rola pelo caminho de dano da ficha. **Conjurar** (card de Magias, também nas magias concedidas por características, como a Marca do Caçador): escolhe o espaço (≥ nível da magia), o de Pacto, a conjuração grátis ou o ritual (só classe com `ritualCasting`); truque não gasta; magia de concentração inicia `concentration` (uma só; trocar pede confirmação). Ao sofrer dano concentrando, o botão DANO mostra a CD (maior entre 10 e metade do dano, máx. 30) e rola a salvaguarda de CON pelo servidor (a concentração acaba se o total for menor); Incapacitado (e as condições que o incluem) e 0 PV encerram sozinhos.

**Condições, exaustão, bônus das ativações, crítico e ajustes** (prompt 9b): o motor lê os `effects` das condições marcadas e das que elas incluem (`includes`, pelo slug do catálogo) e os aplica, sem `when`, pela mesma função das ativações e dos itens (`somar`): vantagem, desvantagem e falha automática de cada d20 ficam em `Numero.d20` com a origem, e bônus em dados ("+1d4" da Bênção, "−1d4" da Perdição) em `Numero.dados`, que entra na fórmula; o que tem `when` é lembrete na dica. **Exaustão:** −2 × nível em todo d20 e −1,5 m × nível no deslocamento (nível 6: aviso de morte); vale também na ficha sem `ref`. Deslocamento 0 nas condições que mandam (nunca abaixo de 0). Armadura sem treino entra como desvantagem em FOR e DES. **Combinação** (`fichas/rolagens/modo.ts`, usada pela ficha, pela bandeja e pelo pedido do mestre): o seletor Normal/Vantagem/Desvantagem e todas as origens contam juntos; com uma de cada, a rolagem é normal; a dica do botão de rolar e a descrição da rolagem trazem o motivo ("Vantagem: seletor; Desvantagem: Envenenado → normal") e a falha automática ("Falha automática (Paralisado)": a rolagem não é bloqueada). **Ataques e dano:** cada ataque da ficha tem `kind` (corpo a corpo, à distância, magia, desarmado) e `ability` opcionais; `motor/ataques.ts` casa com eles os `effects` de ativações ligadas, itens e condições (`attackKind`, `abilities`) e os ajustes de ataque e dano: bônus numérico soma, dado entra na fórmula e é rolado pelo servidor, `damageRoll` de ativação sempre entra no dano com o `when` como dica (Marca do Caçador: "+1d6 contra o alvo marcado"); sem tipo ou atributo marcado, o bônus com restrição vira lembrete. **Crítico:** 20 natural num ataque (ou "Tratar como crítico", à mão) marca o ataque na memória (`uso/criticos.ts`); o botão de dano rola todos os dados da fórmula em dobro (os extras também) e os modificadores uma vez; volta ao normal ao rolar o dano ou outro ataque; 1 natural avisa "Erro automático". Magia com jogada de ataque ganha o botão de ataque. **Ajustes** (botão no cabeçalho, `uso/Ajustes.tsx`): alvo em português (CA, PV máximos, iniciativa, deslocamento, valor de atributo, salvaguarda, teste de atributo ou perícia, passiva, CD e ataque de magia, ataque e dano com arma), valor, origem e nota; somam por último e aparecem na dica com a origem; o de valor de atributo entra como aumento (mesmo teto).

**Item mágico com várias bases** (Armadura +1, Espada +1): no "Do catálogo", o campo Base lista as bases possíveis (`baseItem.slugs` ou o `filter`, com `exclude`) e grava `baseRef`; com uma base só, o motor usa direto. O nome na ficha leva a base ("Armadura, +1 (Armadura de Couro Batido)"). **Companheiro do catálogo:** o nome é do jogador (vem com o do bloco e dá para renomear); o nome do bloco fica embaixo, com o link para a descrição.

**Créditos** (`/creditos`, `features/creditos/CreditosPage.tsx`, pública): o texto exato da seção 11 da especificação. O rodapé do site e o do modal levam para ela.

**Contas provisórias** (`calculos.ts`, ficha sem `ref` ou com o catálogo carregando): atributo = base + aumentos daquele atributo (teto 30); modificador = ⌊(valor − 10) / 2⌋; nível total = soma dos níveis das classes; proficiência = 2 + ⌊(nível total − 1) / 4⌋; salvaguarda e perícia usam a proficiência e a especialização de `extraProficiencies`; PV máximo = Σ `hpByLevel` + mod. de CON × nível total; CA = 10 + mod. de DES; iniciativa = mod. de DES; deslocamento, tamanho, sentidos, defesas, atributo de conjuração e espaços máximos vêm de `manual`; dados de vida por dado = níveis das classes com aquele dado; passivas = 10 + perícia; carga = Σ qty × weight; CD de magia = 8 + prof + mod. do atributo de conjuração; ataque de magia = prof + mod. Os ajustes somam por último no alvo (ajuste com `key` só vale para aquela perícia ou atributo). Acerto e dano dos ataques customizados continuam digitados.

**Nos cards:** o número do atributo edita a `base` (com aumentos ou ajustes, o total aparece embaixo); o losango de salvaguardas e perícias grava e tira as entradas de `extraProficiencies`; CA, iniciativa e PV máximo são só leitura; o "Editar personagem" e o "Nova ficha" mexem em `speciesText`, `backgroundText` e na `classes[0]` (nome, nível, dado de vida); com a `ref` da classe, o nível só aparece como texto (muda pelo "Subir de nível"), e o "Editar personagem" tem o campo de XP. Mudar o nível faz `hpByLevel` crescer com o valor fixo (1º nível = máximo do dado; depois d12 → 7, d10 → 6, d8 → 5, d6 → 4) ou encolher cortando do fim; trocar o dado refaz os PV com o fixo do novo dado. Na ficha nova, o PV atual acompanha o máximo.

## Agenda

`/agenda` (`src/features/agenda/`), igual ao protótipo no PC e no celular (abaixo de 1024 px, o layout do celular). A rota é carregada sob demanda (`AgendaSobDemanda`): o FullCalendar (`@fullcalendar/react`, `core`, `daygrid` e `interaction`, versão 6, só a visão mensal, locale `pt-br`) fica fora do pacote principal.

- **Dados** (`src/lib/api/sessoes.ts`, tudo debaixo de `['agenda']`): o mês em `['agenda', 'mes', from, to]` (`GET /api/sessions?from=&to=`, com o mês anterior na tela enquanto o novo chega) e o detalhe em `['agenda', 'sessao', id]` (`GET /api/sessions/{id}`). Os dois buscam de novo quando a janela volta a ter foco. O intervalo é a grade visível do mês (`gradeDoMes` em `regras.ts`): semanas de domingo a sábado, no máximo 42 dias (a API aceita 62), no fuso do navegador.
- **Topo:** título, o texto do protótipo e MARCAR SESSÃO, que só aparece para quem é mestre de alguma campanha.
- **PC:** à esquerda, o mês pequeno com a navegação e a legenda; à direita, HOJE, as setas, o nome do mês e o calendário (`CalendarioDoMes`). Cada sessão mostra o ícone da resposta, o conflito (espadas), a hora ("20h") e o título, na cor da mesa: cheia para mestre e Vou, clara para Talvez, contornada para Sem resposta e riscada para Não vou. Mais de 3 sessões no dia viram "+N", que abre a lista do dia. Sessão que atravessa a meia-noite aparece só no dia em que começa.
- **Celular** (`CalendarioMovel`): o mês com um ponto por sessão (até 3), a lista do dia escolhido abaixo ("Nenhuma sessão neste dia.") e a legenda em "Legenda", que abre e fecha. Trocar de mês escolhe o dia de hoje (se for o mês de hoje) ou o dia 1.
- **Cores das mesas** (`PALETA_DAS_MESAS` em `regras.ts`): paleta fixa, na ordem da grade de campanhas (`GET /api/campaigns`): 1ª campanha, 1ª cor; acabou a paleta, recomeça.
- **Legenda:** "Minhas mesas" (as cores) e "Sua resposta" (Mestre, Vou, Talvez, Sem resposta, Não vou e Conflito, com os textos do protótipo).
- **Painel da sessão** (`PainelDaSessao`; no celular, sobe de baixo): campanha, título, quando (`dataDaSessao`, com a duração), mestre, recado do mestre, "Conflito de horário com ..." (`conflictsWith`), convidados com status e motivo e "Abrir a campanha →". Sessão passada: "Esta sessão já aconteceu e está no histórico.", sem responder. Cancelada: o selo "Cancelada", sem ações.
  - **Convidado** (`canRespond`): Vou / Talvez / Não vou, motivo opcional (até 200) e SALVAR RESPOSTA (`PATCH /api/sessions/{id}/invite`). O 409 busca tudo de novo e mostra o texto da API no painel.
  - **Mestre:** EDITAR SESSÃO abre o `ModalSessao` na edição e CANCELAR SESSÃO, o `ModalCancelarSessao`; o painel dá lugar ao modal e volta quando ele fecha (menos depois de cancelar).
- **Deep link:** `/agenda?sessao={id}` (link dos e-mails e dos avisos do sininho) busca o detalhe, vai para o mês (e o dia) da sessão e abre o painel. Clicar numa sessão também põe o `?sessao=` na URL (sem nova entrada no histórico); fechar o painel tira. 404: aviso "Sessão não encontrada.".
- **Marcar sessão:** MARCAR SESSÃO abre o `ModalSessao` com o seletor de campanha (só as do mestre); trocar a campanha troca os jogadores para convidar. No PC, clicar num dia vazio de hoje em diante (sendo mestre) abre o mesmo modal com a data preenchida. Se a sessão marcada ou editada cair em outro mês, a Agenda vai para ele.
- **Depois de criar, editar, cancelar ou responder:** invalida a agenda e a campanha da sessão (`invalidarSessoes`).
- **Tempo real:** sem entrar nos grupos das campanhas. O `NotificationCreated` do sininho com um aviso de sessão (`session_invite`, `session_updated`, `session_canceled`, `session_uninvited`, `session_response` e `session_conflict`, os nº 19 a 23 e 26) busca o mês e o painel aberto de novo; voltar o foco da janela também.

## Tours

Tours guiados (driver.js) em `src/features/tours/`. A API só guarda **qual versão de cada tour a pessoa já viu** (`GET /api/me/tours`, `PUT /api/me/tours/{tour}`, em `src/lib/api/tours.ts`); o conteúdo fica aqui. O driver.js e o CSS do balão (`src/styles/tour.css`) só são baixados quando um tour abre (`executar.ts` entra por `import()`).

| Tour (`id` da API) | Tela                    | Definição                 | Passos |
| ------------------ | ----------------------- | ------------------------- | ------ |
| `character`        | Ficha (também a de NPC) | `definicoes/character.ts` | 8      |
| `campaign_gm`      | Campanha do mestre      | `definicoes/campanha.ts`  | 7      |
| `campaign_player`  | Campanha do jogador     | `definicoes/campanha.ts`  | 7      |
| `schedule`         | Agenda                  | `definicoes/agenda.ts`    | 4      |

- **Quando abre:** sozinho na primeira visita à tela, se o tour não está na lista de vistos ou se a versão vista é menor que a do código. Só depois da tela carregar (`pronto`), nunca por cima de um modal nem com a bandeja da mesa aberta (espera fechar) e nunca na visita que chegou por deep link com modal (`bloqueado`; hoje, `/agenda?sessao=`: abre na próxima). O botão fixo "Tour" (canto inferior esquerdo) abre mesmo já visto. Ao concluir ou pular, grava a versão do código (`PUT`) e atualiza o cache (`['me', 'tours']`, buscado uma vez por sessão). Sair da tela com o tour aberto fecha, sem marcar como visto.
- **Passo pulado:** elemento que não existe ou não está visível (depois do `preparar()`), como o menu lateral no celular, o lápis da ficha só leitura ou MARCAR SESSÃO para quem não é mestre. O contador ("2 de 5") só conta os passos que vão aparecer.
- **Teclado e movimento:** ← → navegam, Esc sai e o Tab fica preso no balão; com `prefers-reduced-motion`, sem animação e sem rolagem suave. Abaixo de 1024 px o balão fica na base da tela, na largura toda.

**Criar um tour**

1. Marque os elementos com `data-tour="nome"` (o tour nunca usa classe CSS para achar o elemento).
2. Ponha o nome do tour na lista fixa da API (`Tour` em `RPGuild.Domain.Tours`) e em `NomeDoTour` (`lib/api/tours.ts`).
3. Escreva a definição em `features/tours/definicoes/`:

```ts
export const tourDaTela: Tour = {
  id: 'schedule', // o nome da API
  version: 1,
  steps: [
    { alvo: 'agenda-mes', titulo: 'Calendário do mês', texto: 'Cada sessão aparece no dia...' },
    {
      alvo: 'agenda-mesas',
      titulo: 'Suas mesas',
      texto: 'Cada campanha tem uma cor...',
      alto: true, // o elemento é mais alto que a tela: rola até o topo dele, não ao meio
      preparar: async () => {
        // deixa o elemento na tela (trocar de aba, abrir uma seção); roda ao chegar no passo
      },
    },
  ],
}
```

4. Na tela, ponha `<TourDaTela tour={tourDaTela} pronto={dadosCarregados} />` (e `bloqueado` se ela abre um modal por link). Ele cuida de abrir sozinho e do botão "Tour".

**Subir a versão:** mude `version` na definição quando o conteúdo mudar a ponto de valer rever (passo novo, texto que muda o sentido). Quem viu uma versão menor ganha o tour de novo na próxima visita; quem já viu a atual, não. Correção pequena de texto não precisa subir.

**Versão 2 (passos de rolagem e bandeja):** os tours de ficha, campanha do mestre e campanha do jogador estão na `version: 2` (a agenda segue na 1). Quem viu a v1 vê o tour inteiro de novo na próxima visita. Os alvos são: `ficha-rolar` (bloco de atributos, só para quem pode rolar), `ficha-dadinho` (o dadinho do acerto e do dano dos ataques e das magias; no celular o `preparar()` troca para a aba Ações ou Magias), `ficha-rolagens` (painel ROLAGENS no PC e botão "Rolagens" no celular) e `bandeja` (o botão flutuante "Bandeja", em ficha e campanha). Nenhum passo abre a bandeja: com ela aberta, o botão some e o passo é pulado, e o tour não abre sozinho até ela fechar (o botão "Tour" abre mesmo assim). Ficha: rolar, dadinho (extra), histórico e vantagem/desvantagem, PV, editar, organizar, dica, bandeja. Campanha do jogador tem ainda o passo extra "Pedido do mestre" logo depois da bandeja.

## Design system

Paleta papiro do `docs/estado-atual.md` ("Identidade visual"): fundo em gradiente entre `#e7dcd0` e `#c8b89b`, complementares `#315b85`, `#1c3a69`, `#7a1212` e `#b04a2d`, tinta `#121212`. Os tokens ficam em `src/styles/index.css` (cores como `bg-papiro`, `text-vinho`; fontes `font-display`, `font-cinzel`, `font-serif`; raios e sombras) e nas variáveis do shadcn. O `docs/design-system/tokens.css` (tema escuro) não vale.

Fontes servidas pelo próprio site (`@fontsource`): Cinzel Decorative 700 nos títulos, EB Garamond 400 a 700 no texto e Cinzel nos subtítulos das seções.

## Mídias

- Hero: `public/video/hero.webm` e `hero.mp4`, convertidos do GIF original (que fica fora do Git, em `web/_originais/`).
- Música: `public/audio/musica.ogg` (Opus) com `musica.mp3` de reserva; 10 minutos da trilha original, com fade no fim para o loop. Vem ligada: tenta tocar ao abrir e, se o navegador bloquear o autoplay, começa no primeiro clique, toque ou tecla na página. Se a pessoa desligar no botão de som, a escolha fica no `localStorage` (`rpguild-musica`) e a música não volta sozinha.
- Dados 3D: `src/components/comum/Dados3D.tsx` usa a `@3d-dice/dice-box-threejs` (three.js + cannon-es) e rola com o resultado já definido (`rolar('2d20@14,7')`). Com `segurar('2d20')` os dados ficam girando no centro até o `rolar`, que os lança de onde estão (com `{ forca, escala }` opcionais: a `escala` troca o tamanho dos dados naquela rolagem, geometria e corpo físico juntos). A cor segue a escolha da pessoa (`useCorDosDados`) e muda sem recriar a caixa. A biblioteca só é baixada quando os dados aparecem na tela (na ficha, só na primeira rolagem: `DadosNaTela`). Os sons dela ficam em `public/dados/` (só os do tema da RPGuild: feltro, plástico e moeda); para outro tema, copie os arquivos de `node_modules/@3d-dice/dice-box-threejs/public/`.
- Papel que amassa: `PaperCrumple` do React Bits (com three.js, carregado sob demanda) sobre a imagem `public/img/inicio/diario-de-rowan.webp`.
