# RPGuild — Documento do projeto

Nov 23, 2026 · @Matheus oliveira

## Visão

O RPGuild é um site aberto para grupos de RPG de mesa que junta num lugar só o que hoje fica espalhado: agenda de sessões, campanhas, fichas e documentos. Ele é usado antes, durante e depois das sessões.

- **Problema:** sessões marcadas no WhatsApp/Discord, fichas em PDFs e sites diferentes, lore em Google Docs, rolagens sem histórico.

- **Para quem:** grupos de RPG de mesa que querem centralizar campanhas, agenda, fichas, rolagens e documentos. O site é aberto: qualquer pessoa cria conta e monta a própria mesa.

- **Regra central de visibilidade:** o mestre vê tudo da campanha dele; cada jogador vê o que é seu e os documentos que os outros deixaram públicos ou compartilharam com ele.

- **Custo:** zero. Toda a infraestrutura roda em planos gratuitos.

- **Projeto anterior:** recomeço do RPGuild (antes React + Supabase), refeito do zero com React + .NET.

## Escopo e sistemas

A v1 entrega o produto completo (sem cortes) com um único sistema: **D&D 5e regras de 2024**, como o D&D Beyond usa por padrão. Não há prazo fixo.

| Sistema                                          | Quando | Observação                                          |
|--------------------------------------------------|--------|-----------------------------------------------------|
| D&D 2024 (+ conteúdo 2014 marcado como "Legacy") | v1     | Automação completa; referência de ficha: D&D Beyond |
| Ordem Paranormal 2                               | Depois | Ainda em playtest; referência: ficha do ERPG        |
| Tormenta 20                                      | Depois | Conteúdo protegido, cadastro manual                 |
| Call of Cthulhu                                  | Depois da v1 (7ª edição, dez/2026) | Sem SRD: nomes e números, sem texto do livro; Política de Fã da Chaosium |
| Deadlands                                        | Depois | Conteúdo protegido, cadastro manual                 |

**Conteúdo como dado:** classes, espécies, magias, itens etc. ficam no banco (system_content), carregados por seed a partir de JSON. A base é o SRD 5.2 (2024) e o SRD 5.1 (2014, Legacy), ambos sob CC-BY-4.0, com atribuição no site. O que estiver só no livro é adicionado ao JSON quando a mesa precisar. Não há tela de admin na v1.

**Fora da v1:** modalidade presencial/online de sessão (descartada por enquanto), tela de admin de conteúdo, diagramas UML.

## Requisitos

### Funcionais

- **Conta:** cadastro (nome, nick único, e-mail, senha), login, recuperação de senha por e-mail, perfil (nome, nick, foto, e-mail, senha) e exclusão da conta (bloqueada para quem é mestre de alguma campanha).

- **Taberna:** amizades por e-mail ou nick; só amigos podem ser convidados para campanhas.

- **Campanhas:** quem cria é o mestre; sistema, nome, descrição, capa e banner; convites com aceite no card; configurações; saída e remoção de player.

- **Fichas:** várias por jogador; criação passo a passo; automação completa; tempo real; mestre cria fichas livres (NPCs).

- **Rolagens:** feitas pela ficha, sorteadas no servidor, histórico imutável; painel do mestre; rolagem livre do mestre.

- **Agenda:** calendário estilo Google Calendar; convite por sessão; resposta vou / não vou / talvez + motivo; aviso de conflito.

- **Documentos:** pastas aninhadas, editor de texto rico, privado ou público; anotações dentro da ficha.

- **Notificações:** sininho no menu e e-mail, conforme a matriz de notificações; lembretes 24h e 1h antes da sessão.

### Não funcionais

- Responsivo, pensado para celular (usado na mesa).

- Tempo real em fichas, rolagens e notificações (SignalR).

- Custo zero de hospedagem.

- Sistemas como módulos sobre um núcleo comum; conteúdo de regras no banco.

- Motor de regras só no front; o servidor confia no estado da ficha, mas sorteia os dados.

- Login com e-mail e senha (sem login social).

## Regras de negócio

### Campanha

- Quem cria a campanha é o mestre (owner_id); não existe campo separado de mestre.

- Só amigos podem ser convidados pelo nome. Quem não é amigo entra pelo link de convite. Os convites da criação só disparam depois que a campanha é criada.

- O convite (e-mail ou link) leva ao card do convite; nada é aceito automaticamente. Só o usuário convidado e logado vê aceitar/recusar.

- Link de convite (22/12/2026): o mestre gera o da campanha e qualquer pessoa gera o de amizade. Quem abre precisa ter conta, confirma e entra na hora, sem aprovação. Vale 7 dias, sem limite de usos; dá para trocar ou desativar.

- Exclusão da campanha: digitar o nome da campanha e dar OK, depois digitar "desejo excluir a campanha" e dar OK.

### Fichas

- Fichas são sempre privadas: só o dono e o mestre acessam. Não há compartilhamento.

- O mestre só vê as fichas dos jogadores; só o dono edita e exclui.

- O jogador pode ter várias fichas na campanha. As fichas do mestre são as de NPC (não há tipo: NPC é a ficha cujo dono é o mestre).

- Edição simultânea: vale a última alteração de cada campo (PATCH com JSON Merge Patch).

- Exclusão pelo dono, com dupla confirmação: nome da ficha + "desejo excluir a ficha".

