# Passo 5: Combate e magia

> **Como usar este documento:** abra uma conversa nova no projeto RPGuild e escreva
> "Faça o passo 5 do Call of Cthulhu seguindo `docs/call-of-cthulhu/passos/passo-5.md`".
> A conversa faz **só este passo**. O documento é autossuficiente: tudo o que ela precisa saber está aqui
> ou nos arquivos que ele manda ler.

## Leia antes de começar

1. `docs/call-of-cthulhu/especificacao.md` (na branch): decisões, formato do `data` da ficha e a
   tabela de andamento. É a fonte mais atual; se ela contradisser este documento, vale ela e você avisa.
2. `/mnt/project-files/call-of-cthulhu/plano-e-decisoes.md`: o plano aprovado.
3. `web/README.md`, seções **Como adicionar um sistema**, **Ficha**, **Rolagens pela ficha** e
   **Bandeja da mesa**; `api/README.md`, módulos que o passo toca.
4. O código do sistema em `web/src/features/fichas/sistemas/coc/` (criado no passo 1) e, como modelo,
   o D&D em `web/src/features/fichas/sistemas/dnd2024/`.

**Confira o passo anterior:** a linha dele na tabela da especificação precisa estar "Feito" e os commits
precisam estar na branch remota. Se não estiverem, pare e avise o Matheus antes de fazer qualquer coisa.

## Decisões já tomadas (não reabrir)

- 7ª edição; nome na tela "Call of Cthulhu" (sem "não oficial"); slug `coc`.
- Escopo completo, **fora**: perseguições e Pulp Cthulhu.
- Conteúdo sem copiar texto: perícias (nome e valor base); ocupações (nome, perícias, faixa de Crédito,
  fórmula de pontos); armas (lista pronta com nome e todos os números); magias (nome, custos em PM,
  Sanidade e POD, tempo de conjuração e um resumo curto com palavras próprias). Jogador e mestre podem colar
  o texto que quiserem nas próprias fichas.
- Motor igual ao D&D: as contas ficam no front; o servidor só sorteia os dados.
- Dados: o sorteador da API ganha d100 com dados de bônus e de penalidade (passo 2).
- Época (anos 1920 ou moderna) é da campanha, nas Regras da mesa (`ruleOptions.era`; null = anos 1920).
  A ficha segue a época da campanha.
- **Visual padrão do site** (decisão de 09/12/2026, troca a anterior): o CoC não tem tema próprio. Ficha,
  bandeja, campanha e assistente usam as mesmas cores, letras e componentes do D&D, claro e escuro. O tema
  "dossiê anos 1920", o interruptor de aparência e a preferência por pessoa saem no passo 4.
- Aviso da Política de Material de Fã da Chaosium só na página `/creditos` (passo 7).

## Objetivo

Combate do Call of Cthulhu na ficha e na mesa (ordem por DES, lutar, esquivar, contra-atacar, manobras, armas
de fogo, empalar, munição e defeito, armadura) e magia (catálogo de feitiços e conjurar gastando PM, Sanidade
e POD).

## Onde está no livro

- Cap. 6, Combate, p. 100–129: a rodada de combate e a ordem de ataque (p. 100–103), usando armas numa luta
  (p. 104), manobras de luta (p. 105–107), armadura (p. 108), armas de fogo (p. 112–118: alcance, mira,
  disparos múltiplos, rajada, recarregar, defeito), ferimentos e cura (p. 119–125, já feito no passo 4).
- Apêndice: Tabela de Armas, p. 401–406 (nome, perícia, dano, alcance, usos por rodada, munição, custo,
  defeito, época).
- Cap. 9, Magia, p. 170–181: usando magia (p. 176), aprendendo um feitiço (p. 176), conjurar (p. 177),
  tornando-se convicto (p. 179). Cap. 11, tomos, p. 222–239 (só como referência). Cap. 12, Grimório,
  p. 240–265 (feitiços: nome, custo, tempo de conjuração).

## Resumo das regras (orientação; em dúvida, vale o livro)

- **Ordem:** por DES, do maior para o menor; quem já está com a arma de fogo pronta age antes (p. 102).
- **Corpo a corpo:** o atacante rola Lutar; o alvo escolhe **Esquivar** ou **Contra-atacar**; é um teste oposto
  com desempates próprios do combate.
- **Manobras:** usam Lutar e o **Corpo**: diferença de Corpo traz dados de penalidade; limites na p. 105–107.
  Estar cercado dá dado de bônus para quem ataca.
