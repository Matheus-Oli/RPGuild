# Call of Cthulhu (7ª edição) no RPGuild

Especificação viva do sistema. Cada passo atualiza a seção dele e a tabela de andamento.
Branch: `feature/call-of-cthulhu` (saiu da `main` em 09/12/2026). Commits a cada avanço; PR só no fim.

## Decisões

| Assunto        | Decisão                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Edição         | 7ª edição, com a tradução em português do livro básico como fonte (nomes de perícias, ocupações e armas).                                           |
| Slug           | `coc` (já existia em `game_systems`, inativo). Ativado na migration `CallOfCthulhuETemaDoSistema`.                                                  |
| Nome na tela   | "Call of Cthulhu".                                                                                                                                  |
| Escopo         | Sistema completo: ficha, motor, rolagens d100, criação, sanidade, saúde, combate, magia, fase de desenvolvimento, regras da mesa, NPCs e criaturas. |
| Fora do escopo | Perseguições, regras do Pulp Cthulhu e qualquer texto copiado do livro.                                                                             |
| Motor          | Igual ao D&D: as contas ficam no front (`web/src/features/fichas/sistemas/coc/`); o servidor só sorteia os dados.                                   |
| Dados          | O sorteador da API ganha o d100 com dados de bônus e de penalidade (passo 2).                                                                       |
| Tema           | Visual próprio (dossiê dos anos 1920) em tudo que é da campanha; cada pessoa pode desligar o dela.                                                  |

## Conteúdo e licença

O Call of Cthulhu não tem conteúdo aberto (não há SRD). Usamos regras, números, nomes e custos, que não
são texto do livro, e nunca copiamos descrições.

- **Perícias:** nome e valor base.
- **Ocupações:** nome, perícias da ocupação, faixa de Crédito e fórmula de pontos.
- **Armas:** lista pronta com nome e números (dano, alcance, ataques por rodada, munição, falha).
- **Magias:** nome, custos (PM, Sanidade, POD), tempo de conjuração e um resumo curto do efeito, escrito com
  palavras próprias.
- Jogador e mestre podem colar qualquer texto nas próprias fichas: isso fica com eles, não no catálogo.
- A página `/creditos` traz o aviso exigido pela Política de Material de Fã da Chaosium (passo 7).

## Tema do sistema

- `web/src/lib/temaDoSistema.ts`: a lista de sistemas com tema e o hook `useTemaDoSistemaNaTela` (no
  `SiteLayout`). Nas rotas `/campanhas/:id/*` ele põe `data-tema-sistema="<slug>"` no `<html>` quando o
  sistema tem tema e a pessoa não o desligou.
- `web/src/styles/temas/coc.css`: troca as variáveis de cor e a letra dos títulos (Special Elite) só em
  `.conteudo-do-site` (o conteúdo da página) e nas janelas presas ao `<body>` (modais, menus suspensos,
  avisos). Menu e rodapé continuam no tema do site. Tem versão clara e escura.
- Interruptor "Usar o visual de Call of Cthulhu", no card APARÊNCIA:
  - mestre: nas Configurações da campanha, abaixo das Regras da mesa;
  - jogador: a engrenagem vira "Configurações", com a Aparência em cima e a saída da campanha embaixo;
  - não aparece em sistema sem tema (o D&D já usa o tema do site).
- API (por pessoa e por campanha, tabela `campaign_preferences`; sem linha = ligado):
  - `GET /api/campaigns/{id}/my-preferences` → `{ useSystemTheme }` (mestre ou jogador; 404 para quem não é da campanha);
  - `PUT /api/campaigns/{id}/my-preferences` com `{ useSystemTheme }` (obrigatório) → as preferências gravadas.

## Ficha (passo 1)

Código em `web/src/features/fichas/sistemas/coc/` (registrado em `sistemas/registro.ts`).

### Formato do `data` (versão 1)

