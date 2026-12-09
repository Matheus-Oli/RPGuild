# Passo 2: Rolagens d100

> **Como usar este documento:** abra uma conversa nova no projeto RPGuild e escreva
> "Faça o passo 2 do Call of Cthulhu seguindo `docs/call-of-cthulhu/passos/passo-2.md`".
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

Fazer a mesa rolar como no Call of Cthulhu: o servidor sorteia o d100 com dados de bônus e de penalidade, e
a ficha, a bandeja e o pedido de teste do mestre passam a falar em **níveis de sucesso** (crítico, extremo,
difícil, normal, fracasso, desastre), com forçar o teste, gastar Sorte, teste oposto e teste combinado.
No fim do passo, um jogador clica numa perícia da ficha de CoC, vê os dados caírem e lê "Sucesso difícil";
o mestre pede "Furtividade, difícil" para dois jogadores e vê quem passou.

## Onde está no livro

- Cap. 5, Sistema de Regras, p. 80–99: testes de perícia e de característica, níveis de sucesso,
  dificuldade, forçar (p. 84), crítico e desastre, dados de bônus e de penalidade (p. 91–93), testes
  combinados (p. 92), testes opostos, Sorte (testes de Sorte e "Gastando Sorte", p. 99, regra opcional).
- Cap. 10, Jogando os Dados, p. 194–203: como o Guardião escolhe a dificuldade, forçar na prática, teste de
  Ideia e de Percepção.
- Resumo das Regras, p. 407 em diante.

## Resumo das regras (orientação; em dúvida, vale o livro)

- **Teste:** rola d100; passa com resultado menor ou igual ao valor. **Difícil:** até a metade; **extremo:**
  até um quinto (arredondados para baixo); **crítico:** 01. **Desastre:** 100 sempre; com valor abaixo de 50,
  de 96 a 100.
- **Dificuldade pedida** (normal, difícil, extremo): o teste só passa se chegar àquele nível.
- **d100 com bônus e penalidade:** um d10 das unidades e um d10 das dezenas; cada dado de bônus rola mais um
  d10 de dezenas e fica a **menor** dezena; cada dado de penalidade, a **maior**. No máximo 2 de cada; um bônus
  anula uma penalidade. "00" com "0" é 100.
- **Forçar:** depois de um fracasso, o jogador justifica e rola de novo, uma vez. Não se força combate,
  Sanidade nem Sorte. Fracassar um teste forçado traz uma consequência séria (decidida pelo mestre).
- **Gastar Sorte** (regra opcional): depois de um teste de perícia ou característica, pontos de Sorte baixam
  o resultado 1 para 1. Não vale em teste de Sorte, dano, Sanidade, perda de Sanidade nem em teste forçado;
  não altera crítico, desastre nem defeito de arma; quem gasta não ganha a marca de melhoria da perícia.
  A escolha é forçar **ou** gastar Sorte. O interruptor da regra (ligada/desligada) é do passo 6; aqui ela
  fica ligada.
- **Oposto:** os dois rolam; ganha o maior nível de sucesso; empate desempata pelo maior valor da perícia
  (no combate o desempate é outro, e fica no passo 5).
- **Combinado:** uma rolagem comparada com duas perícias.
- **Marca de melhoria:** sucesso numa perícia (sem gastar Sorte, fora das exceções do livro) marca a caixinha
  de melhoria, usada na fase de desenvolvimento (passo 6).

## O que já existe no código

- Sorteio e notação: `api/src/RPGuild.Application/Rolagens/FormulaDeDados.cs` (já aceita `d100`; o modo
  `advantage`/`disadvantage` troca um 1d20 por 2d20kh1/kl1). Modos em `RPGuild.Domain/Rolagens/Rolagem.cs`
  (`ModoDaRolagem`) e `RegrasDeRolagem.cs` (texto da API).
- Rolagem: `RolagemService.cs`, `Contratos.cs`, `RespostasDasRolagens.cs`, `EventosDasRolagens.cs`.
  Visibilidades: pública, oculta do mestre, escondida pelo jogador, cega para o mestre (já entrou na `main`).
- Pedido de teste do mestre: `RPGuild.Domain/Rolagens/PedidoDeTeste.cs` (`Teste` em JSON `{type, key, label}`,
  `Cd` de 1 a 99 que só o mestre vê, `Cego`) e `PedidoDeTesteService.cs`.
