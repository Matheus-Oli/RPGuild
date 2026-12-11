# Passo 3: Criação passo a passo

> **Como usar este documento:** abra uma conversa nova no projeto RPGuild e escreva
> "Faça o passo 3 do Call of Cthulhu seguindo `docs/call-of-cthulhu/passos/passo-3.md`".
> A conversa faz **só este passo**. O documento é autossuficiente: tudo o que ela precisa saber está aqui
> ou nos arquivos que ele manda ler.

## Leia antes de começar

1. `docs/call-of-cthulhu/especificacao.md` (na branch): decisões, formato do `data` da ficha, tema e a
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
- Tema "dossiê anos 1920" em tudo que é da campanha (página, fichas, bandeja, documentos), com modo escuro
  próprio; menu, Início, Taberna e Agenda ficam no tema do site. Cada pessoa pode desligar o seu
  (preferência por pessoa e por campanha, ligada por padrão). Vermelho só em Sanidade e PV.
- Aviso da Política de Material de Fã da Chaosium só na página `/creditos` (passo 7).

## Objetivo

Um assistente de "Nova ficha" do Call of Cthulhu, no mesmo molde do assistente do D&D: o jogador sai dele com
um investigador pronto para jogar, com as contas feitas pelo motor do passo 1. Continua existindo o
"Criar ficha livre" (formulário simples).

## Onde está no livro

- Cap. 3, Criando Investigadores, p. 28–51: as cinco etapas, Referência Rápida (p. 34), o que significam os
  números (p. 37), exemplo completo (p. 38–39), Exemplos de Ocupações (p. 40–48), tabela de metades e quintos
  (p. 49). Idade e seus efeitos: p. 32.
- Cap. 4, Perícias, p. 52–79 (valores base e especializações).
- Apêndices: Equipamento anos 1920 (p. 396–398) e era moderna (p. 399–400); fichas de investigador
  (p. 430–433) como referência de campos.
- Regras opcionais de criação (distribuir pontos em vez de rolar, outras): procurar "Regra Opcional" no
  cap. 3 e no Resumo das Regras.

## Resumo das regras (orientação; em dúvida, vale o livro)

1. **Características:** FOR, CON, DES, APA e POD = 3d6 × 5; TAM, INT e EDU = (2d6 + 6) × 5; Sorte = 3d6 × 5.
   Há uma opção do livro para distribuir uma quantidade fixa de pontos em vez de rolar.
2. **Idade:** muda EDU (testes de melhoria), tira pontos de características físicas e de APA, mexe na Sorte
   (jovens) e no Movimento (40 anos ou mais). Tabela na p. 32.
3. **Derivados:** PV, Sanidade inicial = POD, PM, Movimento, Dano Extra e Corpo (motor do passo 1).
4. **Ocupação:** pontos de perícia pela fórmula da ocupação (ex.: EDU × 4), gastos nas perícias da ocupação
   e no Crédito, dentro da faixa de Crédito dela.
5. **Interesse pessoal:** INT × 2 pontos em qualquer perícia. Mitos de Cthulhu não recebe pontos na criação.
6. **Antecedentes** (descrição, ideologia, pessoas, locais, pertences, traços) e **equipamento e dinheiro**
   pelo Crédito e pela época da campanha.

## O que já existe no código

- Molde: `web/src/features/fichas/sistemas/dnd2024/criacao/` (`Assistente.tsx`, `passos.ts`, `estado.ts`,
  `montar.ts`, `escolhas.ts`, `Resumo.tsx`, um `Passo*.tsx` por etapa) e o contrato `PropsDoAssistente` /
  `AssistenteDeCriacao` em `web/src/features/fichas/sistemas/tipos.ts`.
- O "Nova ficha" (`web/src/features/fichas/ModalNovaFicha.tsx`, `useCriarFicha.ts`), o aviso ao fechar e o
  "Criar ficha livre" já funcionam para qualquer sistema que tenha `AssistenteDeCriacao`.