- O layout do "Organizar ficha" é de cada usuário, em cada ficha (dono e mestre têm o seu).

### Documentos

- Cada usuário tem as próprias pastas dentro da campanha, com no máximo 2 níveis: a pasta fica na raiz ou dentro de uma pasta da raiz. Pastas e documentos do mesmo nível seguem uma ordem manual.

- Documento privado ou público. No privado, o dono escolhe quais jogadores também veem (só leitura); o mestre sempre vê. Jogador vê os seus, os públicos dos outros e os compartilhados com ele (não as pastas deles). Mestre vê tudo, mas só vê: quem cria, edita, move e exclui é o dono.

- O mestre pode marcar um documento público dele como diário da campanha (um por campanha): é o link "Ler o diário da campanha".

- Anotações da ficha ficam na própria ficha e seguem a visibilidade dela.

### Rolagens

- Os dados são sorteados no servidor. O histórico é corrido (horário, ficha, rolagem, resultado) e ninguém edita nem apaga; as rolagens ficam 7 dias e depois são apagadas automaticamente.

- Cada um vê o histórico das próprias fichas; o mestre vê todas no painel. Na bandeja da mesa, quem está com ela aberta vê as rolagens de todos (a oculta do mestre, sem os valores).

- Vantagem/desvantagem: seletor que vale para uma rolagem e volta sozinho para Normal.

- **O servidor valida as regras da bandeja:** o modo (livre, só quando pedido, pausada), o pedido de teste (quem foi chamado, se já rolou, se é o teste pedido) e a espera de 4 s entre as rolagens de bandeja. O front só reflete o que a API responde.

### Agenda

- Só o mestre marca, edita e cancela sessões, escolhendo quais jogadores da campanha convidar.

- A sessão só aparece na agenda de quem foi convidado (e do mestre). O link funciona como o do convite de campanha.

- Resposta: vou / não vou / talvez, com motivo opcional.

- Lembretes 24h e 1h antes, só para quem respondeu vou ou talvez.

- Horários em conflito geram aviso. Sessão passada vira histórico.

### Taberna

- Solicitação de amizade por e-mail ou nick. Remover amigo pede confirmação; quem foi removido não recebe nada.

### Saída de player

- O player pede remoção, com mensagem opcional (aparece nas configurações do mestre), ou o mestre remove direto. Enquanto o pedido está pendente, o player continua na campanha; ele pode cancelar o pedido, e o mestre pode recusar com um motivo opcional (o player é avisado, com o motivo).

- Ao aprovar, o mestre decide, item a item: cada ficha vira dele (NPC) ou é excluída; os documentos são integrados (pasta "Documentos - ex player {nick}", privados) ou excluídos.

- Fechar o fluxo no meio = nada é salvo, o player continua e a solicitação fica pendente.

- Concluir = uma transação única: decisões aplicadas, membro removido, removido dos convites de sessões futuras, player notificado. Só o mestre conclui; com pedido pendente, ele fica aprovado.

## Perfis e user stories

Quatro perfis: **Visitante** (não logado), **Usuário** (logado), **Mestre** (criou a campanha) e **Jogador** (convidado). Uma pessoa pode ser mestre numa campanha e jogador em outra.

| ID   | Área         | Story                                                                                            |
|------|--------------|--------------------------------------------------------------------------------------------------|
| US01 | Conta        | Como visitante, quero me cadastrar com nome, nick, e-mail e senha                                |
| US02 | Conta        | Como visitante, quero fazer login                                                                |
| US03 | Conta        | Como visitante, quero recuperar minha senha por e-mail                                           |
| US04 | Conta        | Como usuário, quero editar meu perfil (nome, nick, foto, e-mail, senha)                          |
| US05 | Taberna      | Como usuário, quero enviar, aceitar, recusar e cancelar solicitações de amizade e remover amigos |
| US06 | Campanha     | Como usuário, quero criar uma campanha escolhendo o sistema, tornando-me o mestre                |
| US07 | Campanha     | Como mestre, quero convidar amigos para a campanha                                               |
| US08 | Campanha     | Como usuário, quero abrir o convite (e-mail ou link), ver o card e aceitar ou recusar            |
| US09 | Campanha     | Como usuário, quero ver as campanhas em que participo                                            |
| US10 | Campanha     | Como mestre, quero editar ou excluir a campanha e remover jogadores                              |
| US11 | Campanha     | Como jogador, quero solicitar minha remoção com uma mensagem                                     |
| US12 | Fichas       | Como jogador, quero criar uma ou mais fichas no passo a passo                                    |
| US13 | Fichas       | Como jogador, quero editar minha ficha durante a sessão                                          |
| US14 | Fichas       | Como mestre, quero criar fichas livremente (NPCs, inimigos)                                      |
| US15 | Fichas       | Como mestre, quero ver e editar qualquer ficha em tempo real                                     |
| US16 | Rolagens     | Como jogador, quero rolar pela ficha e ver o histórico dela                                      |
| US17 | Rolagens     | Como mestre, quero ver todas as rolagens da campanha num painel                                  |
| US18 | Rolagens     | Como mestre, quero fazer rolagens livres sem ficha                                               |
| US19 | Agenda       | Como mestre, quero marcar, editar e cancelar sessões e escolher convidados                       |
| US20 | Agenda       | Como jogador, quero responder ao convite da sessão (vou, não vou, talvez + motivo)               |
| US21 | Agenda       | Como usuário, quero ver numa agenda as sessões para as quais fui convidado                       |
| US22 | Agenda       | Como usuário, quero ser avisado de conflito de horário                                           |
| US23 | Agenda       | Como jogador, quero receber lembretes 24h e 1h antes da sessão                                   |
| US24 | Documentos   | Como usuário, quero criar documentos e pastas, privados ou públicos                              |
| US25 | Documentos   | Como mestre, quero ver os documentos de todos os jogadores                                       |
| US26 | Notificações | Como usuário, quero ver minhas notificações no sininho                                           |

