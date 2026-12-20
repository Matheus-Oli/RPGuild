# Fabula Ultima — Passo 15: Materiais e fabricação (Atlas Natural Fantasy)

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do passo 14. **Os passos 13, 14 e 15 estão só em commits locais: nada foi enviado (sem push).** O Matheus foi dormir e deixou o passo para a sessão fazer sozinha; as decisões seguem as respostas dele e as opções recomendadas (★) do coordenador.

## O que entrou

- **Regra da mesa** `fu.materials` (desligada por padrão). Desligada, o card "Materiais e fabricação" some (novo gancho `useCardsOcultos` na definição do sistema, lido pela grade do PC e pelo celular). O card fica na aba Equipamento.
- **Materiais nas duas formas:** na ficha de cada PJ (`data.materials`: nome, valor por unidade, quantidade, nota) e num **estoque da campanha** (tabela `campaign_materials`). O mestre move entre os dois: `give` (estoque → ficha aberta) e `take` (ficha → estoque), com o painel dentro do próprio card. Valor fora de 500–3.000 só avisa.
- **Compra e venda:** compra pelo valor cheio (desconta zenit), venda pela metade (soma zenit), "Adicionar sem custo" (recebido).
- **Gerador de Materiais** (aberto a jogador e mestre): escolhe natureza (animal ou outra), descritor elemental e outro descritor; o servidor rola cada tabela (d10, d6, d10), entra no histórico, o nome é sugerido, o valor é digitado.
- **Outras regras:** "Destruir item e receber material" (valor = custo do item) e "Criar material" (teto nível × 30 z). Pontos de Comércio não são controlados.
- **Projects:** "Pagar com materiais" (valor total dos materiais; a sobra se perde, com aviso) e "Usar como ingrediente" (gasta 1 unidade; não paga o custo).
- **Fabricação de itens raros:** janela "Fabricar item raro…" com 1) esboço (criador de Rare Item do passo 7 e, com a regra, o de Arma Personalizada do passo 13, via `aoEscolher`), 2) materiais da ficha (valor total ≥ custo, senão bloqueia; sobra perdida com aviso), 3) quem fabrica (Artesão NPC cobra 10% do custo em zenit, Artefato, PJ inventor ou com ofício; aviso se a ficha não tem Tinkerer). Teto do esboço 60 × maior nível (campo "Maior nível do grupo" editável, padrão = nível do PJ): acima só avisa.
- **Aprovação do mestre:** o jogador cria um **pedido de fabricação**; o mestre aprova ou recusa na tela (painel "Pedidos de fabricação" no card). Aprovar confere tudo de novo no servidor, tira os materiais (por inteiro) e a taxa do artesão NPC, e põe o Rare Item na mochila com a nota "Fabricado com 2× Pelo, ...". O jogador vê o estado dos pedidos dele e pode cancelar o pendente.
- **API** (`MateriaisController` e `FabricacaoController`; detalhes em `api/README.md`): `GET/POST/PUT/DELETE /api/campaigns/{id}/materials`, `POST .../materials/{materialId}/give`, `POST .../materials/take`, `GET /api/campaigns/{id}/crafting-requests`, `POST /api/characters/{id}/crafting-requests`, `POST .../crafting-requests/{requestId}/approve|reject`, `DELETE .../crafting-requests/{requestId}`. Migration `MateriaisEFabricacao` (`campaign_materials` e `crafting_requests`). SignalR: `MaterialsChanged` e `CraftingRequestChanged` (só ids, grupo da campanha); as fichas mexidas recebem o `CharacterUpdated` de sempre.

## Decisões pequenas (trocáveis)

1. **Formato na ficha:** `materials: [{id, name, value, qty, note}]` (até 60 tipos, 999 por tipo); material de mesmo nome e valor soma na entrega, na compra e no recolhimento.
2. **A API não confere a regra da mesa** (`fu.materials`), como as outras regras do Fabula Ultima: só a tela liga ou desliga.
3. **Pedido não reserva materiais:** são conferidos ao pedir e de novo ao aprovar (se a ficha gastou o material, ou o zenit, o mestre recebe "não dá para aprovar"). Até 10 pedidos pendentes por ficha.
4. **Cancelar um pedido** grava o status `rejected` com a nota "Cancelado pelo jogador."; a tela mostra "Cancelado".
5. **Tetos da API:** o custo do pedido é o do primeiro item do esboço (a Arma Personalizada mutável manda dois itens e o segundo vem de graça); o estoque aceita até 200 materiais por campanha; taxa do artesão arredondada para cima.
6. **Valor total > custo:** a sobra se perde e a tela avisa; o servidor só exige valor ≥ custo.
7. **Materiais de NPC:** o card, para a ficha de NPC, só mostra o gerador e o painel do mestre.
8. **Gerador:** "função" virou "Outro descritor" (a tabela Outros descritores); "elemento", o Descritor elemental. Cada tabela rolada é uma rolagem no histórico.
9. **Hierarquia do mestre:** na ficha de um jogador o card é só leitura para ele, mas o painel do estoque e dos pedidos libera a edição só para o mestre.

## Pulos, dúvidas e o que conferir

- **Tabelas do gerador:** não tive acesso ao texto exato do Atlas neste passo e o projeto não tem as listas. **Escrevi listas plausíveis** nas mesmas categorias e dados (Natureza animal d10: Garra, Presa, Escama, Pena, Couro, Chifre, Osso, Casco, Pelo, Carapaça; Outra natureza d10: Raiz, Folha, Pétala, Resina, Cristal, Pedra, Minério, Fungo, Seiva, Musgo; Descritor elemental d6: Flamejante, Gélido, Ventoso, Elétrico, Rochoso, Venenoso; Outros descritores d10: Brilhante, Antigo, Raro, Pesado, Leve, Maleável, Resistente, Cintilante, Sussurrante, Etéreo). Estão em `fu/natural/materiais.ts`; se o Matheus passar o texto do livro, é só trocar as listas.
- **Tecnosferas e módulos de piloto** ficam para os passos 16 e 17 (como combinado).
- **Fabricar item que não é Rare Item nem Arma Personalizada:** o servidor exige `rare` ou `custom` no primeiro item do esboço.
- **Sem limite por descanso, sem controle de tempo de fabricação, sem materiais para NPC** (decisão ★).
- **Quem fabrica sendo um PJ:** o pedido guarda só o nome; a ficha desse PJ não é conferida nem mexida.
- **Ao esconder o card**, a posição dele na grade salva do PC é descartada na próxima vez que o jogador organizar a ficha (ele volta ao padrão ao religar a regra).
- `/passo-15-perguntas.md` citado no escopo não estava no repositório; segui o escopo do briefing.

## Como foi verificado

- Front: `tsc`, `eslint`, `prettier` e `vite build` limpos. O prerender do build completo falha no Windows (ignorado, como combinado).
- Back: 496 testes de unidade e 435 de integração passam (a migration roda nos testes de integração).
- Teste de fumaça **temporário** (não commitado) contra o Postgres do Docker: criar material no estoque (jogador recebe 403), `give` (409 com estoque insuficiente) e `take`, pedido com valor insuficiente (400), pedido válido com taxa de 150 z, aprovação por jogador (403), aprovação pelo mestre (204; zenit 500 → 350, Pelo sai, item entra com "Fabricado com 2× Pelo"), aprovar de novo (409). Nenhuma tela foi aberta no navegador (sessão sem acesso a uma mesa de teste com o front): **vale uma passada visual do card, da janela de fabricação e do painel do mestre.**
- **Testes novos:** nenhum (regra desde 30/11/2026).
