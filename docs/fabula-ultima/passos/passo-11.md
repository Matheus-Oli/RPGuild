# Fabula Ultima — Passo 11: Assistente de criação

Feito em 18/12/2026, na branch `feature/fabula-ultima`. Decisões do Matheus em `passo-11-decisoes.md` (1A, 2B, 3A, 4A, 5A, 6B, 7B, 8B).

## O que entrou

### Front

- **Assistente de criação** (`fu/criacao/`, registrado em `fu/index.ts` como `AssistenteDeCriacao`), no mesmo molde do Call of Cthulhu: estado só na memória até o "Criar", "Próximo" com `Falta: ...`, passos anteriores clicáveis, "Criar ficha livre" no primeiro passo.
- **Passos** (livro básico, p. 156–175):
  1. **Traits e nível:** Personagem Clássico opcional (p. 172–175), Identity, Theme e Origin, e o nível (5 a 50). Identity tem "Sortear uma ideia nas tabelas do livro" (Conceito d6 + d20, Adjetivo d6 + d20, Detalhe d20; sortear cada pedaço ou tudo, "Usar esta Identity"). Theme tem os 10 Temas sugeridos em botões.
  2. **Atributos:** Jack of All Trades (d8 em tudo), Average (d10, d8, d8, d6) ou Specialized (d10, d10, d6, d6), um dado por atributo (escolher um dado já usado troca os dois) e, acima do nível 19 e 39, as subidas de +1 tamanho de dado (sem passar de d12). "Como fica" mostra HP, MP, Defense e Magic Defense antes das classes.
  3. **Classes:** o próprio card Classes da ficha sobre o rascunho. Jogador: níveis nas classes = nível do personagem, pelo menos duas classes, classe livre com nome e as Heroic Skills devidas.
  4. **Bonds** (opcional): o card Bonds da ficha.
  5. **Feitiços** (só se alguma classe lança): os cards Feitiços e Arcanos. Jogador: preencher as vagas (SL de Elemental, Entropic e Spiritual Magic) e vincular um Arcano se tiver Bind and Summon.
  6. **Equipamento:** orçamento 500 zenit + 50 por nível acima de 5, "Gasto" e "Sobra", "Pode equipar (marciais)", "Comprar do livro" (item que não cabe aparece com "faltam N zenit"), Rare Item com a regra da mesa (só "Comprar"), mochila e os quatro espaços. **Dinheiro inicial:** 2d6 × 10 rolado no servidor uma vez só, somado ao que sobrou.
  7. **Nome e retrato:** retrato, nome, pronomes e anotações (vão para a aba Anotações).
  8. **Resumo:** HP, MP, IP, Defense, Magic Defense, Initiative, Fabula Points (3), Zenit, atributos, classes e Skills, Heroic Skills, feitiços, Arcanos, equipados, mochila, Bonds e anotações, tudo pelo motor sobre a ficha que vai ser criada.
- **Personagens Clássicos** (`criacao/classicos.ts`, 20): preenchem perfil, atributos, classes e Skills, feitiços, Arcanos, itens equipados e anotações; o jogador revisa cada passo. Mago Monstruoso como decidido (Chimerist 2: Spell Mimic e Feral Speech; Wayfarer 2: Faithful Companion SL 2; Weaponmaster 1: Breach). Os Gadgets do Tinkerer (Alquimista, Pistoleiro, Tecnomágico) vão escritos nas anotações.
- **NPC do mestre:** "Novo NPC" com o mesmo assistente, sem as travas de classes, feitiços e zenit (orçamento sem limite, Rare Item sempre liberado, dinheiro inicial opcional). Perfil de atributos continua obrigatório.
- **Regra da mesa** `fu.rareItemsAtCreation` ("Rare Items na criação do personagem", desligada por padrão) em Regras da mesa, que agora lista as regras opcionais de cada sistema (`REGRAS_OPCIONAIS` em `RegrasDaMesa.tsx`; as do Fabula Ultima em `fu/regrasDaMesa.ts`).
- **Peças reaproveitadas:** `naCriacao` no `ContextoDaFicha` esconde as ações de jogo dos cards (Lançar, Invocar, Dispensar); `BotaoItemRaro` ganhou `soComprar` (sem "Adicionar sem custo"); `Marciais` e `Espaco` (Equipamento) e `itemDoCatalogo` (inventário) exportados; `BotaoDeRolar` do CoC exportado; `useCriarFicha` e `criarFicha` mandam as anotações (`notes`) na criação.

