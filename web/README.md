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
    comum/             peças reaproveitadas entre telas (título com fade, empty state, página)
  features/<modulo>/   telas de cada módulo (inicio, contas, acesso, em-construcao...)
  lib/api/             cliente HTTP, ProblemDetails, sessão, usuário logado, contas e erros nos formulários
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
- **Aviso flutuante:** `avisar(texto)` (`src/lib/avisos.ts`) mostra o aviso do canto da tela por 3,2 s.

## Design system

Paleta papiro do `docs/estado-atual.md` ("Identidade visual"): fundo em gradiente entre `#e7dcd0` e `#c8b89b`, complementares `#315b85`, `#1c3a69`, `#7a1212` e `#b04a2d`, tinta `#121212`. Os tokens ficam em `src/styles/index.css` (cores como `bg-papiro`, `text-vinho`; fontes `font-display`, `font-cinzel`, `font-serif`; raios e sombras) e nas variáveis do shadcn. O `docs/design-system/tokens.css` (tema escuro) não vale.

Fontes servidas pelo próprio site (`@fontsource`): Cinzel Decorative 700 nos títulos, EB Garamond 400 a 700 no texto e Cinzel nos subtítulos das seções.

## Mídias

- Hero: `public/video/hero.webm` e `hero.mp4`, convertidos do GIF original (que fica fora do Git, em `web/_originais/`).
- Música: `public/audio/musica.ogg` (Opus) com `musica.mp3` de reserva; 10 minutos da trilha original, com fade no fim para o loop. Vem ligada: tenta tocar ao abrir e, se o navegador bloquear o autoplay, começa no primeiro clique, toque ou tecla na página. Se a pessoa desligar no botão de som, a escolha fica no `localStorage` (`rpguild-musica`) e a música não volta sozinha.
- Dados 3D: `src/components/comum/Dados3D.tsx` usa a `@3d-dice/dice-box-threejs` (three.js + cannon-es) e rola com o resultado já definido (`rolar('2d20@14,7')`). Com `segurar('2d20')` os dados ficam girando no centro até o `rolar`, que os lança de onde estão (com `{ forca }` opcional). A biblioteca só é baixada quando os dados aparecem na tela. Os sons dela ficam em `public/dados/` (só os do tema da RPGuild: feltro, plástico e moeda); para outro tema, copie os arquivos de `node_modules/@3d-dice/dice-box-threejs/public/`.
- Papel que amassa: `PaperCrumple` do React Bits (com three.js, carregado sob demanda) sobre a imagem `public/img/inicio/diario-de-rowan.webp`.
