# Fabula Ultima — Passo 7: Rare Items

Feito em 17/12/2026, na branch `feature/fabula-ultima`.

## Decisões do Matheus (17/12/2026)

- **1 (A e B), item dado pelo mestre:** o jogador cria o item na própria ficha ("Adicionar sem custo") **e** o mestre pode pôr o item direto na ficha do jogador ("Dar Rare Item…").
- **2A, exemplos do livro:** além do criador, a lista dos itens prontos (p. 270–287), com os nomes em inglês no glossário marcados "incerto".
- **3A, encomendar Quality:** a regra opcional "Comprar características" (p. 267) entra como "Encomendar Quality", ligada; o interruptor vai para as regras da mesa no passo 18.

## O que entrou

### API

- `FichaService`: o `PATCH` do mestre na ficha de um jogador também passa quando o corpo é exatamente `{"data":{"inventory":{"items":[...]}}}` (lista de objetos) e a ficha é de Fabula Ultima (`data.system` = `fu`). Qualquer outra chave junto continua 403.
- `check.weapon.magic` (arma com a Quality Magical): contra um alvo do conflito, o servidor usa a Magic Defense dele (`RegrasDosAlvos.DefesaContra`), também no Trait e no Bond com alvo escondido. Alvo sem Magic Defense: 400 `target_without_magic_defense`. A resposta traz `weapon.magic`.
- Sem migration.

### Front (`web/src/features/fichas/sistemas/fu/`)

- `qualidades.ts`: as 24 Qualities do livro (defensivas, ofensivas e de melhoria), com custo, tabelas (arma; armadura e escudo; acessório), resumo nosso, a escolha que pedem e o efeito no motor.
- `raros.ts`: o criador (arma: base, tipo de dano, uma mudança, Quality; armadura e escudo: base e Quality; acessório: só a Quality), o custo pela tabela com a conta, a marca de marcial (dano 10+), os 176 exemplos do livro e a base da encomenda.
- `dados.ts`: `inventory.items[].rare` (`{ base, example, quality: { catalog, name, cost, option, notes } }`).
- `inventario.ts`: `comprarItem` (Rare Item pronto), `motivoParaNaoEncomendar` e `encomendarQuality`.
- `motor.ts`: `itensEquipados`, as Qualities equipadas nas parcelas de Defense, Magic Defense e Initiative, em `bonusDoAtaque` (Accuracy Up, Damage Up) e `bonusDoFeitico` (Magic Up, Spellcasting Up), `tipoDeDanoTrocado` (Damage Change) e `armaMagica`.
- `testes.ts`: o ataque leva o tipo de dano trocado e `magic`.
- `resumoDoItem.ts`: o resumo dos números e a linha da Quality (saiu de `cards/Equipamento.tsx`).
- `cards/ItemRaro.tsx`: janela "Rare Item…" (do livro ou criar; comprar, adicionar sem custo ou dar ao jogador) e "Encomendar Quality".
- `cards/Equipamento.tsx`: marca "Raro", a linha "Quality ·", o "i" do item raro, "Encomendar Quality (artesão)", "Dar Rare Item…" para o mestre na ficha do jogador e, nos ataques, a Magic Defense e a Quality da arma.
- Rolagens: o alerta diz "Magic Defense" no ataque com arma Magical.

## Como foi verificado

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` limpos.
- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Na tela, com a API e o banco do Docker local (contas de teste locais):
  - jogador cria uma Bronze Sword fire, de duas mãos, com Bulwark (1.100 z: 200 + 100 + 800, dano 10, marcial), compra e equipa: Defense 9 com "Lâmina Rubra (Bulwark)" na dica; com o Crested Helm (Accuracy Up) equipado, o ataque fica DEX + MIG +3 e HR + 10 fire;
  - encomenda Resistance (fire) numa Travel Garb: zenit 3.900 → 3.100 e o item passa a valer 800;
  - mestre, na ficha do jogador, dá o Adamantower (do livro) e um Staff com Magical (criado), no PC e a 375 px no tema escuro; o `PATCH` só com os itens passa e com o zenit junto dá 403;
  - jogador ataca com o Staff o Lobo da bandeja: "Acertou (Lobo, Magic Defense 7)"; contra o Golem sem Magic Defense, 400 `target_without_magic_defense`.

## Decisões tomadas fora da lista

- **Uma Quality por item**, como o livro (p. 267). Recomendo manter.
- **Quality própria:** nome, custo e efeito escritos à mão (o livro incentiva criar). O efeito é texto. Recomendo manter.
- **Nomes em inglês das Qualities e dos exemplos:** tradução nossa, todos "incerto" no glossário. Recomendo conferir com a edição em inglês.
- **Exemplos com efeito fora da lista:** viram Quality própria com o resumo nosso (o custo já está no item). Exemplos cujo efeito bate com uma Quality da lista (ex.: Ferula, +1 Magic) usam a Quality, mesmo fora da tabela daquele tipo, para o motor somar.
- **Marcial nos exemplos:** dano 10+, Firearm, Flail, Spear e Sword, armaduras de Defense fixa e os escudos que somam Magic Defense (como o Adamantower). Os ícones do PDF não saem no texto extraído; quem discordar edita os números do item.
- **Encomenda:** o valor do item passa a ser o anterior − a Quality antiga + a nova; o tempo (um dia) fica só no texto.
- **Mestre dá o item** sem descontar zenit de ninguém e não pode tirar nem mudar os itens pela tela (a API aceita a lista inteira; a tela só acrescenta).
- **Damage Change** troca o tipo do dano de todas as armas; o dos feitiços fica para o passo 8.
- **A orientação de no máximo dois itens** que melhoram Accuracy, Magic, Defense ou Magic Defense (p. 266) não é imposta nem avisada.

## Correção de passagem

- `styles/escolha.css`: o hover das pílulas de escolha passava por cima do estado escolhido; no tema escuro o texto sumia enquanto o mouse estava em cima. Agora o hover não vale no botão escolhido.
- Nome padrão do Rare Item criado: o nome da base (antes, o da Quality).

## Pontos de atenção

- O salvamento automático junta mudanças próximas: se o mestre ligar um status e der um item no mesmo instante, o `PATCH` junto dá 403. Basta repetir.
- Resistências, imunidades, status no alvo, Hunter, Piercing, multi e as curas aparecem como texto: o motor não aplica (afinidades e status ficam para o passo 9).
