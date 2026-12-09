# Passo 4: Sanidade e saúde

> **Como usar este documento:** abra uma conversa nova no projeto RPGuild e escreva
> "Faça o passo 4 do Call of Cthulhu seguindo `docs/call-of-cthulhu/passos/passo-4.md`".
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

Dar à ficha do Call of Cthulhu o ciclo de horror e de ferimentos do livro: perder Sanidade com o teste "1/1d6",
entrar em insanidade temporária ou indefinida, ver a Sanidade máxima cair com Mitos de Cthulhu, tomar dano,
sofrer lesão grave, ficar morrendo, ser socorrido e se recuperar.

## Onde está no livro

- Cap. 8, Sanidade, p. 152–169: pontos e testes de SAN (p. 154), insanidade temporária, indefinida e
  permanente (p. 155–156), surto de loucura e delírios (p. 157–163), exemplos de fobias e manias (p. 160–161,
  **não copiar as tabelas**), tratamento e recuperação (p. 164–168), acostumando-se com o horrível (p. 169).
- Cap. 6, Ferimentos e Cura, p. 119–125: lesão grave, morrendo, primeiros socorros, Medicina, recuperação.
  Venenos: p. 124 (só como referência; ver perguntas).
- Resumo das Regras, p. 407 em diante.

## Resumo das regras (orientação; em dúvida, vale o livro)

- **Teste de Sanidade:** d100 contra a SAN atual. A perda vem escrita como "sucesso/fracasso", ex.: "1/1d6"
  (perde 1 se passar, 1d6 se falhar). Desastre perde o máximo do fracasso. SAN máxima = 99 − Mitos de Cthulhu.
- **Insanidade temporária:** perder 5 ou mais de uma vez pede um teste de INT; **passar** nele (entender o que
  viu) causa a insanidade temporária.
- **Insanidade indefinida:** perder, ao longo de um dia de jogo, um quinto ou mais da SAN do início do dia.
- **Insanidade permanente:** SAN chega a 0.
- **Surto de loucura, fobias e manias:** o livro tem tabelas; aqui entram como **campos de texto livre**
  na ficha (episódios, fobias, manias), sem as tabelas.
- **Lesão grave:** dano igual ou maior que metade dos PV máximos de uma vez. Pede teste de CON para não cair
  inconsciente. Com lesão grave e PV 0, o investigador está **morrendo** (teste de CON a cada rodada até ser
  estabilizado). Dano maior que os PV máximos de uma vez mata.
- **Primeiros Socorros** e **Medicina:** recuperam PV e estabilizam (valores e limites na p. 120–122).
- **Recuperação natural:** sem lesão grave, por dia; com lesão grave, teste de CON semanal (p. 121–122).

## O que já existe no código

- Ficha e motor do CoC (passo 1): `web/src/features/fichas/sistemas/coc/`. O `data` já tem `status`
  (`majorWound`, `unconscious`, `dying`, `temporaryInsanity`, `indefiniteInsanity`, `permanentInsanity`),
  `sanity.current`/`starting` e `hp.current`; o motor (`regras.ts`) já marca ferimento grave com dano ≥ metade
  do PV máximo e morrendo ou inconsciente com PV 0; a barra da Sanidade já racha. Cards em `cards/Basicos.tsx`.
- Rolagens d100, níveis de sucesso e pedido de teste com teste de Sanidade (passo 2):
  `web/src/features/rolagens/`, `web/src/features/fichas/rolagens/` e `api/src/RPGuild.Application/Rolagens/`.
- No D&D, PV, dano, cura e condições ficam em `web/src/features/fichas/sistemas/dnd2024/cards/PontosDeVida.tsx`,
  `CondicoesEDefesas.tsx` e `uso/` (descansos, ajustes): use como modelo de interação, não de regra.
- Fórmula de dados no front: `web/src/features/rolagens/formula.ts` (`formulaValida`).

## O que entregar

1. **Teste de Sanidade com perda:** um campo "perda" no formato do livro ("1/1d6", "0/1d3", "1d4/1d10") que,
   depois do teste, rola a perda no servidor e desconta da SAN. Funciona pela ficha, pela bandeja e como resposta
   ao pedido do mestre (que já pode pedir teste de Sanidade desde o passo 2; agora ele informa também a perda).
2. **Avisos de insanidade:** teste de INT automático (ou sugerido) quando perde 5 ou mais; aviso de insanidade
   temporária; controle da perda do dia para a insanidade indefinida (com "começar novo dia"); aviso de SAN 0.
   Estado de insanidade visível na ficha (e no resumo do mestre na campanha, se fizer sentido).
