# RPGuild — Estado atual e decisões recentes

Atualizado em 15/12/2026 (Fabula Ultima começou: passo 0 na `feature/fabula-ultima`; antes: Call of Cthulhu mergeado na `main`, #51; Conteúdo D&D mergeado, #35; setup da VM com suporte a Oracle Linux 9). Este arquivo complementa o "Documento do projeto": onde os dois divergirem, vale este.

## Onde as coisas estão

| O quê | Onde |
| --- | --- |
| Documento do projeto (visão, regras, telas, modelo de dados, arquitetura, endpoints) | `RPGuild - Documento do projeto.md` (cópia online: https://claude.ai/artifact/EXNiR9iQK7saQz8z4SQfa5); no repositório, `docs/documento-do-projeto.md` |
| Design system (cores, fontes, logo, Tailwind/shadcn) | `docs/design-system/` (online: https://claude.ai/artifact/Cx3CwKHaM7kTE5zS9KoFJb) |
| Protótipo (Fase 1, pronto) | Claude Design: https://claude.ai/artifact/8fy5sfDaAmNEEhSwbnGLqk |
| Repositório | https://github.com/Matheus-Oli/RPGuild (monorepo; docs em `docs/`, inclusive `docs/estado-atual.md`) |
| Pasta local | Monorepo em `C:\Users\Usuario\Downloads\Projetos\RPGuild` (a pasta `Projetos\RPG` é o repositório antigo, só de documentos) |
| Backlog | Trello, quadro RPGuild: https://trello.com/b/qBRH7HXp/rpguild (desatualizado; não é usado no acompanhamento da Fase 2, e o fluxo de PR não depende dele) |

## Mudança de plano: ordem de execução

O backlog antigo (S0 a S10, fatiado por camada) foi descartado. A nova ordem é:

1. **Protótipo**: todas as telas no Claude Design, usando o design system da RPGuild. Uma tela (ou grupo) por vez, seguindo o mapa de telas do documento.
2. **Back-end e banco**: um módulo por vez, nesta ordem (atualizada em 30/11/2026): setup; contas; taberna; notificações; campanhas e convites; **fichas (base)**; sessões e lembretes; **saída de player**; documentos; **rolagens**; **contrato da API em inglês**; **conteúdo D&D (regras do livro)**. A saída de player vem antes de documentos: a parte de documentos dela (integrar ou excluir os documentos do jogador) entra validada, sem efeito, com `TODO(documentos)`, e passou a valer no módulo de Documentos. Cada módulo com entidades, migration, endpoints, regras e testes. Antes de cada módulo, revisar os endpoints contra o protótipo.
3. **Front-end + integração**: uma tela do protótipo por vez, já ligada na API. Ordem (01/12/2026): Início, Contas, Taberna, Notificações, Campanhas, Fichas (base, com a estrutura dos dados da ficha definida antes da tela), Sessões, Documentos, Saída de player, Rolagens (concluído). Depois, o **Conteúdo D&D** (back e front juntos). Andamento em "Andamento da Fase 3".
4. **Deploy e polimento**: VM Oracle, DuckDNS + Caddy, CI/CD, mobile, backup.

### Regras do livro por último (27/11/2026)

- O que depende das regras do livro fica para o fim, no back e no front: o conteúdo do SRD 2024 + Legacy (seed), todas as regras, inclusive as pequenas, e a automação da ficha (motor de regras, criação passo a passo com as escolhas do livro, subir de nível, bônus calculados, inventário com catálogo).
- A parte da ficha que **não** depende das regras entra antes, no módulo **Fichas (base)**: criar, editar (PATCH parcial), permissões (o dono edita e exclui; o mestre vê as dos jogadores), retrato, anotações, excluir com dupla confirmação, NPCs do mestre e tempo real.
- **Rolagens** vem depois de Saída de player, logo antes do Conteúdo D&D.

## Site aberto (01/12/2026)

O RPGuild deixa de ser um site fechado para um grupo de amigos: é aberto, e qualquer pessoa cria conta e monta a própria mesa. As regras não mudam (amizade na Taberna, convites só para amigos etc.); mudam só os textos.

Pontos para a Fase 4 (deploy), por causa do uso aberto:

- **E-mail:** o Gmail SMTP tem limite de envio de cerca de 500 e-mails por dia.
- **Imagens:** a cota grátis do Supabase Storage é de 1 GB.
- **Rate limit** por usuário e por IP na API.
- **Termos de uso e política de privacidade** publicados no site.
- **Imagens da Início com possíveis direitos de terceiros:** trocar a arte de Cyberpunk (capa "Noite em Neon"), as fichas do D&D Beyond e de Ordem Paranormal (imagem da seção Fichas) e, talvez, o GIF do hero (paisagem com ruínas, que também vira a capa "As Ruínas de Valdrak").

## Andamento da Fase 2 (back-end) — 01/12/2026

| Módulo | Status | PR |
| --- | --- | --- |
| Setup (Postgres, EF Core, health check, base de testes) | Mergeado | #3 |
| Contas (Identity, JWT + refresh com rotação, recuperação de senha, perfil, troca de e-mail e senha, avatar no Supabase) | Mergeado | #4 |
| Taberna (amizades) | Mergeado | #5 |
| Notificações (serviço central da matriz, sininho paginado, fila de e-mail no Hangfire, limpeza de 90 dias, `NotificationHub`) | Mergeado | #6 |
| Campanhas e convites (CRUD, grade, convites, tempo real) | Mergeado | #7 |
| Tours (versão vista de cada tour por usuário) | Mergeado | #8 |
| Fichas (base: CRUD com merge patch, permissões, retrato, layout por usuário, tempo real) | Mergeado | #9 |
| Sessões e lembretes (sessões, convites e respostas, agenda, conflito de horário, avisos 19 a 26, lembretes 24h/1h no Hangfire, próxima sessão, estatísticas, "Onde paramos", atividade recente e presença na campanha) | Mergeado | #10 |
| Saída de player (pedido, cancelamento e recusa, prévia, remoção numa transação só, avisos 14 a 16, `meuPedidoDeSaida` no detalhe, tempo real com as conexões tiradas dos grupos) | Mergeado | #11 |
| Documentos (pastas em 2 níveis, árvore, ordem manual, TipTap com imagens, diário da campanha, avisos 28 e 29, atividade, `DocumentChanged`, estatística e diário no detalhe da campanha, integrar/excluir na saída de player) | Mergeado | #12 |
| Rolagens (fórmula completa sorteada no servidor, rolagem livre e pela ficha, oculta do mestre, históricos da ficha e da bandeja, painel do mestre, bandeja aberta, modo da bandeja, espera de 4 s, pedido de teste, `RollCreated`/`TrayPresenceChanged`/`TrayModeChanged`/`RollRequestChanged`, saída de player, limpeza de 7 dias; textos de site aberto) | Mergeado | #13 |
| Contrato da API em inglês (campos do JSON, query, valores e chaves de erro em inglês; banco e C# ficam como estão) | Mergeado | #16 |
| Conteúdo D&D | Mergeado: ver "Andamento do Conteúdo D&D" | #35 |

**Como o back está sendo feito**

- Até o módulo de Campanhas: TDD com testes unitários e de integração (Postgres real via Testcontainers). A partir dos próximos módulos: sem testes novos; os existentes precisam continuar passando antes de cada push.
- Uma branch `feature/<modulo>` e um PR para `develop` por módulo, aberto só quando o módulo fecha.
- Prompts para o Claude Code montados no projeto RPGuild do Claude; decisões técnicas são perguntadas ao Matheus antes.
- Antes de cada módulo, as telas do protótipo daquele módulo são conferidas contra os endpoints.
- **Campos que dependem de outros módulos** (ex.: campanhas em comum, próxima sessão, classe/nível/PV dos jogadores): entram já no módulo atual, vazios (null, 0 ou lista vazia) e com `TODO`, e passam a ser calculados no módulo dono do dado.
- Os detalhes de cada módulo (regras, endpoints, eventos, configuração) ficam no `api/README.md` do repositório.

## Andamento da Fase 3 (front-end) — 04/12/2026

A Fase 3 começou. O front fica em `/web` (como rodar e a estrutura no `web/README.md`).

| Etapa | Status | PR |
| --- | --- | --- |
| Setup (Vite + React + TS, Tailwind v4 + shadcn/ui, React Bits, design system papiro, menu, rodapé, música de fundo, rotas em português, base da sessão) + Início | Mergeado | #18, #19 |
| Contas (login, cadastro, esqueci/redefinir senha, confirmar e-mail, perfil, excluir conta; na API: nick-available, forgot-password sempre 204 e `DELETE /api/me`) | Mergeado | #20 |
| Taberna (pedidos e amigos) + conexão de tempo real com o `NotificationHub` (base do sininho) | Mergeado | #21 |
| Notificações (sininho com contador, painel das não lidas, textos de cada tipo e tempo real) | Mergeado | #22 |
| Campanhas e convites: CA1 feito (grade com ordem, nova campanha, card do convite, página da campanha com Jogadores, Visão geral e Configurações, tempo real pelo `CampaignHub`; na API, `lastRoll` no membro). CA2 feito (modal de marcar e editar sessão, seção Próximas sessões com editar e cancelar, saída de player: sair da campanha, solicitações de saída, remover jogador e o fluxo de remoção; na API, "ao RPGuild" nos e-mails). CA3 feito (seções Fichas, Documentos com árvore e arrastar e soltar, e Rolagens com filtros e rolagem livre; na API, o painel de rolagens também para o jogador, só com as dele). | Mergeado | #23 |
| Fichas (base): registro de sistemas (a ficha segue o sistema da campanha), estrutura do `data` do D&D 2024 com padrões, contas simples sem SRD, página com todos os cards, edição no próprio lugar com salvamento automático (merge patch), Organizar ficha (react-grid-layout no PC; ordem e recolher por aba no celular), versão do celular (topo fixo e abas), Nova ficha (modal simples; o passo a passo vem com o Conteúdo D&D), ficha de NPC, retrato, excluir com dupla confirmação, tempo real (`CharacterUpdated`/`CharacterDeleted`) e ABRIR FICHA na seção Jogadores. | Mergeado | #27 |
| Sessões e agenda (as sessões da campanha entraram no CA2; aqui, a Agenda: mês do FullCalendar no PC e no celular, cores das mesas, legenda, painel da sessão com resposta, editar e cancelar, marcar sessão pela Agenda e pelo clique no dia, deep link `/agenda?sessao={id}` e recarga pelos avisos de sessão do sininho) | Mergeado | #26 |
| Documentos (página do documento: editor TipTap com negrito, itálico, sublinhado, títulos, lista, citação, link e imagem; salvar manual com Ctrl S e o modal de sair sem salvar; Privado/Público, pasta e diário da campanha; excluir pelo botão ou amassando o papel até a lixeira com o PaperCrumple; leitura para quem não é dono; tempo real pelo `DocumentChanged`) | Mergeado | #24 |
| Tours guiados (v1): driver.js carregado só quando um tour abre; os 4 tours da API (ficha, campanha do mestre, campanha do jogador e agenda) no PC e no celular, com os textos do protótipo; abrem sozinhos na primeira visita (ou quando a versão do código passa da vista) e nunca por cima de um modal; botão fixo "Tour" para rever; passo cujo elemento não aparece é pulado e o contador só conta os que aparecem. Sem os passos de rolagem e bandeja, que entram na versão 2. | Mergeado | #28 |
| Tours v2: passos de rolagem e bandeja nos tours de ficha (rolar clicando nos números, dadinho nos ataques e magias, histórico e vantagem/desvantagem, bandeja), campanha do mestre (bandeja, com modo da mesa, pedido de teste e rolagem oculta) e campanha do jogador (bandeja e "Pedido do mestre"); versão 2 só nesses três (a agenda segue na 1); o tour não abre sozinho com a bandeja aberta. Feito, na branch `feature/tours-v2-e-testes`; o PR sai no fim dos testes. | Feito | — |
| Saída de player | Feito dentro de Campanhas (#23) | — |
| Rolagens: R1 (rolar pela ficha: `testes(data)` na definição do sistema, números clicáveis com o modo da bandeja e o pedido de teste respeitados, vantagem/desvantagem para a próxima rolagem de d20, dado 3D na tela com o resultado do servidor e o alerta, painel ROLAGENS no PC e bottom sheet no celular, histórico da ficha em tempo real) feito. R2 (a bandeja da mesa: botão e painel na ficha e na campanha, presença com `OpenTray`/`CloseTray`, pote com o dado 3D e fila, rolar da ficha e dados livres, oculta do mestre, histórico curto, espera de 4 s e som) feito. R3 (modo da mesa com selo e seletor do mestre, pedido de teste com a aba "Pedir teste" e o card "O mestre pediu", o mestre rolando com qualquer ficha da campanha, reconexão refazendo modo e pedido) feito. PR `feature/front-rolagens` → `develop` aberto, à espera de revisão | Feito | #30 |
| Testes consertados depois do contrato em inglês (04/12/2026): antes, 16 unitários e 318 de integração falhavam (370 e 368 no total); agora os 370 unitários e os 368 de integração passam. Causas: o JSON dos testes saía com os nomes antigos (agora usa o `GlossarioDoContrato`, a mesma política da API, em `Infra/JsonDoContrato.cs`); valores fixos antigos (status, papel, motivos, tipos de notificação e de upload, tours); chaves de eventos, de erro e de `data` das notificações; DTOs de teste com `[JsonPropertyName]` (`to`, `invitee`); parâmetros de query; um INSERT cru com `'aceita'` na amizade. Nenhum teste novo, apagado ou ignorado; nada no código de produção. Vai no PR de `feature/tours-v2-e-testes`. | Feito | — |
| Ajustes (cores e minimizar na ficha): cor do dado e cor da bandeja por usuário, guardadas na conta (`PUT /api/me/preferences`, `preferences` no `GET /api/me`; a cor do dado saiu do navegador, com migração silenciosa), `diceColor` no `POST` de rolagem e no `RollCreated` (cada rolagem anima na cor de quem rolou), seis cores de bandeja (só a própria pessoa vê a sua) e o botão "Minimizar tudo" / "Expandir tudo" na ficha. Feito (back e front) na branch `feature/ajustes-cores-e-ficha`. | Feito | #32 |
| Rolagens escondidas: o jogador esconde a rolagem (ele e o mestre veem; a mesa vê só que rolou) e revela depois (`POST /rolls/{id}/reveal`, `RollRevealed`, sem volta); teste cego do mestre (`blind` no pedido: só quem rolou vê, nem o mestre, até revelar); opção da mesa `allowHiddenRolls` (ligada por padrão). O valor nunca sai do servidor para quem não pode ver. Migration `AddRolagensEscondidas`. | Feito | — |
| Janelas flutuantes (bandeja, documentos e mapa): botão de maximizar e duplo clique no título (volta ao tamanho de antes), puxador visível no canto que cresce, dica na primeira vez que abre (salva na conta como o "tour" `floating_windows`, sem passos) e passos/textos de mover e redimensionar nos tours da ficha e da campanha (versões mantidas: quem já viu o tour recebe só a dica). | Feito | — |
| Conteúdo D&D (back e front juntos): é o que falta antes do deploy | Mergeado (prompts 1 a 10b); ver "Andamento do Conteúdo D&D" | #35 |
| Deploy e polimento (Fase 4) | Em andamento: etapa 1 (repositório) em revisão; ver "Andamento do deploy" | — |

## Andamento do Conteúdo D&D — 08/12/2026

Especificação, glossário e decisões em `docs/conteudo-dnd/`. Os JSONs do seed são gerados prontos fora do repositório (opção B) e entregues em lotes; o Claude Code monta a infra, valida e carrega. Uma branch (`feature/conteudo-dnd`) e um PR só, no fim do módulo.

| Prompt | Status |
| --- | --- |
| 1. Infra do seed (back): tabela `system_content`, configuração `ConteudoDnd` (Carregar, Pasta), leitor de `api/seed/dnd/{2024,legacy}`, validador da seção 8, carga idempotente na subida (advisory lock, regra de versão, nunca apaga), JSON Schemas de documentação, seed na imagem Docker. Lote 1 (referência 2024, 13 arquivos, 145 registros) carregado. | Feito |
| 2. Carga dos lotes 2 a 11 (back): seed completo da opção B, 1.825 registros 2024 e 42 Legacy (só os exclusivos). Validador com as contagens fechadas (equipamento 239, monstros 330, Legacy pela tabela da opção B), referências do Legacy que caem no 2024 quando não existem no Legacy, `key` de característica única por dono e as categorias de arma `martialLight`/`martialFinesseOrLight`. Relatórios dos lotes em `docs/conteudo-dnd/relatorios/`. | Feito |
| 3. API de catálogo (back): `GET /api/systems/{systemSlug}/content` (listagem leve, sem paginação, busca sem acento com `unaccent`, filtros por tipo), `GET .../content/{type}/{origin}/{slug}` (registro completo) e `POST .../content/batch` (até 500 refs), para qualquer usuário autenticado, com ETag e 304. | Feito |
| 4. Ficha v2 (front): o `data` do D&D 2024 na versão 2 (escolhas com `ref` opcional ao catálogo, bloco `manual`, ajustes), cálculos provisórios sem o catálogo (atributo = base + aumentos, PV máximo pelos PV por nível, CA e iniciativa pela DES), cards adaptados, inventário com equipado/sintonizado (máx. 3), "Editar personagem" e "Nova ficha" com uma classe. Sem migração: fichas v1 apagadas no banco local; o SQL para produção está no `api/README.md`. | Feito |
| 5. Motor base (front): cliente do catálogo (`lib/api/conteudo.ts`, listagem, registro e lote com cache só em memória) e o motor puro em `web/src/features/fichas/sistemas/dnd2024/motor/`, que calcula da ficha v2 com o catálogo atributos, proficiências, salvaguardas, perícias, passivas, PV máximo, CA (todas as fórmulas, vale a maior), iniciativa, deslocamento, tamanho, sentidos, defesas, CD e ataque de magia e carga, com a origem de cada número na dica (i) e os efeitos com `when` como lembrete; aviso de armadura sem treino; rolagens (ficha, bandeja e pedido do mestre) com os mesmos números; `baseRef` opcional no item do inventário. | Feito |
| 6. Criação passo a passo (front): assistente de 7 passos no "Nova ficha" (Classe, Antecedente, Espécie, Atributos, Equipamento, Magias, Detalhes e o resumo com os números do motor), sempre nível 1, lendo o catálogo; grava a ficha v2 com `ref`, `choices` (inclusive das características de nível 1 e dos talentos), `feats`, aumentos do antecedente, idiomas, inventário com armadura/escudo/armas equipados e magias (grimório do Mago em `spellbook`). Arranjo padrão com a sugestão da classe, compra de 27 pontos ou 4d6 rolado uma vez pelo servidor. Estado só na memória, com aviso ao sair; "Criar ficha livre" mantém o formulário simples. Motor: opção escolhida de característica (Ordem Divina etc.), Habilidoso e valor `{ ability, min }`. | Feito |
| 7. Catálogo na ficha (front): botão "Do catálogo" (um modal só, com busca, filtros da API, Legacy com selo e filtro, detalhe em markdown com `react-markdown` + `remark-gfm` sob demanda) no Inventário (equipamento e item mágico), Magias, Características (característica e talento) e Companheiros (criatura); registro com `ref` lê nome, peso, nível, concentração, dano e descrição do catálogo, com "não encontrado no catálogo" quando a ref sumiu; talento com pré-requisito não cumprido avisa sem bloquear; item repetido soma na quantidade (o que exige sintonização vira linha nova); "Editar personagem" com seletores de espécie, subespécie, antecedente, classe e subclasse, que só gravam as `ref` e pedem confirmação antes de apagar as escolhas do dono trocado; motor aplica as características adicionadas e coleta as refs de magias, características e companheiros; página `/creditos` com o texto da seção 11. Na API, filtro `class` em `feature` (classe dona). | Feito |
| 8. Subir de nível e multiclasse (front): botão "Subir de nível" no cabeçalho (só o dono, só com a classe do catálogo, desativado no 20) com assistente de um nível (classe atual ou nova com aviso de pré-requisito, XP só como sugestão, PV fixo ou rolado pelo servidor, características e escolhas do nível, subclasse, Aumento no Valor de Atributo/talento/Dádiva Épica com aviso de pré-requisito, magias e grimório pela tabela, resumo antes/depois); "Desfazer último nível" pelo registro novo `levelUps`; motor com espaços pela tabela da classe ou da multiclasse, Pacto separado, CD/ataque por magia pela classe de origem, limite de preparadas por classe, recursos com máximo por nível, Ataque Extra sem somar e truques pelo nível total; "Editar personagem" sem o −/+ com classe do catálogo e com o XP; base do item mágico no "Do catálogo" (`baseRef`) e companheiro renomeável. | Feito |
| 9a. Descansos, recursos, ativações e concentração (front): "Descanso curto" (gasta Dados de Vida um por vez, rolando pelo servidor ou pela média) e "Descanso longo" (com confirmação, tudo volta) no cabeçalho; card "Recursos" com contadores de classe, espécie, talento e item (máximo pelo motor, recarga em texto, cargas de item); ativações no card "Ataques e ações" com custo em ordem (recurso, depois espaço de magia ou de Pacto), efeitos no motor enquanto ligadas e desligamento automático por Incapacitado e armadura pesada; "Conjurar" nas magias (e nas concedidas, como a Marca do Caçador) com espaço, Pacto, uso grátis ou ritual; concentração única, ativa no cabeçalho, com a salvaguarda de CON ao sofrer dano e fim por Incapacitado ou 0 PV. | Feito |
| 9b. Condições, exaustão, bônus de ativação, crítico e ajustes (front): efeitos das condições marcadas (e das que incluem) nos d20 e no deslocamento, exaustão (−2 por nível nos d20, −1,5 m por nível, nível 6 avisa a morte), vantagem/desvantagem de condições, ativações, itens e armadura sem treino combinadas com o seletor da bandeja (soma e anula, com a origem na dica e na descrição), falha automática só como aviso, bônus em dados (Bênção) e bônus de ataque e dano das ativações nas fórmulas (por tipo e atributo do ataque, campos novos opcionais `kind` e `ability`), 20 natural como crítico com dano em dobro (dados extras incluídos) e "Tratar como crítico", ataque de magia, e a lista "Ajustes" no cabeçalho. Com isso o prompt 9 fecha. | Feito |
| 10a. Opções da campanha (back e front): coluna JSONB `rule_options` em `campaigns` (`{allowRolledAbilities, allowRolledHp, optionalRules}`, tudo desligado por padrão, migration `AddOpcoesDeRegrasDaCampanha`), `PUT /api/campaigns/{id}/rule-options` (só o mestre), `ruleOptions` no detalhe da campanha e o evento `RuleOptionsChanged`. No front, "Regras da mesa" em Configurações (dois interruptores); o passo Atributos só oferece "Rolagem 4d6" e o passo PV do subir de nível só oferece "Rolar" com a opção ligada (também nos NPCs), e uma opção desligada no meio do assistente o ajusta. O servidor não impõe a opção. | Feito |
| 10b. Crítico na bandeja, docs finais e PR (front e docs): as rolagens "Da ficha" da bandeja passam pelo mesmo caminho da ficha (20 natural marca o crítico do ataque, 1 natural avisa o erro automático e o dano seguinte rola os dados em dobro, voltando ao normal ao rolar o dano ou outro ataque); o pedido de teste do mestre só pede teste (atributo, perícia, salvaguarda, iniciativa), então não tem dano nem crítico. `docs/conteudo-dnd/limites-do-motor.md` com o que o motor não automatiza; docs conferidos. | Feito |

## Andamento do Call of Cthulhu — 11/12/2026

Segundo sistema da plataforma, 7ª edição. Especificação viva, formatos, decisões e roteiro de conferência em `docs/call-of-cthulhu/especificacao.md`; o planejamento dos passos fica fora do repositório. Branch `feature/call-of-cthulhu` (saiu da `main` em 09/12/2026), mergeada na `main` pelo PR #51. **Concluído.**

| Passo | Status |
| --- | --- |
| 0. Branch, sistema `coc` ativo, especificação | Feito |
| 1. Ficha e motor (características, derivados, perícias, Crédito, Mythos, antecedentes, finanças, época da campanha) | Feito |
| 2. Rolagens d100 (dados de bônus e de penalidade no sorteador, níveis de sucesso gravados pelo servidor, forçar, gastar Sorte, oposto, combinado, pedido com dificuldade) | Feito |
| 3. Criação passo a passo (características roladas no servidor, idade, 30 ocupações, pontos, história) | Feito |
| 4. Tema próprio removido (visual padrão do site); Sanidade e saúde | Feito |
| 5. Combate e magia (armas da Tabela XVII, feitiços com resumo nosso, pedido de combate na bandeja) | Feito |
| 6. Fase de desenvolvimento, regras da mesa do CoC e ficha simplificada de NPC/criatura | Feito |
| 7. Tour próprio da ficha (`character_coc`), celular revisado, aviso da Política de Material de Fã da Chaosium em `/creditos`, docs finais | Feito |

Fora: perseguições, Pulp Cthulhu, catálogo de criaturas, tomos do Mythos, rajadas.

## Andamento do Fabula Ultima — 15/12/2026

Terceiro sistema da plataforma: livro básico + os três Atlas (High, Techno e Natural Fantasy), com as fontes na edição brasileira (Jambô). Termos do jogo em inglês, interface em português; licença Fabula Ultima Third-Party Tabletop License 1.0. Especificação viva, decisões, formato proposto do `data` e roteiro de passos em `docs/fabula-ultima/especificacao.md`; relatórios em `docs/fabula-ultima/passos/`. Branch `feature/fabula-ultima` (saiu da `main` em 15/12/2026); o PR vai para a `main` só no fim do sistema.

| Passo | Status |
| --- | --- |
| 0. Branch, sistema `fu` ativo (migration `FabulaUltimaAtivo`), ficha placeholder "em construção", especificação | Feito |
| 0b. Especificação conferida com o livro básico (Jambô), veículos, fabricação, bestiário pronto e Clocks compartilhados no roteiro, glossário PT-BR ↔ inglês em `docs/fabula-ultima/glossario.md` | Feito |
| 1 a 20. Roteiro proposto na especificação (a confirmar pelo Matheus) | A fazer |

## Andamento do deploy (Fase 4) — 08/12/2026

Decisões fixas: front no Cloudflare Pages; API numa VM Oracle (Docker Compose + Caddy + DuckDNS); banco no Supabase (RPGuild-DB, São Paulo, Session pooler); imagem no GHCR (`ghcr.io/matheus-oli/rpguild-api`). Tudo a custo zero. Passo a passo e lista de variáveis em `docs/deploy.md`.

| Etapa | Status | PR |
| --- | --- | --- |
| 1. Repositório: Dockerfile e healthcheck da API, `deploy/` (Compose de produção, Caddyfile, `.env.example`, `setup-vm.sh`), proxy do Pages (`web/functions`), URLs relativas no front com proxy do Vite, workflows (CI da API e do front, deploy da API) e `docs/deploy.md` | Em revisão (`feature/deploy-infra` → `develop`) | — |
| 1b. Setup da VM em Oracle Linux: a VM criada é Oracle Linux 9 (VM.Standard.E2.1.Micro, AMD x86_64, 1 OCPU, 1 GB de RAM, São Paulo, usuário `opc`, SELinux em enforcing, firewalld), não Ubuntu. O `setup-vm.sh` passou a detectar a distribuição (apt no Ubuntu/Debian; dnf, Docker CE do repositório RHEL da Docker, firewalld e cronie no Oracle Linux/RHEL/Rocky/AlmaLinux), a swap cai no `dd` quando o `fallocate` não serve (xfs) e o Caddyfile é montado com `:ro,z` | Em revisão (`feature/deploy-oracle-linux` → `develop`) | — |
| 2. Infra: VM, Security List, DuckDNS, `.env`, secrets do GitHub, pacote GHCR público, Cloudflare Pages, primeiro deploy | A fazer (Matheus) | — |

**O que mudou na API por causa do deploy**

- O Pages repassa `/api` e `/hubs` para a VM, então site e API ficam no mesmo endereço: o cookie do refresh token passou a `SameSite=Lax` (era `None`) e o CORS só existe em Development.
- `UseForwardedHeaders` (X-Forwarded-For e X-Forwarded-Proto) confiando no proxy; `UseHttpsRedirection` só em Development (o HTTPS termina no Caddy).
- Migrations na subida com `Database__MigrateOnStartup=true`.
- Hangfire com 2 workers (pool de 10 conexões do Npgsql); memória enxuta para a VM de 1 GB (Server GC desligado, teto do heap em 70% do limite do contêiner).
- Se o WebSocket não passar pela Pages Function, o SignalR cai para SSE e long polling sozinho.

## Nova feature v1: exclusão de conta (02/12/2026)

- A pessoa exclui a própria conta no Perfil (Zona de perigo), com a senha atual e o botão de segurar.
- **Bloqueada para quem é mestre de alguma campanha:** a API responde 409 com as campanhas, e elas precisam ser excluídas antes (não há transferência de campanha).
- **Apaga tudo da pessoa:** ela sai de cada campanha em que joga como numa remoção com fichas e documentos excluídos; somem também convites de sessão, amizades e pedidos, notificações, tours, rolagens, sessões abertas e o avatar. Chega um e-mail "sua conta foi excluída".
- **As atividades das campanhas ficam**, com o nome gravado no snapshot; o autor sai sem `userId`.
- Detalhes no `api/README.md` (Perfil, "Exclusão da conta").

## Nova feature v1: visão geral da campanha — "Onde paramos" e "Atividade recente" (26/11/2026)

Vêm do protótipo (página da campanha, seção Visão geral) e entram na v1. Os detalhes são definidos nos módulos donos dos dados.

- **Onde paramos:** resumo da última sessão jogada (título, data e texto) e o link "Ler o diário da campanha". Detalhes no módulo de Sessões (e no de Documentos, para o diário).
- **Atividade recente:** lista curta do que aconteceu na campanha, só com o que é público (ex.: "Selene publicou 'Anotações da biblioteca'", "Você marcou a Sessão 12 para 29/11"). Detalhes nos módulos de Sessões e Documentos.
- No módulo de Campanhas, a página da campanha já devolve esses campos vazios, seguindo a regra dos campos de outros módulos.

## Nova feature v1: grade de campanhas com ordem do usuário (26/11/2026)

Não está no protótipo; entra na v1 por decisão do Matheus.

- A lista de campanhas (`GET /campaigns`) é uma grade. Por padrão, a mais nova vem primeiro.
- Cada usuário pode reorganizar a grade (arrastar) do jeito que quiser. A ordem é **só dele**: não muda a de mais ninguém.
- A ordem fica salva **na API** (mesma ordem no PC e no celular): `PUT /campaigns/order {campaignIds[]}`.
- Campanha nova (criada ou em que o usuário entrou ao aceitar um convite) aparece **no início** da grade.

## Troca do front: Angular → React (24/11/2026)

- Motivo: usar bibliotecas de componentes do ecossistema React, como o React Bits.
- Base de UI: Tailwind v4 + shadcn/ui (o React Bits instala pelo CLI do shadcn, variante TS + Tailwind). Ícones: Lucide.
- Sai: Angular, PrimeNG, PrimeIcons. Fica igual: TipTap, FullCalendar (versões React), motor de regras D&D em TypeScript no front, SignalR (`@microsoft/signalr`), deploy no Cloudflare Pages.
- Onde o Documento do projeto ainda falar em Angular/PrimeNG, vale esta seção.

## Protótipo: decisões gerais de interface (Home, Agenda, Taberna e todas as telas) (nov/2026)

- **Paleta papiro/papel antigo** (substitui o tema escuro "taverna" e o "carvão neutro"): ver "Identidade visual" abaixo.
- **Home:** o hero usa um GIF de paisagem de fantasia (campina com ruínas).
- **Música de fundo em todo o site** (não só na Home): trilha medieval "A Quiet Night – Medieval Village", tocada por um botão de som no menu. O arquivo de áudio fica **no front** (`/web/public`), servido pelo Cloudflare Pages junto com o site (não vai para o Supabase). No site entram 10 minutos da trilha (Opus, com MP3 de reserva, cerca de 7 MB cada), com fade no fim para o loop; o original tem 2h27.
- **Agenda:** só a visualização **mensal**, no estilo do mês do Google Calendar.
- **Regras para todas as telas:**
  - Bordas arredondadas (nada de canto reto).
  - Botões sempre na mesma cor dos da Home.
  - Menu, rodapé e animações iguais aos da Home (componentes do React Bits).
  - O menu **não** anima ao surgir (continuidade entre páginas).
  - Título só com fade suave (nada de letra por letra).
  - "Nova campanha" é um **modal**, não uma página.
  - O dado do menu gira e volta para o Início ao ser clicado.
- **Textos e recursos genéricos:** o projeto começa com D&D, mas fichas, rolagens e textos não ficam presos ao D&D.
- **Linguagem para leigos:** termos da ficha com dica (tooltip) de fácil acesso; nas magias, "nível de magia" (não "círculo"), com dica explicando que também se chama ciclo ou círculo.

## Ficha do protótipo: o que entrou (26–27/11/2026)

Tudo abaixo está no protótipo (Ficha, Ficha de NPC e Nova ficha). O protótipo não tem versão mobile da ficha; no front, ela ganhou uma (topo fixo e abas, no F1 de Fichas). Cada item indica onde entra: **(base)** no módulo Fichas (base); **(regras)** na automação, com o Conteúdo D&D.

**Estrutura e uso**

- **(base)** Cards numa grade de 12 colunas. No modo "Organizar ficha" o jogador arrasta, redimensiona e recolhe cards; cada card tem tamanho mínimo para não quebrar; botão "Restaurar layout padrão". O layout é de cada usuário.
- **(base)** Valores editáveis no próprio lugar. Lápis no cabeçalho abre "Editar personagem" (nome, espécie, classe, antecedente, nível para cima e para baixo). Botão "← Voltar para a campanha".
- **(base)** Texto de botão que não cabe vai diminuindo a fonte (mínimo 9 px), sem cortar.
- **(base)** Dicas "?" em todos os cards e nos termos principais (CA, proficiência, deslocamento, sintonização, CD de magia, vantagem/desvantagem, descansos, ajustes). Abrem ao passar o mouse, focar ou tocar; fecham ao tocar fora ou com Esc. Texto em linguagem de leigo.
- **(base)** Excluir item e companheiro mostra um aviso com "Desfazer".
- **(base)** Ficha de NPC: o mestre tem fichas dos seus NPCs, iguais à do jogador, com um selo "Ficha de NPC".

**Criação (Nova ficha)**

- **(regras)** Assistente em 7 passos: classe, antecedente, espécie, atributos, equipamento, magias, detalhes; resumo ao lado.
- **(regras)** Mago escolhe 6 magias de nível 1 (grimório) e 3 truques.
- **(base)** Retrato no passo de detalhes, recortado em quadrado.

**Combate, vida e descansos**

- **(regras)** Dados de vida: contador no card de PV. "Descanso curto" abre um popup para gastar dados (dado da classe + CON cada). O descanso longo recupera todos os PV, os espaços de magia, metade dos dados de vida e tira 1 nível de exaustão.
- **(regras)** Concentração: botão "C" nas magias de concentração; só uma ativa por vez (trocar encerra a anterior com aviso). Ao sofrer dano, alerta explícito com a CD (10 ou metade do dano, o que for maior) e o botão "Rolar salvaguarda", que resolve sozinho (manteve/perdeu). Também tem "Rolou na mesa? Manteve / Perdeu". Incapacitado, Inconsciente, Paralisado, Petrificado e Atordoado encerram a concentração. PV em 0 também.
- **(regras)** Crítico: 20 natural num ataque destaca o dano daquela arma; o próximo dano rola o dobro de dados.
- **(regras)** Condições nas rolagens de d20: vantagem/desvantagem automáticas (Envenenado, Amedrontado, Caído, Cego, Impedido, Invisível, Incapacitado), falha automática em salvaguardas de FOR/DES (Atordoado, Paralisado, Inconsciente, Petrificado), exaustão −2 por nível. Vantagem e desvantagem se anulam. O motivo aparece na fórmula.
- **(regras)** Recurso de classe com ativação (exemplo: Marca do Caçador): botão "Conjurar" gasta primeiro o uso grátis e depois um espaço de magia, e ativa a concentração; com a marca ativa, cada arma ganha o botão "+1d6 marca".

**Ajustes manuais**

- **(regras)** Botão "Ajustes" no cabeçalho para bônus que a regra não calcula: item mágico, bênção, regra da casa. Alvos: PV máximo, CA, Iniciativa, Ataque com arma, Dano com arma, Salvaguardas, Perícias, Deslocamento, CD e ataque de magia. Cada ajuste tem valor (±) e origem.
- O ajuste entra direto no número da ficha. Campo com ajuste ganha um ponto dourado; a dica mostra a origem. Editar o campo mexe no valor base.
- O popup também lista, só para leitura, os bônus que vêm de itens.

**Magias**

- **(regras)** Termo: **nível de magia** (ex.: "Magia de nível 1"), com dica avisando que algumas traduções chamam de círculo ou ciclo. Salvaguarda continua "salvaguarda".
- **(regras)** Clique no nome abre o detalhe: conjuração, alcance, componentes, duração, descrição, CD e botões de rolar dano/cura. Texto do SRD 5.2 na versão final.

**Ações, perícias e proficiências**

- **(regras)** "Ataques e ações" com filtro: Todas, Ataque, Ação, Ação bônus, Reação, Outras. Reações incluem Ataque de Oportunidade; magias preparadas aparecem no tipo de ação certo.
- **(regras)** Legenda clara de perícias: "Sem treino · Proficiente +X · Especialista +2X", com uma frase explicando cada um. O mesmo nas salvaguardas.
- **(regras)** Teste com ferramenta: ferramentas em que o personagem é proficiente são clicáveis e rolam d20 + atributo da ferramenta + proficiência (ex.: Ferramentas de ladrão usa DES).

**Inventário e sentidos**

- **(regras)** Sintonização: contador "x/3" e botão "S" nos itens que exigem; limite de 3 com aviso. Bônus do item só vale sintonizado.
- **(base)** Moedas: por padrão aparecem cobre, prata e ouro (PC, PP, PO). Electro e platina são opcionais ("+ Peça de electro", "+ Peça de platina") e podem ser ocultadas.
- **(base)** Sentidos ganhou "Movimento e tamanho": natação, escalada, voo e tamanho, editáveis.

**Quem vê e mexe nas fichas** (decidido em 01/12/2026)

- O mestre **vê** as fichas dos jogadores, mas só o dono edita e exclui.
- NPC é a ficha cujo dono é o mestre: nela, o mestre é o dono.

## Nova feature v1: Bandeja da mesa — rolagens compartilhadas (25/11/2026, regras atualizadas em 26/11/2026)

Entra na v1, dentro do módulo de rolagens. Muda a regra antiga "jogador vê só as rolagens das próprias fichas".

- **Onde fica:** painel lateral (bottom sheet no celular) aberto por um botão flutuante na ficha e na página da campanha. Não é popup, para não tapar a ficha.
- **O que tem dentro:** quem está com a bandeja aberta (avatares), o pote com o dado 3D, o seletor de rolagem e o histórico curto.
- **Como rolar na bandeja:**
  - **Da ficha:** o jogador escolhe a ficha (o mestre vê todas), a categoria (perícias, atributos, salvaguardas, ataques, outros) e o teste. Testes com d20 têm o seletor Normal / Vantagem / Desvantagem.
  - **Dados livres:** d4, d6, d8, d10, d12, d20 e d100 (dois d10), até 12 dados, mais modificador.
- **Quem vê o quê:**
  - Bandeja aberta: toda rolagem (pela ficha ou pela bandeja) anima no pote de todos que estiverem com a bandeja aberta.
  - Bandeja fechada: quem rolou pela ficha vê o dado 3D cair na própria tela e um alerta com o resultado (teste, fórmula, dados e total; destaque para 20 e 1 naturais). A rolagem só entra no histórico da ficha quando o alerta aparece. O painel de rolagens da ficha não abre sozinho.
  - Com a bandeja fechada, a pessoa não vê as rolagens dos outros.
- **Histórico:** a bandeja tem um histórico curto das últimas rolagens da campanha (quem, rolagem, resultado), sem animação, para quem abriu depois.
- **Modo da bandeja (só o mestre muda; todos veem um selo com o modo atual):**
  - `livre`: todos rolam quando quiserem.
  - `so_quando_pedido`: o jogador só rola o teste que o mestre pediu. Na bandeja, o seletor some e aparece um aviso; na ficha, clicar num bônus fora do pedido mostra um aviso e não rola.
  - `pausada`: ninguém rola (cena de narração ou discussão).
  - O mestre sempre pode rolar.
- **Pedido de teste (mestre → jogadores):**
  - O mestre escolhe o teste (perícia, atributo, salvaguarda ou iniciativa), quais jogadores rolam e, se quiser, uma CD que só ele vê.
  - Aparece para todos um card "O mestre pediu: <teste>" com a lista dos chamados (aguardando ou resultado). Quem foi chamado tem o botão de rolar com o próprio bônus; também pode responder pelo bônus certo na ficha.
  - Vale em qualquer modo: o chamado pode rolar aquele teste mesmo com a bandeja em `so_quando_pedido` ou `pausada`.
  - O mestre vê ✓ ou ✗ de cada um contra a CD e pode encerrar o pedido. Quando todos rolam, o pedido fecha sozinho e vira uma linha no histórico ("Pedido · Percepção — Rowan 18 · Muirenn 12 · Selene 7").
  - Só um pedido aberto por vez.
- **Fila no pote:** só uma rolagem anima por vez, com o nome de quem rolou; as outras esperam com o indicador "+N na fila". Se houver mais de 3 na fila, as extras vão direto para o histórico, sem animação.
- **Espera entre rolagens:** cada pessoa espera 4 segundos entre uma rolagem e outra na bandeja (o botão mostra "AGUARDE Xs").
- **O servidor valida as regras da bandeja** (decidido em 01/12/2026): o modo, o pedido de teste e a espera de 4 s são conferidos na API, não só no front. Detalhes no `api/README.md` (Rolagens).
- **Som:** botão no cabeçalho da bandeja para silenciar o som dos dados. Vale para a bandeja e para os dados na tela da ficha; preferência de cada pessoa, salva no navegador.
- **Visibilidade da rolagem** (campo novo em `dice_rolls`):
  - `publica`: padrão, todos veem os valores.
  - `oculta_mestre`: só o mestre pode usar, e só na bandeja (as rolagens feitas pela ficha são sempre públicas). A mesa vê que ele rolou e quantos/quais dados, com os números borrados. Os valores **nunca** são enviados ao front dos jogadores; o servidor manda só os dados sem resultado. Só o mestre recebe o valor real.
  - `secreta`: reservado para sistemas futuros (ex.: esconderijo da furtividade em Ordem 2), definido pela regra do sistema, não pelo jogador. Não existe na v1.
- **Jogador não pode** deixar rolagem privada.
- **Sorteio:** continua no servidor. O servidor envia os valores pelo SignalR e o dado 3D de todos cai no mesmo número.
- **Lib do dado 3D:** troca de `@3d-dice/dice-box` para `@3d-dice/dice-box-threejs`, que aceita resultado predeterminado (`2d20@14,7`). O dice-box original só aceita notação simples e o resultado vem da física. Para rolagem oculta, os jogadores recebem a animação sem os valores reais.
- **Painel do mestre:** continua independente da bandeja, com todas as rolagens da campanha.
- **Fica para depois da v1:** animar no pote só quem está no turno (depende de um módulo de combate) e rolagem livre do jogador só para ele.

## Nova feature v1: inventário com catálogo do livro, item personalizado e item da campanha (26/11/2026)

No protótipo existe só uma amostra (25 itens) para simular. Na Fase 2/3, fazer completo:

- **Do livro (catálogo):** itens do **SRD 5.2** (as regras de 2024 liberadas pela Wizards of the Coast sob licença **CC-BY 4.0**): armas, armaduras, equipamento de aventura, ferramentas e os itens mágicos do SRD. Busca por nome e filtro por categoria. O jogador escolhe a quantidade e onde guardar (Equipamento ou Mochila).
  - Não entra conteúdo do Livro do Jogador que não esteja no SRD (texto protegido por direitos).
  - Cada item com os dados que a automação precisa: peso, preço e, por tipo:
    - **Arma:** dano, tipo de dano, propriedades, alcance, maestria.
    - **Armadura:** categoria, CA base, regra da Destreza (soma / máx. 2 / não soma), Força mínima, desvantagem em Furtividade.
    - **Item mágico:** raridade, sintonização, efeito (inclusive bônus que entram nos números, como +1 na CA).
  - O conteúdo fica no banco, como o resto do conteúdo de regras (módulo Conteúdo D&D).
  - **Crédito obrigatório da licença** visível no site (ex.: na tela de adicionar item e numa página "Sobre/Créditos").
- **Personalizado ("outro"):** nome, categoria (equipamento, arma, armadura, mágico, outro), quantidade, peso e descrição. Se for arma ou armadura, aparecem os mesmos campos de regra do catálogo e o item entra nas contas da ficha (ataques, CA, carga) como um item do livro.
- **Item da campanha (do mestre):** o mestre cria o item uma vez na campanha e entrega a um ou mais jogadores. O item aparece para o jogador (aba "Do mestre" ou direto no inventário) marcado como "dado pelo mestre".
- Cada linha do inventário mostra a origem: livro, personalizado ou mestre.
- Arma equipada aparece em "Ataques e ações" (no protótipo isso já acontece). Armadura e escudo entram no cálculo da CA (no protótipo, ainda não).

## Retenção das rolagens: 7 dias (25/11/2026)

- Toda rolagem (ficha, bandeja, livre do mestre, pública ou oculta) fica salva por **7 dias** e depois é apagada do histórico.
- Vale para todos os históricos: bandeja, histórico da ficha e painel do mestre.
- Ninguém edita nem apaga rolagem na mão; a exclusão é só automática.
- Implementação: job recorrente diário no Hangfire que apaga de `dice_rolls` o que tiver `created_at` com mais de 7 dias.
- Substitui a regra antiga "histórico imutável que não pode ser apagado".

## Ideia para depois da v1: Grid tático (estilo Owlbear Rodeo) (25/11/2026)

Não entra na v1. Fica registrado para depois.

- **Quando implementar, vai completo**, incluindo fog of war.
- **Tokens:** o jogador move só os dele; o mestre move todos.
- **Diferencial sobre o Owlbear:** token vinculado à ficha do RPGuild (HP, CA e condições lidos da ficha e atualizados em tempo real), clique no token abre a ficha, rolagem pelo token sai na bandeja da mesa. No Owlbear isso só existe por extensões, com HP guardado no próprio token ou ponte só de rolagens (Beyond20 + Owl20).
- **Escopo previsto:** upload de mapa, grid quadrado ajustável (tamanho e offset), tokens com snap, zoom/pan, régua, ping, fog of war, tokens ocultos, camadas (mapa, tokens, mestre). Extras possíveis: desenho, áreas de magia (cone, esfera), grid hexagonal, iniciativa.
- **Stack prevista (custo zero):** `react-konva` (Konva.js) no front; SignalR no `CampaignHub` (`TokenMoved`, `MapChanged`, `FogChanged`); tabelas `maps` e `map_tokens` no Postgres.
- **Ponto de atenção (custo):** imagem de mapa é pesada. O Supabase grátis tem 1 GB de armazenamento e 5 GB de egress + 5 GB de egress em cache por mês. Proposta: comprimir para WebP no upload, cachear no navegador e guardar os mapas no disco da VM Oracle, servidos pelo Caddy, fora do Supabase.

## Decisões fixas (resumo)

- Stack: React + Vite + TypeScript, Tailwind + shadcn/ui, React Bits (efeitos), React Router, TanStack Query, Zustand, React Hook Form + Zod, dice-box-threejs · ASP.NET Core .NET 10 · PostgreSQL + EF Core · SignalR · Hangfire · Gmail SMTP · Supabase Storage.
- Hospedagem grátis: Cloudflare Pages (rpguild.pages.dev) + Oracle Always Free (API em rpguild.duckdns.org).
- v1 = só D&D 2024 (+ conteúdo 2014 marcado "Legacy"), automação completa, ficha no layout do D&D Beyond + painel de rolagens + aba Anotações + Extras + bandeja da mesa.
- Rolagem sorteada no servidor; motor de regras só no front.
- Rolagens guardadas por 7 dias e apagadas automaticamente.
- Vantagem/desvantagem: seletor que vale uma rolagem e volta para Normal.
- Monorepo `/web`, `/api`, `/docs`; Git Flow (main, develop, feature/*); Conventional Commits; PR para develop.
- Sem prazo fixo. Custo zero.

## Identidade visual (resumo)

- **Paleta papiro/papel antigo** (substitui o tema escuro `#15100c`/`#211812`/`#f2e7d3`/`#d4a24c` e o "carvão neutro"): fundo em gradiente leve entre `#e7dcd0` e `#c8b89b`; complementares `#315b85`, `#1c3a69`, `#7a1212` e `#b04a2d`; preto onde fizer sentido. Se o `docs/design-system/` ainda estiver com a paleta escura, vale esta.
- Títulos: Cinzel Decorative 700. Texto e ficha: EB Garamond (números com lining/tabular nums). Na ficha, os números grandes usam Cinzel.
- Logo: escudo dourado com d20; arquivos PNG em `docs/design-system/logo/` (não há vetor de verdade ainda).