## Mapa de telas

O menu tem Home, Campanhas, Taberna e Agenda, mais o sininho e o avatar redondo (perfil) à direita. Home e Perfil abrem sem login; Campanhas, Taberna e Agenda mostram um empty state "necessário login".

- **Login, Cadastro, Esqueci / Redefinir senha** — telas públicas.

- **Home** (sem login) — menu, hero e seções institucionais (texto + imagem) para cada funcionalidade, cada uma com CTA. Logado, o CTA leva à aba; deslogado, leva ao login e depois redireciona para a aba escolhida.

- **Perfil** (avatar no menu) — edição de nome, nick, foto, e-mail e senha. Sem login: empty state "necessário cadastro".

- **Sininho** — lista de notificações com contador de não lidas.

- **Taberna** — título com botão "Enviar solicitação" (e-mail ou nick); abaixo, pendentes (recebidas e enviadas); abaixo, lista de amigos com "Remover" (confirmação + alert de sucesso).

- **Agenda** — calendário estilo Google Calendar com as sessões em que o usuário é mestre ou convidado. Mestre marca sessões e edita tudo; jogador edita só a própria resposta (vou / não vou / talvez + motivo). Convites de sessão aparecem aqui.

- **Campanhas** — selecionar uma campanha existente ou criar nova (sistema, nome, descrição, capa, banner, convidados com adicionar/remover antes de criar).

- **Card do convite** (/convites/{id}) — dados da campanha; aceitar/recusar só para o convidado logado.

- **Link de convite** (/convite/{codigo}) — quem convida e, na campanha, os dados dela; um botão para virar amigo ou entrar. Sem login, pede para entrar ou criar conta e volta.

- **Página da campanha**, de cima para baixo:

  1.  Hero com o banner e o nome da campanha sobreposto

  2.  Jogadores + "Convidar" (só mestre)

  3.  Visão geral / descrição

  4.  Próximas sessões (link para a agenda)

  5.  Fichas (mestre vê todas; jogador só as dele) + "Nova ficha"

  6.  Documentos: "Meus documentos" e, para o mestre, "Documentos dos players"; criar pasta ou documento em qualquer nível

  7.  Toggle Rolagens / Minhas rolagens (só mestre)

  8.  Configurações (só mestre): editar dados, players com remover, solicitações de saída, excluir campanha

  9.  Solicitar remoção (só jogador)

- **Ficha D&D** — detalhada na seção seguinte.

- **Editor de documento** — texto rico (TipTap), visibilidade, pasta.

## Ficha D&D 2024

A ficha segue o layout do D&D Beyond, com dois acréscimos: o painel de rolagens no canto e a aba Anotações. O motor de regras roda em TypeScript no front e recalcula tudo na hora.

**Criação (passo a passo):**

1.  Classe

2.  Antecedente (aumentos de atributo + talento de origem)

3.  Espécie

4.  Atributos (arranjo padrão, compra de pontos ou rolagem 4d6, esta só se o mestre ligar a opção na campanha)

5.  Equipamento

6.  Magias, se a classe tiver

7.  Detalhes

Subir de nível segue o mesmo modelo, um nível por vez (classe atual ou nova, multiclasse): PV (fixo, ou rolado se o mestre ligar a opção), características novas, subclasse no nível 3, talentos.

**Estrutura:**

- **Cabeçalho:** retrato, nome, espécie, classe, nível; descanso curto e longo (restauram recursos).

- **Faixa do topo:** 6 atributos (modificador + valor), bônus de proficiência, deslocamento, inspiração heroica, PV com Curar/Dano, atual/máximo e temporário.

- **Coluna esquerda:** salvaguardas, sentidos (percepção, investigação e intuição passivas, visão no escuro), proficiências e idiomas.

- **Coluna do meio:** 18 perícias (proficiência, atributo, bônus).

- **Coluna direita:** iniciativa, CA, defesas, condições e as abas:

  1.  Ações (filtros: todas, ataque, ação, ação bônus, reação, outras)

  2.  Magias (CD, ataque, espaços em checkbox, incluindo Pacto)

  3.  Inventário (carga, moedas, equipamento, mochila, bolsa de componentes, sintonia)

  4.  Características e traços (classe, espécie, talentos, contadores de uso)

  5.  Antecedente (características e aparência)

  6.  Notas (organizações, aliados, inimigos, história, outros)

  7.  Anotações (texto rico livre)

  8.  Extras (familiares, montarias, companheiros)

