# Passo 6: Entre sessões, regras da mesa e NPCs/criaturas

> **Como usar este documento:** abra uma conversa nova no projeto RPGuild e escreva
> "Faça o passo 6 do Call of Cthulhu seguindo `docs/call-of-cthulhu/passos/passo-6.md`".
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

Três coisas que fecham o sistema para a campanha: a **fase de desenvolvimento** entre sessões (melhorar perícias
marcadas, recuperar Sorte e Sanidade), as **Regras da mesa do CoC** (regras opcionais ligadas ou desligadas pelo
mestre) e a **ficha simplificada de NPC e criatura** para o mestre.

## Onde está no livro

- Cap. 5, Fase de Desenvolvimento dos Investigadores, p. 94–96; Recuperando pontos de Sorte, p. 99.
- Cap. 8, Tratamento e Recuperação da Sanidade, p. 164–168.
- Cap. 10, Personagens Não-Jogadores, p. 189–193.
- Cap. 14, Monstros, Feras e Deuses Alienígenas, p. 276–343 (bloco de estatísticas, perda de Sanidade ao ver).
- Regras opcionais: "Gastando Sorte" (p. 99) e as demais marcadas como "Regra Opcional" nos caps. 3, 5, 6 e 10
  e no Resumo das Regras (p. 407 em diante).

## Resumo das regras (orientação; em dúvida, vale o livro)

- **Melhoria de perícia:** para cada perícia marcada, rola d100; se passar do valor atual (ou der mais que 95),
  a perícia sobe 1d10. A marca é apagada. Perícia que chega a 90 ou mais dá 2d6 de Sanidade.
- **Sorte:** depois de cada sessão, um teste de melhoria parecido para a Sorte (regra opcional, p. 99).
- **Sanidade:** recuperação por terapia e por cuidar da vida pessoal entre aventuras (p. 164–168), além do
  ganho de 2d6 acima.
- **NPC e criatura:** características, PV, Movimento, Dano Extra, Corpo, armadura, ataques (com o número de
  ataques por rodada), perícias principais, magias e a perda de Sanidade por ver a criatura.

## O que já existe no código

- Regras da mesa: `web/src/features/campanhas/pagina/RegrasDaMesa.tsx` e `ConteudoDasConfiguracoes.tsx`; na API,
  `rule_options` (JSONB) da campanha em `api/src/RPGuild.Domain/Campanhas/Campanha.cs`,
  `api/src/RPGuild.Application/Campanhas/Requests.cs` e `CampanhaService.cs`; `PUT .../rule-options`.
  A **época** já está lá (`era`), e o 4d6 e o PV rolado aparecem só no D&D: siga o mesmo padrão.
- Marca de melhoria das perícias (passo 1) e marcação automática no sucesso (passo 2).
- Rolagens no servidor (passo 2); perda e ganho de Sanidade (passo 4); armas e feitiços (passo 5).
- NPC: ficha cujo dono é o mestre (`isNpc`; selo e faixa em `web/src/features/fichas/FichaAbertaNaTela.tsx`);
  o assistente do D&D tem o modo `mestre` (`PropsDoAssistente`).

## O que entregar

1. **Fase de desenvolvimento** na ficha: botão "Fase de desenvolvimento" que rola (no servidor) todas as perícias
   marcadas, mostra o que subiu, aplica, limpa as marcas e dá os 2d6 de Sanidade quando alguma perícia chega a
   90; recuperação de Sorte se a regra estiver ligada; registro do que mudou. O mestre pode abrir a fase para a
   mesa toda (pergunta 1).
2. **Recuperar Sanidade** entre sessões (campo e rolagem conforme o livro), dentro do limite da SAN máxima.
3. **Regras da mesa do CoC:** interruptores para as regras opcionais (no mínimo: gastar Sorte, recuperar Sorte
   entre sessões e a forma de gerar características do passo 3), no mesmo JSONB `rule_options`, sem migration se
   der; a ficha e as rolagens obedecem (ex.: sem "Gastar Sorte" quando desligado).
4. **Ficha simplificada de NPC e criatura:** um formato próprio no CoC para o mestre (pergunta 2), com os campos
   do resumo acima, ataques roláveis (usando os passos 2 e 5) e a perda de Sanidade pronta para pedir o teste.
5. **Catálogo de criaturas:** só se o Matheus escolher (pergunta 3).

## Perguntas para fazer ao Matheus (recomendação primeiro)

1. **Quem dispara a fase de desenvolvimento:** (a) cada jogador na própria ficha, quando quiser; (b) o mestre
   libera para todos ao fim da sessão, e cada um rola a sua.
2. **NPC e criatura:** (a) um "tipo" dentro da ficha do CoC (investigador completo ou ficha simplificada),
   escolhido ao criar a ficha de NPC; (b) usar a ficha completa também para NPCs.
3. **Catálogo de criaturas do cap. 14:** (a) fora: o mestre preenche a ficha simplificada (criatura é quase só
   descrição); (b) lista pronta só com números (características, PV, ataques, armadura, perda de SAN), sem
   descrição.
4. **Quais regras opcionais entram nas Regras da mesa** além das três acima: mostrar a lista encontrada no livro
   e perguntar.

## Fora do escopo

Tour, celular e `/creditos` (passo 7); perseguições (fora do projeto).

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