- **Empalar:** sucesso extremo com arma perfurante causa dano máximo mais uma rolagem extra do dano; arma sem
  empalar causa o dano máximo (com o Dano Extra máximo, onde se aplica).
- **Armas de fogo:** alcance base, longo e extremo mudam a dificuldade; mira e queima-roupa dão bônus;
  disparos múltiplos e rajada trazem penalidade; resultado igual ou acima do número de **defeito** emperra a arma.
  Munição é controlada por arma.
- **Armadura:** reduz o dano por pontos.
- **Magia:** conjurar gasta PM e, quase sempre, Sanidade (às vezes POD). Sem PM, o custo sai dos PV.
  Recuperação de PM na p. 176.

## O que já existe no código

- Molde do D&D: `web/src/features/fichas/sistemas/dnd2024/cards/Ataques.tsx` e `Magias.tsx`,
  `uso/Conjurar.tsx`, `uso/criticos.ts` (crítico no ataque e dano dobrado) e o catálogo (`useCatalogoDaFicha.ts`,
  `motor/catalogo.ts`).
- Catálogo no back: `api/seed/dnd/` com JSON Schemas em `api/seed/dnd/_schemas/`, código em
  `api/src/RPGuild.Application/Conteudo/` (`CargaDoSeed.cs`, `RegistroDoSeed.cs`, `ValidadorDoSeed.cs`) e
  endpoints `GET /api/systems/{systemSlug}/content`, `GET .../content/{type}/{origin}/{slug}`,
  `POST .../content/batch`. As perícias do CoC (passo 1) ficam no front, em `sistemas/coc/`; veja na
  especificação onde o passo 3 pôs as ocupações e siga o mesmo caminho.
- Rolagens d100, níveis, teste oposto e pedido do mestre (passo 2); dano, lesão grave e morrendo (passo 4).
- Ficha de NPC já existe (`isNpc` quando o dono é o mestre; selo em `web/src/features/fichas/FichaAbertaNaTela.tsx`).

## O que entregar

1. **Catálogo de armas** completo da Tabela de Armas (p. 401–406): nome, perícia, dano, alcance, usos por
   rodada, munição, defeito, custo nas duas épocas e em que época é comum. **Só números e nomes**, sem
   descrição.
2. **Card de armas/combate** na ficha: armas do catálogo ou personalizadas; rolar o ataque (perícia da arma,
   com dificuldade pelo alcance e bônus/penalidade), rolar o dano com o Dano Extra quando a arma usa,
   empalar no extremo, munição gasta e recarregar, aviso de defeito. Esquivar e Lutar à mão no mesmo card.
   Armadura com redução de dano, ligada ao "tomar dano" do passo 4.
3. **Combate na mesa:** o que o Matheus escolher na pergunta 1 (ordem por DES e o oposto de ataque e defesa).
4. **Manobras:** atalho para manobra com a penalidade pelo Corpo calculada.
5. **Catálogo de feitiços** do Grimório (p. 240–265): nome, custos (PM, Sanidade, POD), tempo de conjuração e
   um **resumo curto do efeito escrito com palavras próprias** (nunca o texto do livro).
6. **Card de magias:** feitiços conhecidos (do catálogo ou digitados), **conjurar** descontando PM, Sanidade e
   POD (custos com dado rolados no servidor), PM indo para os PV quando acaba, campo livre para o texto que o
   jogador quiser colar.
7. Os testes novos (ataque, dano, conjurar) entram no `testes(data)` do CoC, então aparecem na bandeja.

## Perguntas para fazer ao Matheus (recomendação primeiro)

1. **Combate na mesa:** (a) só pela ficha e pela bandeja, com o mestre conduzindo (cada um rola o seu; o
   alerta lembra a defesa); (b) um "modo combate" na campanha com a ordem por DES e a vez de cada um.
2. **Ataque e defesa:** (a) o defensor responde com Esquivar ou Contra-atacar por um pedido rápido do mestre,
   e o card mostra quem ganhou; (b) cada um rola separado.
3. **Onde ficam armas e feitiços:** (a) no mesmo lugar das perícias e ocupações (seguir a especificação);
   (b) seed na API, se a lista ficar grande demais para o front (o Grimório e a Tabela de Armas têm muitas
   linhas; meça o tamanho no bundle antes de perguntar).
4. **Tomos do Mythos** (cap. 11): (a) fora, o jogador anota nos antecedentes; (b) lista pronta só com números
   (tempo de estudo, ganho de Mitos, perda de SAN).