**Dados da ficha (versão 2, 05/12/2026):** a ficha guarda as escolhas do jogador (valor base dos atributos e os aumentos com a origem, classes com o PV de cada nível, proficiências extras, ajustes manuais e um bloco `manual` para o que só o catálogo daria), com referência opcional ao catálogo (`{type, slug, origin}`); modificadores, proficiência, salvaguardas, perícias, CA, iniciativa e PV máximo são calculados. Inventário com equipado e sintonizado (máximo 3). Estrutura completa na seção 12.16 da especificação do Conteúdo D&D e no `web/README.md`. As fichas da v1 eram de teste e foram apagadas (sem migração).

**Rolagens:**

- Tudo que tem bônus é clicável: atributos, salvaguardas, perícias, iniciativa, ataque, dano, magias.

- Seletor Normal / Vantagem / Desvantagem que vale para uma rolagem e volta para Normal.

- O front manda a fórmula; a API sorteia, grava e envia em tempo real ao mestre e ao dono da ficha.

- Dado 3D (dice-box) e um painel lateral recolhível no estilo do Game Log do Beyond: card com personagem, teste, dados, fórmula e total.

## Notificações

Cada ação tem um canal fixo: sininho (S), e-mail (E), os dois (SE) ou nada (N). Um serviço central na API decide o canal pelo tipo.

| \#  | Ação                                        | Quem recebe                          | Canal |
|-----|---------------------------------------------|--------------------------------------|-------|
| 1   | Cadastro concluído (boas-vindas)            | o próprio usuário                    | SE    |
| 2   | Pedido de redefinição de senha              | o próprio usuário                    | E     |
| 3   | Senha alterada                              | o próprio usuário                    | E     |
| 4   | E-mail alterado                             | o próprio usuário                    | E     |
| —   | Conta excluída                              | o endereço que a conta tinha         | E     |
| 5   | Recebeu solicitação de amizade              | destinatário                         | SE    |
| 6   | Solicitação de amizade aceita               | quem enviou                          | S     |
| 7   | Solicitação de amizade recusada             | quem enviou                          | S     |
| 8   | Removido da lista de amigos                 | ninguém (só alert para quem removeu) | N     |
| 9   | Recebeu convite de campanha                 | convidado                            | SE    |
| 10  | Convite de campanha aceito                  | mestre                               | S     |
| 11  | Convite de campanha recusado                | mestre                               | S     |
| 12  | Convite cancelado pelo mestre               | convidado                            | S     |
| 13  | Novo jogador entrou na campanha             | outros players                       | SE    |
| 14  | Player solicitou remoção                    | mestre                               | SE    |
| 15  | Solicitação de remoção aprovada ou recusada | player                               | SE    |
| 16  | Removido da campanha pelo mestre            | player                               | SE    |
| 17  | Campanha editada                            | players                              | S     |
| 18  | Campanha excluída                           | players                              | SE    |
| 19  | Convidado para uma sessão                   | convidado                            | SE    |
| 20  | Sessão alterada                             | convidados                           | SE    |
| 21  | Sessão cancelada                            | convidados                           | SE    |
| 22  | Removido de uma sessão                      | removido                             | SE    |
| 23  | Player respondeu à sessão                   | mestre                               | SE    |
| 24  | Lembrete 24h antes                          | quem respondeu vou/talvez            | E     |
| 25  | Lembrete 1h antes                           | quem respondeu vou/talvez            | E     |
| 26  | Conflito de horário entre sessões           | o próprio usuário                    | S     |
| 28  | Novo documento público                      | membros                              | S     |
| 29  | Documento público editado                   | membros                              | S     |
| 30  | Player fez uma rolagem                      | mestre (já vê no painel)             | N     |

## Modelo de dados

PostgreSQL com núcleo relacional; o que muda por sistema fica em JSONB (characters.dados, system_content.dados). Ser mestre = campaigns.owner_id. As tabelas do Identity e do Hangfire são criadas pelas bibliotecas.

