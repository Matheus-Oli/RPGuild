# Fabula Ultima — Passo 10: Clocks compartilhados

Feito em 18/12/2026, na branch `feature/fabula-ultima`. Decisões em `passo-10-decisoes.md`.

## O que entrou

### API

- Tabela `campaign_clocks` (migration `ClocksDaCampanha`): `name` (até 80), `type` (`progress`/`threat`), `sections` (4 a 12), `filled` (0 até `sections`), `visible_to_players`, `position`. FK cascade para `campaigns`.
- `GET /api/campaigns/{id}/clocks`: membros; jogador só vê os visíveis.
- `POST /api/campaigns/{id}/clocks` (201), `PUT .../clocks/{clockId}`, `POST .../clocks/{clockId}/advance` (`{delta}`, de −12 a 12, sem 0), `PUT .../clocks/order` (`{clockIds}`, a lista inteira), `DELETE .../clocks/{clockId}` (204): só o mestre. Todos devolvem a lista.
- O avanço para nos limites (0 e o total). Editar o total corta as preenchidas.
- Só em campanha de Fabula Ultima: 409 `clocks_only_fu`.
- Evento `ClockChanged` (`{campaignId, clockId, action}`): vai para o grupo da campanha se o Clock estava ou ficou visível; escondido, só para o mestre.

### Front

- Seção **Clocks** na página da campanha (só Fabula Ultima), entre Mapa e Rolagens: relógio em SVG, `N/M · Tipo`, "Completo" quando cheio, "Só você vê" no escondido. Mestre: −2, −1, +1, +2, ↑↓, editar e apagar (com confirmação). Jogador: só vê.
- Modal do Clock: nome, Tipo (Progresso/Ameaça), seções (4 a 12) e "Visível para os jogadores".
- Card **Clocks** na ficha (aba "HP e conflito" no celular): os Clocks da campanha; o mestre também avança dali.
- **Aplicar num Clock** (só o mestre): na linha da rolagem do histórico e na bandeja (rolagens e pedidos). A janela escolhe o Check (no Opposed, cada lado), o Clock, "O sucesso / A falha", "Preencher / Apagar" e "Gastar a Opportunity (+2)", com a prévia da conta. Conta: 1, +1 com margem de 3 ou mais, +2 no lugar com 6 ou mais, +2 com a Opportunity.
- Tempo real: a lista recarrega no `ClockChanged` e ao reconectar.

## Como foi verificado

- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` limpos (só o erro de prerender no Windows, que já existia).
- Na tela, com a API e o banco do Docker local (mestre na tela, jogador ouvindo o SignalR por script):
  - Clock Ameaça de 6 seções criado e +2: o jogador recebeu `created` e `advanced` (2/6) sem recarregar;
  - Clock escondido: "Só você vê" para o mestre; o jogador não recebeu evento nem o viu na lista;
  - editar para visível, subir na ordem e apagar: o jogador recebeu `updated`, `reordered` e `deleted`, com a lista certa;
  - Critical de DL 10 (margem 6) contando o sucesso com a Opportunity: 1 + 2 + 2 = 5, 2/6 → 6/6 (para no limite) e "Completo"; contando a falha num Check que passou, "nada muda" e o botão fica desligado;
  - jogador: 403 ao avançar; `delta` 0 dá 400;
  - 375 px no tema claro (seção e card da ficha, visão do jogador); PC no escuro (visão do mestre).

## Decisões tomadas fora da lista

- **Seção Clocks entre Mapa e Rolagens**, só nas campanhas de Fabula Ultima. Recomendo manter.
- **Card Clocks na ficha, na aba "HP e conflito"**; o mestre também usa ±1/±2 ali. Recomendo manter.
- **Nome até 80 caracteres; Clock novo começa com 6 seções e tipo Progresso.** Recomendo manter.
- **Reordenar manda a lista inteira** (`PUT order`). Recomendo manter.
- **O evento não leva os dados**: a tela busca os Clocks de novo (assim o escondido nunca vaza). Recomendo manter.
- **Erro 409 `clocks_only_fu`** fora do Fabula Ultima. Recomendo manter.
- **Opposed Check:** o botão fica na linha do pedido na bandeja, com um lado contra o outro. **Group Check:** usa o total do líder com os apoios somados. **Iniciativa** fica de fora. Recomendo manter.

## Pontos de atenção

- Sem histórico dos avanços (decidido); quem quiser lembrar anota no documento da sessão.
- A conta só sugere: o mestre pode trocar sucesso/falha e preencher/apagar na hora.