## Fora do escopo

Perseguições (fora do projeto); NPCs e criaturas com ataques prontos (passo 6); fase de desenvolvimento
(passo 6); tour e celular (passo 7).

## Como verificar (antes de cada push)

- **Front** (`web/`): `npx tsc -b`, `npx eslint .`, `npx prettier --check .` e `npm run build`.
- **API** (`api/`), se o passo mexer no back: `dotnet build` e os testes unitários
  (`dotnet test tests/RPGuild.UnitTests`). A suíte de integração precisa de Docker e roda no PC do Matheus
  no fim; se você mudou algo que ela cobre, avise no relatório.
- Migration nova (se houver): gerada com o `dotnet ef` do manifesto (`dotnet tool restore`), com nome
  descritivo, e citada no relatório.

## Regras de trabalho (valem para todos os passos)

- **Um passo por conversa.** Não comece o passo seguinte, nem adiante partes dele. Se algo do passo seguinte
  parecer necessário, pergunte.
- **Branch:** `feature/call-of-cthulhu` no repositório `Matheus-Oli/RPGuild`. Antes de começar, traga a
  versão mais nova da branch (`git pull`). Nunca use `git checkout -- <arquivo>`, `git restore` ou
  `git reset --hard` com trabalho não commitado.
- **Commits a cada avanço**, em Conventional Commits em PT-BR (ex.: `feat(fichas): ...`), enviados para a
  branch logo depois de verificados. **Sem PR** até o fim do passo 7 (e mesmo então, só com o "pode" do Matheus).
- **Perguntar sempre que houver dúvida ou decisão** (de regra, de tela ou técnica) ao Matheus (francis no
  chat), em múltipla escolha e com uma opção recomendada, antes de decidir. Continue trabalhando no que não
  depende da resposta. Detalhes pequenos que você decidir sozinho entram numa lista no relatório final,
  para ele poder trocar.
- **Livro como fonte:** `/mnt/project-files/chamado-de-cthulhu---livro-basico-7-edicao.pdf` (7ª edição em
  português, 440 páginas). Use-o para regras, números, nomes e custos. A numeração das páginas citadas aqui é
  a do PDF (bate com a do livro impresso, com no máximo uma página de diferença). **Nunca copie texto do
  livro** para o código, o seed ou a tela: descrições são escritas com palavras próprias e curtas.
  O PDF tem uma marca d'água com dados pessoais de quem comprou: nunca copie isso para lugar nenhum.
- **Respostas em português**, diretas. Custo zero: nada pago. Não falar de prazo.
- **Testes:** sem testes novos obrigatórios; os existentes precisam continuar passando antes de cada push.
  Ajustar um teste existente que mudou de sentido é permitido e vai no relatório.
- **Conferência na tela pelo Claude, local:** o site no ar sai da `main` e não tem a branch, então o Claude
  confere na própria máquina, gastando pouco: liga o Docker (`sudo -E dockerd`), sobe o Postgres
  (`docker compose up -d` com o `.env.example`), tira o SDK do .NET da imagem `mcr.microsoft.com/dotnet/sdk:10.0`
  (`docker create` + `docker cp` para `/opt/dotnet`), roda a API em Development com
  `Database__MigrateOnStartup=true` e `Email__*`/`Supabase__*` fictícios, roda o front (`npm run dev`), cria
  contas de teste pela API (mestre e jogador amigos, campanha `coc` com convite aceito) e segue um roteiro
  curto com Playwright pela imagem `mcr.microsoft.com/playwright` (`--network host`; o tour do site precisa
  ser fechado). Só o fluxo principal do passo e poucos prints. O relatório traz o que foi conferido e um
  roteiro curto para o Matheus repetir no site depois do merge.

## Ao terminar o passo

1. Atualize `docs/call-of-cthulhu/especificacao.md`: a seção do passo (o que entrou, formatos, endpoints,
   onde fica cada coisa) e a linha dele na tabela **Passos** para "Feito".
2. Se mudou endpoint ou evento da API, atualize `api/README.md` e `docs/glossario-api.md`; se mudou tela,
   a seção certa do `web/README.md`. (A revisão geral dos READMEs é do passo 7.)
3. Último commit e push na `feature/call-of-cthulhu`.
4. Relatório para o Matheus, curto: o que entrou, como foi verificado, a lista de **decisões tomadas sozinho**
   (para ele poder trocar), o que ficou para depois, o que foi **conferido na tela** (com prints) e o roteiro para o Matheus repetir.