| Tabela                  | Campos principais                                                                                                                                            | Observações                    |
|-------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------|
| users                   | id, nome, nick (único), email (único), senha_hash, avatar_path, cor_do_dado, cor_da_bandeja, created_at, updated_at                                                                       | ASP.NET Identity               |
| refresh_tokens          | id, user_id, token_hash, expires_at, revoked_at                                                                                                              | Refresh em cookie HttpOnly     |
| user_tours              | user_id, tour (character, campaign_gm, campaign_player, schedule), versao, visto_em                                                                           | PK composta; versão nunca diminui |
| friendships             | id, requester_id, addressee_id, status (pending, accepted, declined), created_at, responded_at                                                                | Remover amigo apaga a linha    |
| game_systems            | id, slug (dnd2024, ordem2, t20, coc, deadlands), nome, ativo                                                                                                 | Só dnd2024 ativo na v1         |
| system_content          | id, system_id, tipo (type do seed: spell, condition, magicItem, monster…), slug, nome, origem (2024, legacy), dados JSONB (o `data` do seed), versao | Único (system_id, tipo, slug, origem); preenchida pelo seed na subida da API |
| campaigns               | id, owner_id, system_id, nome, descricao, capa_path, banner_path, modo_bandeja (free, only_on_request, paused), rule_options (JSONB: allowRolledAbilities, allowRolledHp, optionalRules, allowHiddenRolls), created_at, updated_at                   | owner = mestre                 |
| campaign_members        | campaign_id, user_id, joined_at                                                                                                                              | Só jogadores; PK composta      |
| campaign_avatars        | campaign_id, user_id, path                                                                                                                                   | Foto de perfil só daquela campanha (mestre ou jogador); PK composta; sem linha, vale a do perfil |
| campaign_user_order     | user_id, campaign_id, posicao                                                                                                                                | Grade de cada usuário; PK composta |
| campaign_invites        | id, campaign_id, invited_by, user_id, status (pending, accepted, declined, canceled), created_at, responded_at                                               | Só amigos                      |
| campaign_leave_requests | id, campaign_id, user_id, mensagem (opcional), status (pending, approved, declined, canceled), motivo_recusa (opcional), created_at, responded_at              | Um pendente por player e campanha |
| characters              | id, campaign_id, owner_id, nome, retrato_path, dados JSONB, anotacoes JSONB, created_at, updated_at                                                          | Sempre privada (dono + mestre) |
| character_layouts       | user_id, character_id, layout JSONB, updated_at                                                                                                              | PK composta; layout de cada usuário |
| dice_rolls              | id, campaign_id, user_id, character_id (null = rolagem livre), personagem_nome, origem (character, tray), descricao, formula, formula_final, modo (normal, advantage, disadvantage), visibilidade (public, gm_hidden, hidden, gm_blind), teste JSONB, pedido_id, resultados JSONB, total, created_at, revelada_em | Imutável (só a revelação muda); apagada depois de 7 dias |
| roll_requests           | id, campaign_id, criado_por, teste JSONB (type, key, label), cd (opcional), status (open, closed), created_at, encerrado_em                            | Um aberto por campanha (único parcial); 7 dias |
| roll_request_targets    | request_id, user_id, roll_id (null enquanto não rolou)                                                                                                       | PK composta; os chamados do pedido |
| game_sessions           | id, campaign_id, titulo, descricao (recado do mestre), resumo (Onde paramos), inicio (timestamptz, UTC), duracao_min (30 a 720), status (scheduled, canceled), created_at, updated_at | Cancelada continua no banco    |
| session_invites         | session_id, user_id, status (pending, going, not_going, maybe), motivo, invited_at, responded_at                                                               | PK composta; mestre não entra  |
| session_reminders       | id, session_id, tipo (24h, 1h), job_id, enviar_em, enviado_em                                                                                                | Único (sessão, tipo) não enviado |
| campaign_activities     | id, campaign_id, user_id (quem fez), tipo, dados JSONB (snapshot de nomes e valores), created_at                                                             | Atividade recente (pública)    |
| folders                 | id, campaign_id, owner_id, parent_id (null = raiz), nome, posicao, created_at, updated_at                                                                    | Pastas por usuário; 2 níveis   |
| documents               | id, campaign_id, owner_id, folder_id, titulo, conteudo JSONB, visibilidade (private, public), visivel_para, posicao, publicado_em, aviso_edicao_em, diario, created_at, updated_at | Um diário por campanha (único parcial) |
| notifications           | id, user_id, tipo, dados JSONB, lida_em, created_at                                                                                                          | Sininho                        |

**Mudanças desde a primeira versão:** entrou nick e amizades; game_sessions ganhou resumo; entraram campaign_activities (atividade recente) e o único parcial de session_reminders; convite de campanha passou a ser por usuário (sem token de link); session_attendance virou session_invites com motivo; capa e banner separados; fichas sem visibilidade e com anotações; pastas, saídas e notificações adicionadas; conteúdo ganhou origem 2024/Legacy, e system_content passou a ter índice único e versão (o seed só atualiza quando a versão sobe); rolagens ganharam origem, fórmula final, visibilidade, teste e pedido, e entraram o pedido de teste (roll_requests, roll_request_targets) e o modo da bandeja na campanha.

## Arquitetura e stack

Tudo roda em planos gratuitos: o front no Cloudflare Pages e API, banco e jobs numa VM Always Free da Oracle, atrás do Caddy com HTTPS.

![arquitetura e deploy · custo zero](media/arquitetura.png)

arquitetura e deploy · custo zero

O front fala com a API por REST e WebSocket (SignalR). As imagens sobem direto do navegador para o Supabase Storage com uma URL assinada pela API.

| Camada       | Escolha                                                                                                |
|--------------|--------------------------------------------------------------------------------------------------------|
| Front        | React + Vite + TypeScript, Tailwind + shadcn/ui, React Bits, TipTap, dice-box, FullCalendar; motor de regras D&D em TypeScript |
| Back         | ASP.NET Core Web API (.NET 10), monólito modular em camadas (Api, Application, Domain, Infrastructure) |
| Banco        | PostgreSQL + EF Core                                                                                   |
| Autenticação | ASP.NET Identity, JWT curto + refresh token em cookie HttpOnly                                         |
| Tempo real   | SignalR: CampaignHub (grupo por campanha) e NotificationHub (por usuário)                              |
| Agendamento  | Hangfire (lembretes 24h e 1h)                                                                          |
| E-mail       | Gmail SMTP com senha de app (MailKit)                                                                  |
| Imagens      | Supabase Storage (plano grátis)                                                                        |
| Hospedagem   | Oracle Cloud Always Free (VM ARM, Docker Compose) + Cloudflare Pages                                   |
| Domínios     | rpguild.pages.dev (front) e rpguild.duckdns.org (API)                                                  |
| CI/CD        | GitHub Actions: build e testes em PR; front no Pages; API em imagem arm64 no GHCR com deploy por SSH   |
| Repositório  | Monorepo /web, /api, /docs                                                                             |

