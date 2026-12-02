# web

Front-end do RPGuild: React + Vite + TypeScript, Tailwind v4 + shadcn/ui, React Bits, React Router, TanStack Query, Zustand, React Hook Form + Zod e Lucide.

## Como rodar

Precisa do Node 22 ou mais novo.

```bash
cd web
cp .env.example .env   # ajuste VITE_API_URL se a API rodar em outra porta
npm i
npm run dev            # http://localhost:5173
```

A API (`/api`) precisa estar rodando para a sessão funcionar (veja `api/README.md`). Sem ela, o site abre normalmente, como deslogado.

| Variável | Para quê | Padrão |
| --- | --- | --- |
| `VITE_API_URL` | Endereço da API, sem `/api` no fim | `http://localhost:5180` (perfil `http` do `launchSettings.json`) |

O `Cors:Origins` da API em desenvolvimento já aceita `http://localhost:5173`.

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Confere os tipos (`tsc -b`) e gera o `dist/` |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier (com a ordenação das classes do Tailwind) |
| `npm run preview` | Serve o `dist/` |

## Estrutura

```
src/
  app/                 rotas (React Router) e providers (TanStack Query, restauração da sessão)
  components/
    ui/                componentes do shadcn (o Button é o "specular" da Início)
    reactbits/         componentes do React Bits, como vieram do registro (SideRays, FadeContent, AnimatedContent)
    layout/            menu (PC e celular), rodapé, botão de som e música de fundo
    comum/             peças reaproveitadas entre telas (título com fade, empty state, página, avatar, botão de segurar)
  features/<modulo>/   telas de cada módulo (inicio, contas, taberna, notificacoes, acesso, em-construcao...)
  lib/api/             cliente HTTP, ProblemDetails, sessão, usuário logado, contas, Taberna, notificações e erros nos formulários
  lib/tempo-real/      conexão com o NotificationHub (SignalR) e o hook para ouvir os eventos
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

| Rota | Tela |
| --- | --- |
| `/login` | e-mail e senha; 401 "E-mail ou senha incorretos.", 423 conta bloqueada por 15 minutos |
| `/cadastro` | nome, nick (consulta ao vivo), e-mail, senha e confirmar, com a lista da regra da senha (8+ caracteres, uma letra, um número) |
| `/esqueci-senha` | sempre a mesma mensagem ("Se existir uma conta com esse e-mail...") |
| `/redefinir-senha?token=` | nova senha e confirmar; token inválido mostra "Este link expirou ou já foi usado" |
| `/confirmar-email?token=` | confirma sozinha ao abrir (com Bearer, se houver sessão): sucesso, link inválido (400) ou e-mail tomado (409) |
| `/perfil` | perfil público (nome, nick, foto), e-mail, senha e Zona de perigo; deslogado, o empty state |

- **Nick ao vivo** (`useNickDisponivel`): `GET /api/auth/nick-available` 400 ms depois de parar de digitar, só com o nick dentro da regra. No Perfil, o nick atual mostra "Este é o seu nick atual." e trocar só a caixa dele vale. O 409 no envio continua tratado.
- **Foto do perfil:** recortada no centro em quadrado (até 512×512, WebP ou JPEG) no navegador (`recortarFoto.ts`), enviada pela URL assinada de `POST /api/uploads/sign` e gravada com `PUT /api/me`.
- **Excluir conta:** senha atual e o botão de segurar (2 s). O 409 lista as campanhas em que a pessoa é mestre, com link para cada uma.
- **Aviso flutuante:** `avisar(texto)` (`src/lib/avisos.ts`) mostra o aviso do canto da tela por 3,2 s; `avisar(texto, 'erro')` mostra em vinho, com o ícone de alerta.
- **Botão de segurar:** `BotaoDeSegurar` (`src/components/comum/`), usado no Perfil e na Taberna.

## Tempo real

Uma conexão só com o `NotificationHub` (`{VITE_API_URL}/hubs/notifications`, `@microsoft/signalr`) para o site inteiro, em `src/lib/tempo-real/sininho.ts`.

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

## Design system

Paleta papiro do `docs/estado-atual.md` ("Identidade visual"): fundo em gradiente entre `#e7dcd0` e `#c8b89b`, complementares `#315b85`, `#1c3a69`, `#7a1212` e `#b04a2d`, tinta `#121212`. Os tokens ficam em `src/styles/index.css` (cores como `bg-papiro`, `text-vinho`; fontes `font-display`, `font-cinzel`, `font-serif`; raios e sombras) e nas variáveis do shadcn. O `docs/design-system/tokens.css` (tema escuro) não vale.

Fontes servidas pelo próprio site (`@fontsource`): Cinzel Decorative 700 nos títulos, EB Garamond 400 a 700 no texto e Cinzel nos subtítulos das seções.

## Mídias

- Hero: `public/video/hero.webm` e `hero.mp4`, convertidos do GIF original (que fica fora do Git, em `web/_originais/`).
- Música: `public/audio/musica.ogg` (Opus) com `musica.mp3` de reserva; 10 minutos da trilha original, com fade no fim para o loop. Vem ligada: tenta tocar ao abrir e, se o navegador bloquear o autoplay, começa no primeiro clique, toque ou tecla na página. Se a pessoa desligar no botão de som, a escolha fica no `localStorage` (`rpguild-musica`) e a música não volta sozinha.
- Dados 3D: `src/components/comum/Dados3D.tsx` usa a `@3d-dice/dice-box-threejs` (three.js + cannon-es) e rola com o resultado já definido (`rolar('2d20@14,7')`). Com `segurar('2d20')` os dados ficam girando no centro até o `rolar`, que os lança de onde estão (com `{ forca }` opcional). A biblioteca só é baixada quando os dados aparecem na tela. Os sons dela ficam em `public/dados/` (só os do tema da RPGuild: feltro, plástico e moeda); para outro tema, copie os arquivos de `node_modules/@3d-dice/dice-box-threejs/public/`.
- Papel que amassa: `PaperCrumple` do React Bits (com three.js, carregado sob demanda) sobre a imagem `public/img/inicio/diario-de-rowan.webp`.