- Front: `web/src/features/rolagens/` (`RolarNaBandeja.tsx`, `PedirTeste.tsx`, `CardDoPedido.tsx`,
  `AlertaDaRolagem.tsx`, `FeedDaBandeja.tsx`, `formula.ts`, `regras.ts`), `web/src/features/fichas/rolagens/`
  e o contrato `TesteDaFicha` em `web/src/features/fichas/sistemas/tipos.ts` (hoje pensado em d20:
  `usaD20`, vantagens, desvantagens; categorias `skill`, `ability`, `saving_throw`, `initiative`...).
- Ficha do CoC (passo 1): `web/src/features/fichas/sistemas/coc/`. O `testes.ts` dele já faz tudo rolar
  1d100 (perícias e características) pela ficha, pela bandeja e no pedido do mestre, ainda sem níveis de
  sucesso. A marca de melhoria já existe (`skills.<chave>.improve` e `otherSkills[].improve`).

## O que entregar

1. **API:** d100 com dados de bônus e de penalidade (quantidade de cada, até 2) sorteado no servidor, com os
   dados de dezena que ficaram e os descartados no resultado, para o dado 3D e o histórico mostrarem.
   Validação e mensagens no mesmo padrão dos modos atuais. D&D continua igual.
2. **Nível de sucesso** de cada teste de CoC, guardado ou calculado de forma que todos vejam o mesmo
   (pergunte onde: veja as perguntas abaixo).
3. **Ficha:** clicar numa perícia ou característica rola o teste; seletor de bônus/penalidade no painel
   ROLAGENS (vale para a próxima rolagem, como a vantagem do D&D); alerta mostra o nível de sucesso.
   Botões **Forçar** e **Gastar Sorte** depois de um fracasso, com as restrições do livro; a Sorte gasta sai
   da ficha. Marca de melhoria automática no sucesso.
4. **Bandeja:** "Da ficha" com perícias e características do CoC; dados livres continuam (o d100 já existe);
   bônus/penalidade no lugar de vantagem/desvantagem quando o sistema é CoC; histórico e feed com o nível.
5. **Pedido de teste do mestre** com **dificuldade** (normal, difícil, extremo) no lugar da CD quando o sistema
   é CoC; o mestre vê o nível de cada chamado. Inclui o **teste de Sorte** e o **teste de Sanidade** como
   testes que o mestre pode pedir (a perda de Sanidade em si é do passo 4).
6. **Teste oposto** (mestre escolhe dois lados) e **combinado** (uma rolagem, duas perícias), no formato que
   o Matheus escolher.
7. **Tema do CoC** nos dados e na bandeja, se o passo 1 não tiver feito: cores próprias do dado e da bandeja
   no CoC, mantendo a escolha pessoal de quem mudou a cor.

## Perguntas para fazer ao Matheus (recomendação primeiro)

1. **Onde calcular o nível de sucesso:** (a) o front calcula a partir do valor que ele mandou e grava junto
   da rolagem, e o servidor confere que o valor bate com o d100 (recomendado: segue "o motor fica no
   front"); (b) o servidor recebe o valor da perícia e calcula; (c) só o front, sem gravar.
2. **Teste oposto:** (a) o mestre abre um pedido com dois lados (dois jogadores, ou um jogador e um NPC) e o
   card mostra quem ganhou; (b) cada um rola separado e o mestre compara de cabeça, só com um atalho visual.
3. **Teste combinado:** (a) o pedido do mestre aceita duas perícias e mostra o nível em cada uma;
   (b) deixar para o mestre interpretar uma rolagem comum.
4. **Forçar:** (a) botão no alerta e no histórico, só na última rolagem fracassada da própria pessoa,
   com um campo opcional "como forçou"; (b) sem campo de texto.
5. **Vantagem/desvantagem no D&D:** confirmar que nada muda no D&D (recomendado: nada muda).

## Fora do escopo

Perda de Sanidade e insanidade (passo 4); combate, armas, dano e empalar (passo 5); fase de desenvolvimento
e interruptor de "gastar Sorte" nas Regras da mesa (passo 6); criação (passo 3).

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