**Decisões e trade-offs:**

- O motor de regras fica só no front. O servidor confia no estado da ficha, mas sorteia os dados, então o resultado do dado é sempre honesto.

- O DuckDNS substitui um domínio pago: o HTTPS exige um nome, e um .dev próprio custaria cerca de US\$ 12 por ano.

- A VM da Oracle é ARM64, então as imagens Docker são buildadas para arm64.

## Endpoints da API

Prefixo /api, JWT no header, JSON, erros em ProblemDetails, listas paginadas por cursor, Swagger em /swagger. Autorização por policies (mestre, membro, dono).

**Idioma do contrato:** campos e parâmetros de query em camelCase, em inglês; valores fixos em snake_case (`going`, `gm_hidden`); mestre é `gm`; `title`/`detail` dos erros em PT-BR, e as extensões (`code`...) em inglês. O banco e o código C# continuam em português. Lista completa no [glossário](glossario-api.md).

**Auth**

```
POST /auth/register {name, nick, email, password}
POST /auth/login → access token + refresh (cookie HttpOnly)
POST /auth/refresh
POST /auth/logout
GET /auth/nick-available?nick= → {available} (anônimo)
POST /auth/forgot-password {email} → 204 sempre (não revela se o e-mail tem conta)
POST /auth/reset-password {token, newPassword}
```

**Perfil e uploads**

```
GET /me
PUT /me {name, nick, avatarPath}
PUT /me/preferences {diceColor, trayColor, savedDice?} → {diceColor, trayColor, customDice, savedDice}   (GET /me traz preferences)
PUT /me/email {newEmail, password}
POST /me/email/confirm {token}
PUT /me/password {currentPassword, newPassword}
DELETE /me {password} → 204 · 409 mestre de campanha, com campaigns: [{id, name}]
GET /me/tours → [{tour, version, seenAt}]
PUT /me/tours/{tour} {version}
POST /uploads/sign {type, contentType} → {uploadUrl, path, publicUrl}
```

`type`: `avatar` (path `avatars/{userId}/...`), `cover` e `banner` (path `campaigns/{userId}/...`, porque a campanha ainda não existe na hora do upload) e `portrait` (path `characters/{userId}/...`, o retrato da ficha). Todos aceitam os mesmos `contentType` e o mesmo limite.

**Taberna**

```
GET /friends → [{userId, name, nick, avatarUrl, campaignsInCommon, friendsSince}]
GET /friends/requests (recebidas + enviadas) → {received: [{id, from: {userId, name, nick, avatarUrl}, createdAt}], sent: [{id, to: {userId, name, nick, avatarUrl}, createdAt}]}
POST /friends/requests {emailOrNick}
POST /friends/requests/{id}/accept
POST /friends/requests/{id}/decline
DELETE /friends/requests/{id} (cancelar enviada)
DELETE /friends/{userId}
```

As listas de amigos e de pedidos não são paginadas.

**Campanhas e convites**

```
GET /systems → [{slug, name, isActive}]
GET /campaigns (onde sou mestre ou jogador, na ordem da minha grade) → [card]
POST /campaigns {name, description, coverPath, bannerPath, system, invitees\[\]?} → detalhe (convidados: amigos; tudo ou nada)
PUT /campaigns/order {campaignIds\[\]} (todas as minhas, na ordem da grade)
GET /campaigns/{id} → detalhe
PUT /campaigns/{id} {name, description, coverPath, bannerPath} (só o mestre; o sistema não muda) → detalhe
PUT /campaigns/{id}/rule-options {allowRolledAbilities, allowRolledHp, optionalRules, allowHiddenRolls?} (só o mestre) → detalhe, com `ruleOptions`
DELETE /campaigns/{id} {confirmName, confirmPhrase} (só o mestre)
GET /campaigns/{id}/members → [member]
PUT /campaigns/{id}/members/me/avatar {avatarPath} (a própria foto só nesta campanha; null volta para a do perfil) → member
POST /campaigns/{id}/invites {userIds\[\]} (só amigos; só o mestre) → [{id, invitee, createdAt}]
GET /campaigns/{id}/invites (pendentes; só o mestre) → [{id, invitee: {userId, name, nick, avatarUrl}, createdAt}]
GET /campaign-invites (meus pendentes) → [{id, campaign: {id, name, system, coverUrl}, gm, createdAt}]
GET /campaign-invites/{id} (card; exige login; flag podeResponder)
POST /campaign-invites/{id}/accept
POST /campaign-invites/{id}/decline
DELETE /campaign-invites/{id} (mestre cancela)
GET, POST e DELETE /campaigns/{id}/invite-link (link da campanha; só o mestre) → {link} · {code, createdAt, expiresAt}
GET, POST e DELETE /friends/invite-link (meu link de amizade)
GET /invite-links/{code} (o que quem abre vê; exige login)
GET /invite-links/{code}/preview (sem login; para a prévia do link) → {type, name, campaignName, imageUrl}
POST /invite-links/{code}/accept (vira amigo ou jogador na hora)
```

Quem não é mestre nem jogador da campanha recebe 404; jogador numa ação de mestre recebe 403. Nenhuma resposta tem e-mail.

