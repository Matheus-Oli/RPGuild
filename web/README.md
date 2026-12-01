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
  features/<modulo>/   telas de cada módulo (inicio, acesso, em-construcao...)
  lib/api/             cliente HTTP, ProblemDetails, sessão e usuário logado
  styles/              tema do Tailwind (paleta papiro), estilos do layout e da Início
public/                vídeo do hero, música, imagens e sons
```

Componentes novos do shadcn: `npx shadcn@latest add <nome>`. Do React Bits (variante TS + Tailwind): `npx shadcn@latest add @react-bits/<Nome>-TS-TW` e mova o arquivo para `src/components/reactbits/`.

## Sessão

- O access token fica só em memória (Zustand, `src/lib/api/session.ts`). O refresh token vive no cookie HttpOnly da API.
- Ao abrir o site, o front chama `POST /api/auth/refresh` (com `credentials: "include"`) para restaurar a sessão.
- `api()` (`src/lib/api/client.ts`) manda o `Authorization: Bearer` e, em 401, faz **um** refresh por vez e repete a requisição. Se o refresh falhar, sai da sessão. Erros viram `ApiError` com o ProblemDetails.
- `useUsuario()` (`src/lib/api/me.ts`) diz se está logado e quem é (`GET /api/me`); o menu e os empty states usam.
- As telas de login, cadastro e perfil entram no módulo Contas. O login recebe `?redirect=<aba>` e volta para ela.

## Design system

Paleta papiro do `docs/estado-atual.md` ("Identidade visual"): fundo em gradiente entre `#e7dcd0` e `#c8b89b`, complementares `#315b85`, `#1c3a69`, `#7a1212` e `#b04a2d`, tinta `#121212`. Os tokens ficam em `src/styles/index.css` (cores como `bg-papiro`, `text-vinho`; fontes `font-display`, `font-cinzel`, `font-serif`; raios e sombras) e nas variáveis do shadcn. O `docs/design-system/tokens.css` (tema escuro) não vale.

Fontes servidas pelo próprio site (`@fontsource`): Cinzel Decorative 700 nos títulos, EB Garamond 400 a 700 no texto e Cinzel nos subtítulos das seções.

## Mídias

- Hero: `public/video/hero.webm` e `hero.mp4`, convertidos do GIF original (que fica fora do Git, em `web/_originais/`).
- Música: `public/audio/musica.ogg` (Opus) com `musica.mp3` de reserva; 10 minutos da trilha original, com fade no fim para o loop. Vem ligada: tenta tocar ao abrir e, se o navegador bloquear o autoplay, começa no primeiro clique, toque ou tecla na página. Se a pessoa desligar no botão de som, a escolha fica no `localStorage` (`rpguild-musica`) e a música não volta sozinha.
- Dados 3D: `src/components/comum/Dados3D.tsx` usa a `@3d-dice/dice-box-threejs` (three.js + cannon-es) e rola com o resultado já definido (`rolar('2d20@14,7')`). Com `segurar('2d20')` os dados ficam girando no centro até o `rolar`, que os lança de onde estão (com `{ forca }` opcional). A biblioteca só é baixada quando os dados aparecem na tela. Os sons dela ficam em `public/dados/` (só os do tema da RPGuild: feltro, plástico e moeda); para outro tema, copie os arquivos de `node_modules/@3d-dice/dice-box-threejs/public/`.
- Papel que amassa: `PaperCrumple` do React Bits (com three.js, carregado sob demanda) sobre a imagem `public/img/inicio/diario-de-rowan.webp`.