3. **Mitos de Cthulhu** baixando a SAN máxima na hora em que muda.
4. **Dano e cura** no card de PV: tomar dano (valor ou fórmula), lesão grave automática pelo limite, teste de
   CON para não desmaiar, estado morrendo com o teste por rodada, morte por dano acima do máximo, Primeiros
   Socorros e Medicina, recuperação natural (diária e semanal com teste de CON).
5. **Visual:** avisos de insanidade e de morrendo com as cores e componentes padrão do site (os mesmos
   avisos da ficha do D&D), respeitando o movimento reduzido.
6. **Tirar o tema do CoC (correção do que já foi feito nos passos 0 a 3).** Faça isto primeiro, num commit
   próprio (`refactor(coc): ...`), antes das regras novas. O que existe hoje:
   - `web/src/lib/temaDoSistema.ts` (lista de sistemas com tema e `useTemaDoSistemaNaTela`, chamado no
     `SiteLayout`, que põe `data-tema-sistema` no `<html>`), `web/src/styles/temas/coc.css` e o import dele em
     `web/src/styles/index.css`;
   - o card APARÊNCIA com o interruptor "Usar o visual de Call of Cthulhu"
     (`features/campanhas/pagina/TemaDoSistema.tsx`, usado em `ConteudoDasConfiguracoes.tsx`,
     `ModaisDoBanner.tsx` e `CampanhaPage.tsx`; a engrenagem do jogador virou "Configurações" por causa dele:
     volte ao que era antes do passo 0, conferindo no `git log` da branch);
   - as cores do dado em osso e a bandeja verde quando o tema está ligado (`features/rolagens/DadosNaTela.tsx`
     e `PoteDaBandeja.tsx`), e o que mais citar o tema em `features/campanhas/pagina/resumoDaFicha.ts`;
   - os detalhes de dossiê na ficha e no assistente (carimbo "CONFIDENCIAL", fita, letra Special Elite,
     vermelho só em SAN e PV) em `web/src/styles/ficha-coc.css` e `criacao.css`: a ficha do CoC fica com a
     moldura e o visual dos cards do D&D; o que for só layout dos cards do CoC continua;
   - na API, a preferência por pessoa e por campanha: `GET`/`PUT /api/campaigns/{id}/my-preferences`
     (`CampaignsController`), `PreferenciasNaCampanha` (domínio, serviço, repositório, configuração) e a tabela
     `campaign_preferences` da migration `CallOfCthulhuETemaDoSistema` (pergunta 5).
     Depois, tire o tema da especificação (decisões e a seção **Tema do sistema**), do `web/README.md`, do
     `api/README.md`, do `docs/glossario-api.md` e de `/mnt/project-files/call-of-cthulhu/plano-e-decisoes.md`.
     Conferir na tela, com prints, a campanha, a ficha e o assistente do CoC no claro e no escuro, iguais aos
     do D&D.
7. **Conferência atrasada dos passos 1 e 2** (ainda não feita): na mesma rodada local de prints, editar a
   ficha (características, perícias, especializações, finanças), rolar d100 pela ficha com +1 e −1, ver o nível
   de sucesso, forçar, gastar Sorte e fazer um pedido de teste do mestre com dificuldade. Rodar também os
   testes da API, unitários e de integração (o Docker funciona no ambiente do Claude), e citar o resultado no
   relatório.

## Perguntas para fazer ao Matheus (recomendação primeiro)

1. **Teste de INT depois de perder 5+:** (a) a ficha rola na hora, sozinha, e mostra o resultado; (b) só avisa
   e o jogador clica para rolar.
2. **"Dia de jogo" da insanidade indefinida:** (a) contador "perda de hoje" na ficha, que o jogador ou o mestre
   zera com "novo dia"; (b) ligar ao dia da sessão marcada na Agenda.
3. **Quem pode mexer na SAN e no PV de um jogador:** (a) o dono e o mestre (como hoje, o mestre só lê a ficha
   do jogador; precisaria mudar a API); (b) só o dono, e o mestre pede pelo pedido de teste.
4. **Venenos:** (a) fora, o mestre aplica como dano comum; (b) uma lista pronta só com números.
5. **Preferência de tema na API:** (a) apagar tudo (endpoints, código e a tabela `campaign_preferences`, com
   uma migration nova que a remove); (b) deixar a API como está, sem uso no front, para um tema futuro.

## Fora do escopo

Combate, armas e dano de arma (passo 5); recuperar Sanidade na fase de desenvolvimento, terapia e ganho por
perícia em 90 (passo 6); Sanidade de criaturas e perda por criatura no catálogo (passo 6).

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