- **Card:** `{id, name, system: {slug, name}, role: "gm"|"player", coverUrl, gm: {userId, name, nick, avatarUrl}, players: [{userId, name, nick, avatarUrl}], nextSession: {id, title, start, end} | null}`.
- **Detalhe:** os campos do card, mais `description`, `bannerUrl`, `createdAt`, `stats: {sessionsPlayed, hoursPlayed, documents}`, `lastSession: {sessionId, title, start, summary} | null` e `recentActivity: [{id, type, author: {userId, name, nick, avatarUrl}, data, createdAt}]` (as 10 últimas). `myLeaveRequest: {id, message, createdAt} | null` é o pedido de saída pendente de quem pede (sempre null para o mestre). No detalhe, `nextSession` traz também `durationMin`, `responseCounts: {going, maybe, notGoing, pending}` e `invitees: [{userId, name, nick, avatarUrl, status}]`.
- **Membro:** `{userId, name, nick, avatarUrl, role, joinedAt, character, attendance}`. O mestre vem primeiro, com `joinedAt` = criação da campanha e `attendance: null`; nos jogadores, `attendance: {attended, total}` (sessões jogadas em que foi convidado e, dessas, as com "vou"). `character` traz classe, nível e PV.
- **Card do convite:** para o convidado e o mestre, `{id, status, canRespond, campaign: {id, name, description, system, coverUrl, bannerUrl}, gm, members: [gm + players], invitedBy: {name, nick}, invitee: {nick}, createdAt}`; para qualquer outro usuário logado, só `{id, canRespond: false, to: {nick}}`. `canRespond` = é o convidado e o convite está pendente.
- **Convites recusados:** 400 (não amigo, o próprio mestre) ou 409 (já jogador, já pendente), com `invitees: [{userId, reason}]` no ProblemDetails; 400 vence quando há os dois.
- Sessão **jogada** = passada (início + duração <= agora) e não cancelada. `hoursPlayed` é a soma das durações das jogadas, em horas, com 1 casa decimal.
- `stats.documents`, as atividades de documento e o link do diário no `lastSession` vêm com o módulo de Documentos; `character` (classe, nível e PV), com o Conteúdo D&D. Até lá vêm vazios (zero, sem item ou null).

**Saída de player**

```
POST /campaigns/{id}/leave-requests {message?} (player)
GET /campaigns/{id}/leave-requests (mestre: pendentes, do mais antigo para o mais novo)
DELETE /campaigns/{id}/leave-requests/{rid} (o próprio player cancela o pendente)
POST /campaigns/{id}/leave-requests/{rid}/decline {reason?} (mestre)
GET /campaigns/{id}/members/{userId}/removal-preview (mestre; não grava nada)
POST /campaigns/{id}/members/{userId}/removal {characters:\[{id, action: npc|delete}\], documents: transfer|delete} (mestre; o pedido pendente, se houver, fica aprovado)
```

**Fichas e conteúdo**

```
GET /campaigns/{id}/characters (mestre: todas · jogador: as dele) → [{id, name, portraitUrl, owner: {userId, name, nick}, isNpc, updatedAt}]
POST /campaigns/{id}/characters {name, portraitPath?, data?, notes?} → ficha
GET /characters/{id} → ficha
PATCH /characters/{id} (application/merge-patch+json, RFC 7396: {name?, portraitPath?, data?, notes?}; só o dono) → ficha
DELETE /characters/{id} {confirmName, confirmPhrase} (só o dono)
GET /characters/{id}/layout → {layout} (null se nunca salvou)
PUT /characters/{id}/layout {layout}
DELETE /characters/{id}/layout (restaura o layout padrão)
GET /systems/{systemSlug}/content?type=&origin=&q=&level=&school=&class=&kind=&rarity=&cr=&creatureType=&category= → [{type, slug, origin, name, originalName, version, summary, + campos de filtro do tipo}] (sem paginação; ETag)
GET /systems/{systemSlug}/content/{type}/{origin}/{slug} → {type, slug, origin, name, version, data} (ETag)
POST /systems/{systemSlug}/content/batch {refs: [{type, slug, origin}]} (máx. 500) → {items, notFound} (só leitura; ETag)
```

**Rolagens**

```
POST /campaigns/{id}/rolls {characterId?, source: character|tray, description?, formula, mode?, visibility?, check?: {type, key}, rollRequestId?} → 201 rolagem
GET /characters/{id}/rolls?cursor=&limit= (dono e mestre)
GET /campaigns/{id}/rolls/feed?limit= (membros; rolagens e pedidos encerrados)
GET /campaigns/{id}/rolls?cursor=&limit=&characterId=&userId=&free=&search=&date= (mestre: painel)
PUT /campaigns/{id}/tray {mode: free|only_on_request|paused} (mestre) → {mode}
POST /campaigns/{id}/roll-requests {check: {type, key, label}, userIds[], dc?} (mestre) → 201 pedido
POST /campaigns/{id}/roll-requests/{rid}/close (mestre) → 204
GET /campaigns/{id}/roll-requests/current (membros) → pedido aberto | null
```

