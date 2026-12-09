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

## Passos

| Passo | O que entra                                                                                                                     | Situação |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 0     | Branch, sistema ativo, base do tema por sistema, preferência de tema, esta especificação                                        | Feito    |
| 1     | Ficha e motor (características, derivados, perícias, Crédito, Mitos, antecedentes, equipamento) e o visual completo do tema     | A fazer  |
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