### API

Sem mudança. O dinheiro inicial usa a rolagem livre sem ficha (`2d6`); as anotações vão no `notes` que o `POST` da ficha já aceitava.

## Como foi verificado

- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` limpos (só o erro de prerender no Windows, que já existia).
- Na tela, com a API e o banco do Docker local:
  - **Personagem Clássico (Sábio), PC no tema escuro:** Specialized, Elementalist 3 e Loremaster 2, três feitiços, Tome e Sage Robe, 2d6 rolado no servidor. Resumo: HP 35, MP 68, IP 6, Defense 7, Magic Def. 12, Initiative −2, Zenit 280. A ficha criada mostrou os mesmos números.
  - **Do zero, nível 7, Average, 375 px no tema claro:** Identity sorteada nas tabelas, Guardian 3 e Weaponmaster 4, 600 zenit (Bronze Sword, Bronze Plate, Bronze Shield; a Greatsword apareceu com "faltam 100 zenit"), 2d6 = 3 → 30 + 100 que sobraram. Resumo: HP 67, MP 47, IP 6, Defense 13, Magic Def. 6, Initiative −3, Zenit 130. A ficha criada bateu, e a anotação foi para `notes.text`.
  - **Jack of All Trades:** no NPC (d8 em tudo, HP 45, MP 45).
  - **Travas do jogador:** "Falta: Escolha um perfil de atributos" e os níveis das classes ("faltam N").
  - **NPC do mestre, PC no tema escuro:** só a Identity, sem classes, Rare Item (Blessed Mace) comprado na janela por cima do assistente, sem rolar o dinheiro. Criado com o selo "Ficha de NPC".
  - Regra da mesa "Rare Items na criação do personagem" aparece nas Configurações da campanha de Fabula Ultima.

## Decisões tomadas fora da lista

- **Nomes dos Personagens Clássicos, Temas e tabelas de Identidade em português**, como no livro da Jambô; o que se escolhe vira texto livre nos Traits. Recomendo manter.
- **Sorteio da Identity no navegador**, sem passar pelo servidor (é só inspiração, não vale nada no jogo). Recomendo manter.
- **Personagem Clássico também rola 2d6 × 10**; o livro lista o zenit com a média (70). Recomendo manter, igual para todos.
- **Invocador sem Arcano vinculado**: o livro deixa a escolha; o passo Feitiços sugere o Grimório ou a Torre. Recomendo manter.
- **Spell Mimic fica para o jogo** (decisão 4): o assistente não pede o feitiço copiado. Recomendo manter.
- **Itens do clássico que não cabem nas mãos vão para a mochila** (ex.: a besta do Alquimista e a adaga do Patrulheiro). Recomendo manter.
- **O nível fica no primeiro passo**, junto dos Traits; pronomes e anotações ficam em "Nome e retrato". Recomendo manter.
- **"Começar do zero" depois de um clássico** limpa perfil, classes, feitiços e itens, e mantém Traits, nível, Bonds, nome, retrato e o dinheiro rolado. Recomendo manter.
- **NPC: Rare Item sempre liberado e dinheiro inicial opcional**, mesmo com a regra da mesa desligada. Recomendo manter.
- **NPC do assistente é uma ficha completa** (`kind: "player"`, com o selo de NPC da campanha); a ficha simplificada (`kind: "npc"`) fica para o passo dos NPCs. Recomendo manter.
- **Heroic Skills devidas** entram na trava das classes quando o nível escolhido dá uma classe dominada (nível 10 nela). Recomendo manter.
- **Chave da regra da mesa:** `fu.rareItemsAtCreation`. Recomendo manter.

## Pontos de atenção

- O "Comprar do livro" do assistente lista só armas, armaduras e escudos básicos (p. 164); acessórios e outros itens entram por Rare Item ou depois, na ficha.
- Os Gadgets do Tinkerer ficam nas anotações até o campo próprio (passo 12).
- O dinheiro inicial rolado aparece no histórico de rolagens da campanha como rolagem livre ("Dinheiro inicial da ficha nova").