- **Rolagem:** `{id, campaignId, author, character: {id, name} | null, source, description, formula, finalFormula, mode, visibility, check, results, total, createdAt}`. Na oculta, para os jogadores, `results` traz só `[{sides, count}]` e `total` vem null.
- **Pedido:** `{id, check, status, targets: [{userId, name, nick, avatarUrl, roll: {id, total} | null, success?}], dc?, createdAt, closedAt}`; `dc` e `success` só para o mestre.
- Fora do modo livre, o jogador só rola respondendo a um pedido em que foi chamado (409 `tray_paused` ou `not_requested`); o mestre nunca é barrado. Na bandeja, 4 s entre as rolagens de cada pessoa (429 com `Retry-After`). As listas só mostram os últimos 7 dias. Detalhes no `api/README.md`.

**Sessões e agenda**

```
GET /sessions?from=&to= (ISO 8601 com fuso, até 62 dias; só as do usuário, como mestre ou convidado)
GET /campaigns/{id}/sessions?upcoming=true|false (membros; sem as canceladas)
POST /campaigns/{id}/sessions {title, description?, summary?, start, durationMin, invitees\[\]} (mestre) → 201 sessão
GET /sessions/{id} (membros; também a cancelada)
PUT /sessions/{id} {title, description?, summary?, start, durationMin} (mestre) → sessão
PUT /sessions/{id}/invitees {userIds\[\]} (mestre; a nova lista completa) → sessão
POST /sessions/{id}/cancel (mestre) → 204
PATCH /sessions/{id}/invite {status: going|not_going|maybe, reason?} (convidado) → sessão
```

- **Sessão:** `{id, campaign: {id, name}, title, description, summary, start, end, durationMin, status, isPast, gm, isGm, myResponse: {status, reason} | null, canRespond, conflictsWith: [{id, title, campaignName, start, end}], invitees: [{userId, name, nick, avatarUrl, status, reason, respondedAt}], responseCounts: {going, maybe, notGoing, pending}}`.
- `start` exige fuso (Z ou ±hh:mm). Só jogadores da campanha são convidados (400 com `invitees: [{userId, reason}]`). Cancelada ou passada: responder dá 409; cancelada: editar e mudar convidados também.
- Lembretes de 24h e 1h agendados no Hangfire para quem respondeu vou ou talvez na hora do envio; remarcar agenda de novo e cancelar desagenda.

**Documentos**

```
GET /campaigns/{id}/documents/tree
POST /campaigns/{id}/folders {name, parentId?}
PUT /folders/{id} {name}
DELETE /folders/{id}
POST /campaigns/{id}/documents {title, folderId?}
GET /documents/{id}
PUT /documents/{id} {title, content, visibility, folderId?, viewerIds?}
DELETE /documents/{id}
POST /campaigns/{id}/documents/move {item: {type, id}, destination, before}
PUT /documents/{id}/journal {marked}
```

**Notificações**

```
GET /notifications?unread=&cursor=&limit= → {items: [{id, type, data, isRead, createdAt}], nextCursor}
GET /notifications/unread-count
POST /notifications/{id}/read
POST /notifications/read-all
DELETE /notifications/{id}
```

`unread=true` traz só as não lidas. A lista é paginada por cursor: `limit` padrão 20 (máximo 50), e o `cursor` é o `nextCursor` da página anterior.

**Tempo real (SignalR)**

```
/hubs/campaign JoinCampaign(id) · LeaveCampaign(id) · OpenTray(id) · CloseTray(id) · CharacterUpdated · CharacterDeleted · RollCreated · RollRevealed · TrayPresenceChanged · TrayModeChanged · RollRequestChanged · MemberChanged · CampaignUpdated · RuleOptionsChanged · CampaignDeleted · InvitesChanged · SessionChanged · LeaveRequestChanged · DocumentChanged
/hubs/notifications NotificationCreated · UnreadCount · NotificationRead · NotificationsReadAll · NotificationDeleted
```

## Backlog e sprints

O backlog está no Trello, no quadro [RPGuild](https://trello.com/b/qBRH7HXp/rpguild): 74 cards em 11 sprints, em ordem de dependência. Fluxo: puxar o card da lista da sprint para **Fazendo** e depois para **Feito**.

| Sprint                      | Entrega                                                                                    |
|-----------------------------|--------------------------------------------------------------------------------------------|
| S0 · Setup e infra          | Monorepo, solution .NET, React, CI, VM Oracle, DuckDNS + Caddy, deploy da API e do front |
| S1 · Contas e perfil        | Identity + JWT, e-mail SMTP, recuperação de senha, upload, perfil, home, empty states      |
| S2 · Taberna e notificações | Amizades, serviço de notificações, NotificationHub e sininho                               |
| S3 · Campanhas              | CRUD, convites, card do convite, página da campanha, configurações, CampaignHub            |
| S4 · Conteúdo D&D           | SRD 2024 e Legacy em JSON, system_content, seed, endpoints de conteúdo                     |
| S5 · Ficha D&D              | Motor de regras, criação, layout Beyond, abas, descansos, subir de nível, tempo real       |
| S6 · Rolagens               | RNG no servidor, dado 3D, painel, vantagem/desvantagem, painel do mestre                   |
| S7 · Agenda e sessões       | Sessões, Hangfire (lembretes), FullCalendar, convites de sessão, conflito                  |
| S8 · Documentos             | Pastas, TipTap, visibilidade, árvore do mestre                                             |
| S9 · Saída de player        | Solicitação, preview, fluxo do mestre, transação única                                     |
| S10 · Polimento             | Mobile, testes de integração, backup, rate limit, README                                   |

**Próximo passo:** começar a S0 pelo card "Criar monorepo".