| Chave                               | O que guarda                                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `identity`                          | `occupation`, `age` (ou null), `gender`, `residence`, `birthplace`                                   |
| `characteristics`                   | `str`, `con`, `siz`, `dex`, `app`, `int`, `pow`, `edu` (0 a 999; ficha nova: 50)                     |
| `hp.current`, `magic.current`       | os atuais; null = cheio (o máximo calculado)                                                         |
| `sanity.current`, `sanity.starting` | atual e inicial; null = o POD                                                                        |
| `luck.current`                      | a Sorte (0 a 99)                                                                                     |
| `skills`                            | perícias da ficha padrão por chave: `{ value, improve }`; `value` null = a base                      |
| `otherSkills`                       | especializações e incomuns: `{ id, group, name, base, value, improve }`                              |
| `status`                            | `majorWound`, `unconscious`, `dying`, `temporaryInsanity`, `indefiniteInsanity`, `permanentInsanity` |
| `finances`                          | `cash`, `assets`, `spendingLevel` (texto livre; a tabela da época aparece como sugestão)             |
| `possessions`                       | `{ id, name, notes }`                                                                                |
| `backstory`                         | os dez campos dos antecedentes e `keyConnection` (o campo marcado como conexão-chave)                |

As anotações ficam em `notes.text`, como no D&D.

### Motor (`regras.ts`)

- Metade e um quinto de tudo (testes Difícil e Extremo).
- PV máximo = (CON + TAM) / 10; PM máximo = POD / 5; Sanidade máxima = 99 − Mythos; Sanidade inicial = POD.
- Dano Extra e Corpo pela Tabela 1 (FOR + TAM), com +1D6 e +1 de Corpo a cada 80 acima de 524.
- MOV 7, 8 ou 9 (FOR, DES e TAM), −1 por década a partir dos 40 anos.
- Bases: Esquivar = metade da DES; Língua (Nativa) = EDU.
- Usar Computadores e Eletrônica só aparecem na era moderna (ou se já têm valor).
- Finanças pela Tabela II (dinheiro em mãos, patrimônio e nível de gastos por Nível de Crédito e época).
- Dano de uma vez ≥ metade do PV máximo marca ferimento grave; PV 0 marca morrendo (com ferimento grave)
  ou inconsciente (sem). O resto da saúde e da sanidade vem no passo 4.

### Cards

Características, Sorte e magia, Pontos de vida, Sanidade, Combate (Dano Extra, Corpo, MOV, Esquivar,
Lutar), Perícias (com busca e marca de melhoria), Especializações e outras perícias, Finanças,
Equipamento e pertences, Antecedentes e anotações. No celular: Investigador, Saúde, Perícias,
Pertences e História.

Tudo rola 1d100 (por enquanto sem níveis de sucesso, que entram no passo 2).

### Época

`ruleOptions.era` da campanha (`"1920s"` ou `"modern"`; null = anos 1920), escolhida pelo mestre nas
Regras da mesa. Só o Call of Cthulhu mostra o seletor; o 4d6 e o PV rolado aparecem só no D&D.

## Passos

| Passo | O que entra                                                                                                                     | Situação |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 0     | Branch, sistema ativo, base do tema por sistema, preferência de tema, esta especificação                                        | Feito    |
| 1     | Ficha e motor (características, derivados, perícias, Crédito, Mitos, antecedentes, equipamento) e o visual completo do tema     | Feito    |
| 2     | Rolagens d100 (servidor, ficha, bandeja, níveis de sucesso, forçar, Sorte, oposto, combinado, pedido do mestre com dificuldade) | A fazer  |
| 3     | Criação passo a passo                                                                                                           | A fazer  |
| 4     | Sanidade e saúde                                                                                                                | A fazer  |
| 5     | Combate e magia                                                                                                                 | A fazer  |
| 6     | Fase de desenvolvimento, regras da mesa e NPCs/criaturas                                                                        | A fazer  |
| 7     | Tour, celular, `/creditos` e docs finais                                                                                        | A fazer  |

## Verificação

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build`.
- API: testes unitários a cada passo; a suíte de integração (precisa do Docker) roda no PC do Matheus.
- Teste ajustado no passo 0: `SistemasTests.ListarSistemas` agora espera o Call of Cthulhu ativo.
- Conferência na tela: Matheus.
