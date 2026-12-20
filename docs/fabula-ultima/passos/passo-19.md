# Fabula Ultima — Passo 19: Bestiário pronto

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do passo 18 (`d6d2de3`). **Os passos 13 a 19 estão só em commits locais: nada foi enviado (sem push, sem PR).** Decisões seguem as respostas do Matheus (17, 18 e 19 = recomendadas; 19.1, 19.2 e 19.3 = A). Fonte: PDF do livro-base (Exemplos de Chefes, pp. 312–317, e Bestiário, pp. 323–356) e o capítulo Antagonistas dos três Atlas.

## O que entrou

- **Catálogo do mestre** (`web/src/features/fichas/sistemas/fu/bestiario/`, dados em TypeScript como as classes):
  - **56 criaturas** do livro básico (7 construtos, 4 demônios, 7 elementais, 8 feras, 8 humanoides, 8 monstros, 8 mortos-vivos, 6 plantas), todas Soldado, com Traços, atributos, PV, PM, Iniciativa, Defesa, Defesa Mágica, afinidades, ataques (Accuracy e dano) e feitiços (PM, alvos, duração, Accuracy, dano), mais as regras especiais em texto nosso.
  - **2 Exemplos de Chefes** (aba Chefes): **Ângela** (elite, vilã menor, com 2 Lanternas Arcanas de Ângela e o relógio "Do pó viemos" de 6 seções) e **Tubarão-espinho** (campeão que substitui 3 soldados).
  - **15 vilões dos Atlas** (aba Vilões, marcados com o Atlas de origem): High — Eileen, Dragão das Chamas, Cerine (com Cecília e servos), Maximilian (Príncipe, Bastião, Nike, Téo, relógio da bandeira) e Tragédia (Mimesis, Anagnorisis, Pena do Dramaturgo, Catharsis); Natural — Tonitranea Rex, Node e Dilon, Lumivale, Titânia e Eldgren (3 fases e o relógio "Esperança Dormente"); Techno — Comissária Vyne, Esquadrão Ardente, DeepFusion, Almirante Ceryon (relógios "Cápsula de Fuga" e "Para a Ponte!") e Inocêncio XV. Só nomes e números; efeitos em texto nosso. Antagonistas Ambientais do Natural Fantasy não entraram.
- **Tela:** botão "Bestiário" na seção Fichas da campanha (só o mestre, só campanha `fu`, carregado sob demanda). Abas Criaturas, Chefes e Vilões; busca por nome e filtro por espécie e nível. "Criar NPC", "Criar chefe" e "Criar vilão".
- **Criação** (`criar.ts`): a cópia vira ficha de NPC comum, editável, **sem ligação com o modelo**. Criatura nasce Soldado (promoção a Elite/Campeão no controle do passo 18). Chefe e vilão criam **todas as fichas do grupo** (fases, aliados, partes; quantidades viram "Nome 1", "Nome 2") e os **relógios**; o tipo de vilão (5/10/15 Pontos de Ultima) vai só na ficha principal. A ficha respeita o Estudo do passo 18 (o jogador só vê o que estudar).
- **Motor** (para os números do livro baterem): `npc.adjust` (`hp`, `mp`, `initiative`, `defense`, `magicDefense`) soma à conta do passo 18, no front (`modelo.ts`, `regras.ts`, `ficha.ts`) e no servidor (`EstudoDeNpc.cs`, para o Estudo revelar o mesmo número); feitiço ganhou `accuracy` (bônus no Magic Check). Editor do NPC com os campos "Ajustes de poderes e equipamento" e "Bônus no Magic Check".

## Decisões pequenas (trocáveis)

1. **Números do livro × conta do NPC:** o livro já traz poderes e equipamento nos PV, PM, Iniciativa e defesas (ex.: Soldado Tecnomágico, PV 80 em vez de 70). Em vez de recalcular, o modelo guarda os números do livro e, ao criar, o `adjust` guarda a diferença. A ficha bate com o livro e continua editável.
2. **Atributos finais:** os dados do livro já incluem os aumentos de nível; a cópia grava `raises: []`.
3. **Dano e Accuracy:** guardados como "n" do livro (RA + n) menos 5 por faixa de nível (20/40/60) e Accuracy do livro menos `floor(nível/10)`, para a fórmula do passo 18 reproduzir o número do livro.
4. **Feitiços "10 × A PM"** viram custo 10 com a anotação "custo × alvos" no alvo.
5. **Tipo de vilão só na ficha principal** do grupo; as outras levam um lembrete ("Compartilha os Pontos de Ultima…").
6. **Eileen:** o livro dá DEF +3/+1 (forma da arma); a ficha usa +1 e a nota do Arpão avisa o +2 da forma I.
7. **Cecília** não tem PV no livro (usa PM): a ficha dela nasce com PV pela conta e uma regra "Sem PV" avisa. (O ajuste não zera os PV para a ficha não nascer derrotada.)
8. **Relógios acima de 12 seções:** o Clock aceita no máximo 12. "Predestinação" (13 no livro, 4 preenchidas) vai com 12 e 4 preenchidas; "Fundamentos de um Novo Universo" (137 no livro) vai com 12. A nota fica só nos dados do catálogo (`nota` do relógio); a tela não a mostra ainda.
9. **Conceito Puro** tem espécie "???" no livro; entrou como monstro.
10. **Poderes e feitiços de NPC dos Atlas:** os Atlas não têm um catálogo separado; eles só aparecem dentro das fichas dos antagonistas. Por isso entram pelas fichas dos vilões (como regras especiais e feitiços); o catálogo do passo 18 não mudou.
11. **Mastins aprimorados** (Vyne) são efeito ambiental no livro e não viram ficha; está na descrição do grupo.
12. **Vinha-Daninha:** o texto do PDF veio embaralhado; os números foram lidos na página (nível 10, d10/d8/d8/d6, PV 60/30, PM 40, Inic 9, DEF 12).

## Conferência dos dados

Todos os níveis, dados de atributo, PV, PM e Iniciativa das 56 criaturas e dos 54 NPCs de chefes e vilões foram cruzados por script com o texto do PDF (os poucos casos de texto embaralhado foram conferidos na imagem da página). As afinidades das 56 criaturas e as dos vilões foram conferidas visualmente na linha de ícones de cada ficha.

## Pulos e pendências

- Descrições e efeitos foram reescritos de forma resumida; vale uma leitura do Matheus nas fichas dos vilões (efeitos mais complexos, como Mimesis "Ecos do Destino", estão em resumo).
- O modelo de Mimesis não copia as fichas dos outros vilões sozinho (o mestre usa as fichas já criadas).
- O catálogo não tem tradução do nome das criaturas além do PT-BR do livro; vilões dos Atlas usam o nome do livro.
- Nenhuma tela foi aberta no navegador nesta rodada (conferência por tsc, eslint, prettier, build e testes). `scripts/prerender.mjs` continua quebrando no Windows (erro antigo do script).

## Conferência

`dotnet test` (em `api/`): 496 unitários e 435 de integração, todos passando. Front: `tsc -b`, `eslint .`, `prettier --check src` e `vite build` sem erros (não há testes de front). Sem testes novos.