- No D&D, a rolagem de atributos na criação é sorteada no servidor e só pode ser feita uma vez (4d6); veja
  como foi feito e use o mesmo caminho para 3d6 × 5 e (2d6 + 6) × 5.
- Época da campanha: `ruleOptions.era` (`web/src/lib/api/campanhas.ts`, `RegrasDaMesa.tsx`).
- Ficha e motor do CoC (passo 1): `web/src/features/fichas/sistemas/coc/` (`dados.ts` com o formato do `data`
  v1, `regras.ts` com o motor, `textos.ts`, `testes.ts`, cards em `cards/`). As perícias da ficha padrão, com
  base, estão no front (não há catálogo na API para o CoC). Finanças pela Tabela II já existem.

## O que entregar

1. **Catálogo de ocupações** (nome, perícias da ocupação com as escolhas "uma entre...", faixa de Crédito,
   fórmula de pontos), tiradas da p. 40–48, **sem descrição copiada** (no máximo uma frase própria), no lugar
   que o Matheus escolher (pergunta 3).
2. **Assistente** com as etapas: características (rolar no servidor uma vez, ou distribuir pontos se a regra
   estiver ligada), idade e ajustes, ocupação, pontos de ocupação, interesse pessoal, antecedentes, equipamento
   e dinheiro, nome e retrato, resumo. Mostra as contas do motor ao vivo e não deixa passar com pontos
   sobrando ou estourados.
3. **Montagem do `data`** da ficha a partir das escolhas (como o `montar.ts` do D&D) e criação pela API.
4. Ficha de NPC criada pelo mestre pelo mesmo assistente (como no D&D), sem trava de ocupação, se o Matheus
   quiser (pergunta abaixo).
5. Registrar o `AssistenteDeCriacao` na definição do sistema CoC.

## Perguntas para fazer ao Matheus (recomendação primeiro)

1. **Características:** (a) rolar no servidor, uma vez só, e a regra opcional de distribuir pontos fica
   para o passo 6 (Regras da mesa); (b) já oferecer as duas formas aqui, à escolha do jogador.
2. **Idade:** (a) aplicar os ajustes da tabela com as rolagens de melhoria de EDU feitas no servidor;
   (b) só avisar e deixar o jogador ajustar à mão.
3. **Onde fica o catálogo de ocupações:** (a) arquivo estático no front, ao lado das perícias do passo 1
   (`sistemas/coc/dados.ts` e `textos.ts`); (b) seed na API, como o catálogo do D&D (`api/seed/`, endpoint
   `GET /api/systems/coc/content`).
4. **Equipamento:** (a) só dinheiro e bens pelo Crédito e campo livre de pertences; (b) lista de compras do
   apêndice de equipamento (sem as armas, que são do passo 5).

## Fora do escopo

Rolagens d100 em si (passo 2); Sanidade e saúde (passo 4); lista de armas e magias (passo 5); interruptores
de regras opcionais nas Regras da mesa (passo 6); tour (passo 7).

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
- **Conferência na tela é do Matheus:** o Claude não entra no site com senha. O relatório final traz um
  roteiro curto do que ele deve clicar para conferir.

## Ao terminar o passo

1. Atualize `docs/call-of-cthulhu/especificacao.md`: a seção do passo (o que entrou, formatos, endpoints,
   onde fica cada coisa) e a linha dele na tabela **Passos** para "Feito".
2. Se mudou endpoint ou evento da API, atualize `api/README.md` e `docs/glossario-api.md`; se mudou tela,
   a seção certa do `web/README.md`. (A revisão geral dos READMEs é do passo 7.)
3. Último commit e push na `feature/call-of-cthulhu`.
4. Relatório para o Matheus, curto: o que entrou, como foi verificado, a lista de **decisões tomadas sozinho**
   (para ele poder trocar), o que ficou para depois e o **roteiro de conferência na tela**.
