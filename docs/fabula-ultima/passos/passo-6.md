# Fabula Ultima — Passo 6: Equipamento e inventário

Feito em 16/12/2026, na branch `feature/fabula-ultima`.

## Decisões do Matheus (16/12/2026)

- **1C, alvos do conflito:** o mestre cadastra os alvos do conflito na bandeja (nome, Defense, Magic Defense opcional, escondida ou visível). Ao atacar pela ficha, o jogador escolhe um alvo da lista, digita a Defense ou deixa em branco. Com um alvo da lista, quem compara é o servidor; com a Defense escondida, o jogador só vê "Acertou" ou "Errou".
- **2A, dano gravado:** a rolagem grava a arma, o "n" do dano, o tipo e o total (HR + n). Toda a mesa vê no alerta e nos históricos.
- **3A, comprar, adicionar e vender:** "Comprar" desconta o zenit (bloqueia sem dinheiro), "Adicionar sem custo" põe o item de graça (loot, presente, item livre) e "Vender" devolve metade do preço (p. 124).
- **4A, itens de IP:** por padrão o efeito vale na própria ficha; "Em outra criatura" só gasta os IP e mostra o efeito para aplicar na ficha dela.

## O que entrou

### API

- `campaigns.conflict_targets` (JSONB, padrão `[]`), migration `AlvosDoConflitoFu`.
- `PUT /api/campaigns/{id}/tray/targets` (só o mestre): troca a lista inteira (`{targets: [{id?, name, defense, magicDefense?, hidden}]}`, até 20; lista vazia limpa). O id de um alvo que já existe se mantém. Evento `TrayTargetsChanged`: completo para o mestre, sem as defesas escondidas para os outros. O `tray` do detalhe da campanha ganhou `targets` (com a mesma regra).
- `POST /rolls`, no `fu_check`: `weapon` (`{name, damage, damageType}`) e `targetId`. Com `targetId`, a Defense do alvo vira a DL; escondida, a rolagem não grava a `dl` (só o `passed`). A resposta traz `weapon.total` (HR + n, nunca abaixo de 0) e `attackTarget` (`{id, name, hidden}`). Invocar Trait refaz o dano com o HR novo; Trait e Bond recalculam o "passou" contra a Defense escondida (lida de novo do alvo; se ele saiu da lista, o "passou" fica como estava).
- Erros: 400 `target_not_found`; a validação recusa `targetId` sem arma, junto com `dl` ou na resposta a um pedido.

### Front (`web/src/features/fichas/sistemas/fu/`)

- `equipamento.ts`: as 20 Basic Weapons, o Unarmed Strike, as 8 Basic Armors, os 2 Basic Shields e os 5 itens de IP (p. 104 e 126–133), nomes em inglês.
- `dados.ts`: `inventory.items[].stats` (os números do item livre).
- `motor.ts`: números de arma e proteção (catálogo ou item livre), item marcial pela classe, armadura, escudos e acessório equipados, armas nas mãos (duas mãos ocupa as duas, mão vazia é Unarmed Strike, escudo não ataca), Defense fixa da armadura marcial, parcelas de Defense, Magic Defense e Initiative pelo equipamento, Ambidextrous (+2 Defense) e `armaduraMarcialEquipada` de verdade (desliga o Dodge).
- `inventario.ts`: comprar, adicionar, vender, remover, equipar, usar item de IP e recarregar IP.
- `testes.ts`: `ataqueDaArma` e `numerosDoAtaque` (Accuracy com o bônus da arma, Weapon Mastery e Adversity; dano com Powerful Strike/Shot, Adrenaline em Crisis e Adversity).
- Cards novos: **Equipamento** (zenit, mãos, armadura, acessório, mochila com renomear, vender, tirar, números do item livre, comprar e adicionar sem custo), **Ataques** (alvo do conflito ou Defense digitada, uma linha por mão com Accuracy, dano e "Atacar") e **Inventário** (os 5 itens de IP, em mim ou em outra criatura, recarregar IP). Aba "Equipamento" no celular.
- Bandeja do mestre: "Alvos do conflito" na aba "Pedir teste" (`AlvosDoConflitoFu.tsx`).
- Alerta e históricos: "Acertou (Lobo, Defense 9) · Rapier: 12 de dano physical (HR 6 + 6)".

## Como foi verificado

- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Front: `tsc -b`, `eslint .`, `prettier --check .` e `vite build` passando.
- Tela (local, API + Postgres do Docker + Vite, no navegador do app, contas de teste locais): exemplo da Camila (p. 165), Weaponmaster com DEX d8 e INS d10: comprou Rapier, Runic Shield e Travel Garb (500 → 50 zenit; Shortbow desligado por ser marcial à distância), equipou e ficou com Defense 11, Magic Defense 13 e Initiative −1, com a origem na linha de baixo. O mestre cadastrou Lobo (escondido, Defense 9) e Goblin (visível); a lista chegou na ficha do jogador ao vivo. Ataque com a Rapier no Lobo: 7 + 1 + 1 = 9, "Acertou (Lobo, Defense escondida) · Rapier: 13 de dano physical (HR 7 + 6)"; a rolagem gravada não tem a `dl`. Elixir em mim (6 → 3 IP, Magic Tent desligada) e recarga de 3 IP (50 → 20 zenit). Bandeja do mestre: alvo novo pelo formulário. Conferido no PC (claro e escuro) e em 375 px (claro e escuro). Sem erros novos no console.
- A migration `AlvosDoConflitoFu` também foi aplicada no Supabase sem querer (o `.env` da raiz aponta para ele); o Matheus confirmou que tudo bem (é o único banco).

## Decisões tomadas fora da lista

- **Acessórios:** o livro não tem acessórios básicos (todos são raros, p. 126); o espaço de acessório recebe item livre (Defense, Magic Defense e Initiative à mão). Recomendo manter até os Rare Items (passo 7).
- **Item marcial:** sem a classe, não dá para comprar nem equipar (p. 164), mas dá para adicionar sem custo e carregar na mochila (p. 126). Se a classe sair depois, o item continua equipado, mas não vale (aviso no espaço).
- **Escudo** só na mão secundária; nas duas com Dual Shieldbearer.
- **Ataque com duas armas** (p. 69, HR 0 no dano dos dois ataques) fica fora: cada mão ataca sozinha. O +5 de dano do segundo ataque do Ambidextrous também (só o +2 na Defense entra). Recomendo levar para o passo 9 (conflito).
- **Magic Defense dos alvos** já existe (opcional) para os feitiços do passo 8.
- **Alvo novo começa "Escondida"** no formulário do mestre.
- **O ataque não responde a pedido de teste** (o pedido é de um Check; o ataque vai à parte). No modo "só quando pedido", o jogador não ataca pela ficha.
- **Recarregar IP:** dois botões, 1 IP ou até encher (até onde o zenit der).
- **Elemental Shard e Magic Tent** só gastam os IP e mostram o efeito (o dano e o descanso são aplicados pela mesa).
- **Itens Improvised** (custo 0) aparecem só em "Adicionar sem custo".
- **Vender** só aparece em item com custo; "Tirar" remove sem dinheiro.

## Pontos de atenção

- A Defense do alvo escondida não fica na rolagem: se o mestre tirar o alvo da lista antes de um Trait ou Bond, o "passou" não é recalculado.
- O dano não aplica afinidades (passo 9).
