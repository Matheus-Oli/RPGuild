# Fabula Ultima — Passo 2: Sorteador

Feito em 15/12/2026, na branch `feature/fabula-ultima`.

## O que entrou

### API (`RPGuild.Application/Rolagens/`)

- `CheckDoFabulaUltima.cs`: as contas do Check (HR, Critical, Fumble, se passou), com comentário cruzado para `web/src/features/rolagens/checkFu.ts`.
- `POST /rolls` com `check.type: "fu_check"`, `attributes` (dois) e `dl` (opcional, 1 a 99). A fórmula precisa ter exatamente dois dados de d6 a d12, com ou sem modificador (400 `fu_check_formula`). Grava `highRoll`, `critical`, `fumble` e, com `dl`, `passed`.
- `POST .../rolls/{id}/trait`: rola de novo um ou os dois dados. É uma rolagem nova, ligada à anterior (`rerolledFrom` / `rerolledBy`), com o Trait e os dados refeitos; a original fica gravada.
- `POST .../rolls/{id}/bond`: soma a força do Bond (1 a 3) ao total, uma vez por Check, e refaz o `passed`.
- Os dois: só quem rolou, com ficha, na rolagem mais recente do Check e nunca depois de um Fumble (409 `cannot_invoke` com o motivo).
- Sem migration: tudo no JSONB da rolagem.

### Front

- Card **Checks** na ficha: clicar em dois atributos (o mesmo duas vezes vale), DL opcional (7, 10, 13, 16 ou outro número) e "Rolar"; abaixo, nove Checks frequentes que rolam no clique.
- Alerta, histórico da ficha, feed e pote da bandeja e histórico da campanha mostram HR, Critical Success, Fumble, se passou, o Trait e o Bond.
- "Invocar Trait" e "Invocar Bond" no alerta e na última rolagem do histórico; cada um desconta 1 Fabula Point. Fumble do personagem de jogador dá 1 Fabula Point.
- Painel ROLAGENS com −2 / Normal / +2 no lugar da vantagem; vale para a próxima rolagem.
- Bandeja "Da ficha": os dez pares de atributos, DL e −2 / +2.
- `DefinicaoDeSistema`: `rolagem: 'fu'` e `invocacoes`; `depoisDeRolar` recebe também `npc`.

## Perguntas ao Matheus (sem resposta até o fim do passo)

Segui a recomendação do próprio passo nas duas; dá para trocar depois.

- Nomes: `fu_check`, `highRoll`, `critical`, `fumble`, `passed`.
- Invocar Trait: o jogador escolhe Identity, Theme ou Origin, e o Trait vai gravado.

## Como foi verificado

- API: `dotnet test RPGuild.sln -p:NuGetAudit=false`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Endpoints, por script contra a API local: 60 Checks com as contas refeitas fora da API, sem diferença (com Critical e Fumble entre eles); Trait, Trait de novo, Bond, segundo Bond, Trait na rolagem antiga, depois de Fumble, por outra pessoa, e fórmulas e DL inválidas.
- Front: `tsc -b`, `eslint .`, `prettier --check .` e os dois `vite build` passando. O prerender falha no Windows (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), como antes.
- Tela (local), PC claro e escuro e 375 px: Check com e sem DL com dado 3D; Trait duas vezes no mesmo Check e um Bond (5 → 2 Fabula Points, um por vez); Critical; Fumble com +1 Fabula Point e sem botões; −2 e +2; bandeja "Da ficha"; histórico da campanha; NPC do mestre sem os botões; mestre vendo a ficha do jogador sem rolar.
- D&D 2024 (vantagem) e Call of Cthulhu (nível de sucesso): uma rolagem de cada pela ficha, como antes.

## Decisões tomadas fora da lista

- **`dl` para a Difficulty Level:** `difficulty` já é um texto do Call of Cthulhu (`regular`, `hard`, `extreme`). Recomendo manter.
- **O Bond continua valendo quando um Trait rola de novo** o mesmo Check, e não dá para somar outro. Recomendo manter: é um Bond por Check.
- **Bond também fica bloqueado depois de um Fumble** (o passo só pedia para o Trait): o Fumble sempre falha, e o ponto seria perdido.
- **Rolar de novo respeita o modo da bandeja** (livre, só pedidos, fechada), como uma rolagem normal.
- **Ficha de NPC não invoca nem ganha Fabula Points:** NPC não tem Fabula Points; os Ultima Points são do passo 18.
- **DL e −2 / +2 voltam ao vazio depois de cada rolagem**, como a vantagem do D&D.
- **Bond sem nenhuma emoção não aparece** em "Invocar Bond" (força 0).
- **Card novo "Checks"** no layout padrão, ao lado de HP, MP e IP. Ficha com layout salvo recebe o card na posição padrão.
- **O alerta não some enquanto uma janela está aberta.** Antes, a janela aberta pelo alerta fechava sozinha em 5 segundos; o mesmo acontecia com Forçar e Gastar Sorte no Call of Cthulhu, que também ficaram corrigidos.

## Pontos de atenção

- Quem desconta e soma Fabula Points é a ficha (front), como a Sorte do CoC; a API não confere o saldo.
- O pedido de teste do mestre ainda não conhece o Check (passo 3).
- O tour da ficha ainda é o do D&D e fala em vantagem (passo 20).
