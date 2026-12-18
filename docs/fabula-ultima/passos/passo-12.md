# Fabula Ultima — Passo 12: Projects, Gadgets e serviços/transporte

Feito em 18/12/2026, na branch `feature/fabula-ultima`. Decisões do Matheus em `passo-12-decisoes.md` (1A, 2A com digitar à mão, 3A, 4A, 5A, 6A). Texto do livro lido no PDF da Jambô (p. 124–125, 134–139, 207–211).

## O que entrou

- **Card Projects** (`fu/cards/Projects.tsx`, id `projects`; no celular, aba Classes): lista de Projects com nome, potência, área e uso (com os exemplos do livro numa dica), "Digitar o custo à mão", ingrediente especial (texto e "Já tenho"), defeito (−25%), custo a pagar com o Visionary da ficha, "Pagar" (desconta o zenit) ou "Marcar como pago", progresso com barra, "Dia de trabalho" (PJs, com Tinkerer, Visionary, ajudantes; todos editáveis), ajudantes contratados e notas. Guia de dano, cura e proteção por potência e nível, recolhido.
- **Gadgets** (`fu/gadgets.ts`, campo `gadgets` no `data`): um degrau por SL, sobre o degrau anterior do mesmo tipo, "usados / SL" e a descrição de cada degrau na dica. Aparece no card Projects e no passo Classes do assistente; os clássicos Alquimista, Pistoleiro e Tecnomágico preenchem o campo.
- **Serviços e transporte** (`fu/servicos.ts`, seção recolhida no card Inventário): tabela do livro com "Pagar" nos serviços e "Comprar" nos meios de transporte (vai para a mochila como item livre com passageiros e distância na nota).
- **Dados:** `projects` ganhou `manual`, `potency`, `area`, `use`, `ingredient`, `gotIngredient`, `flawText`, `helpers` e `paid` (chaves antigas continuam); `gadgets` novo. Fichas antigas leem com os padrões.

## Como foi verificado

- Front: `tsc`, `eslint` e `prettier` limpos. Não há testes de front; a API não mudou, então os testes existentes não foram afetados (não rodei a suíte de novo).
- Na tela (API local no Postgres do Docker, usuário de teste novo):
  - Ficha com Tinkerer 5 (Gadgets 2, Visionary 2) e um Project Média × Pequena × Permanente com defeito: 2.000 z → 1.500 z → −200 z do Visionary = **1.300 z a pagar**, progresso pedido 15, dia padrão +5 (1 PJ + 1 Tinkerer + 2 Visionary + 1 ajudante). "Somar +5" levou 3 → 8, "Pagar 1.300 z" tirou do zenit (1.500 → 200), gravou e os botões de transporte viram "Faltam N zenit".
  - Gadgets: Alchemy básico, Infusions e Magitech liberando só o que o SL permite.
  - Assistente (Novo NPC → Tecnomágico → Classes): Gadgets 3 / 3 com Magitech superior.

## Decisões tomadas fora da lista

- **Progresso pedido arredonda para cima** (custo ÷ 100, mínimo 1) e usa o custo **com o defeito, antes do Visionary** (o Visionary só paga material). Recomendo manter.
- **O Visionary da ficha entra sozinho** no abatimento do custo e no bônus do dia (SL × 100 zenit e +SL); o de outros PJs o jogador digita em "Bônus de Visionary". Recomendo manter.
- **Cada ajudante gera +1 por dia e custa metade do custo total** (p. 137): o custo só é informado, a ficha não desconta. Recomendo manter.
- **O progresso trava no pedido**; o que sobra é "pronto em uma ou duas horas" (p. 134). Recomendo manter.
- **Recarga de IP** aparece na tabela mas sem "Pagar", porque os botões do Inventário já fazem isso. Recomendo manter.
- **Pagar serviço só desconta o zenit** (descanso e viagem ficam por conta da mesa). Recomendo manter.

## Pontos de atenção

- A ação Inventory dos Gadgets (rolar a poção da Alchemy, infusões, magicanhão, magisferas) não é automática, só consulta.
- Fichas com grade salva à mão não ganham o card sozinho: "Restaurar layout" o coloca.
- Dados de teste ficaram no Postgres local do Docker (usuário `teste.passo12@rpguild.dev`, campanha "Passo 12 teste").
