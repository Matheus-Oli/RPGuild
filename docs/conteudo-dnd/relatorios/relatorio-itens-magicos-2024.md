# Lote 9 — Itens mágicos 2024 (SRD 5.2.1): relatório de derivação

**277 registros** em `2024/itens-magicos.json`: 258 itens-base do markdown 5.2.1 e 19 variantes (`variantOf`).
- Munição, Armadura, Escudo, Arma e Varinha do Mago de Guerra: +1, +2 e +3 cada, 15 variantes.
- Trompa de Valhalla: Prata, Latão, Bronze e Ferro, 4 variantes.

## Contagens
| Campo | Registros |
|---|---|
| `effects` | 100 (119 aplicados pelo motor e 40 só lembrete, com `when`) |
| `grants` | 10 |
| `activation` | 4 (Armadura da Invulnerabilidade, Botas da Velocidade, Botas Aladas, Asas de Voo) |
| `spells` | 57 itens, 127 referências, todas existentes em `magias.json` |
| `charges` | 50 |
| sintonização | 143 |
| amaldiçoados | 5 |
| `consumable` | 25 (poções e o pergaminho) |
| `creatures` | 21 itens, 29 slugs de monstro |

## Como foi derivado
- **Tipo, base, raridade, sintonização e cargas:** vêm do cabeçalho e do texto em inglês.
  - A regex de cargas aceita "has", "have" e "starts with".
  - `regain` vem de "regains X … at dawn".
  - `lastChargeRoll` marca o d20 da última carga.
- **`baseItem`:**
  - `slugs` quando o texto lista armas ou armaduras específicas; todos existem em `equipamento.json`.
  - `filter` quando diz "qualquer…": `weaponCategory`, `weaponRange`, `armorCategory`, `kind`, `exclude`.
- **`spells`:**
  - Linhas de tabela "Magia | Custo em Cargas", mais nomes em itálico dentro de uma frase com "conjurar".
  - `charges` vem de "gastar N carga(s)". "Gastar até N cargas" vira `charges: 1` com `maxCharges: N` e `castLevel` base.
  - `dc` vem de "(CD de salvaguarda N)".
  - Ficaram fora as menções que não são conjuradas pelo portador: o Orbe de Dragão conjura *Sugestão* em você; também magias citadas como exemplo.
- **`effects`:** curados à mão para todo item que mexe em número.
  - Ficaram só como lembrete os efeitos que dependem de escolha ou tabela: resistência por tipo sorteado, cinto e poção de força de gigante, pedras Ioun, livros de atributo.
- **`requires`:** `attuned` quando o item exige sintonização. `wielded` para arma, munição, cajado, varinha, bastão e escudo. `equipped` para os demais. Poções, pergaminhos e livros não levam requisito.
- **`creatures`:** nomes em negrito no texto em inglês, convertidos pelo glossário de monstros. Serão conferidos com `monstros.json` no lote 10.

## Fora do texto original
- Estatuetas e Baralho Misterioso trazem as fichas da Mosca Gigante e do Avatar da Morte dentro da descrição, como no SRD.
- Os nomes de **Shrieker Fungi** e **Mummy** no Saco de Feijões não estão no glossário de monstros e não entraram em `creatures`.

## Correção em outro lote
- `bruxo-dadiva-das-profundezas` (lote 7) vai na versão 2: `speeds` passa de `{kind:'swim', equalsWalk:true}` para `{kind:'swim', meters:'equalWalk'}`, como no vocabulário. O arquivo `2024/caracteristicas.json` corrigido vai neste zip.
