# Lote 11 — Legacy exclusivo (SRD 5.1): relatório

Opção B: entra só o que o SRD 5.1 tem sem equivalente direto no 2024. A lista foi aprovada pelo Matheus em 04/12/2026. São **42 registros**, todos com `origin: "legacy"` e `source.document: "SRD 5.1"`.

| Arquivo | Registros |
|---|---|
| `legacy/racas.json` (`species`) | 4: Anão, Pequenino, Meio-Elfo, Meio-Orc |
| `legacy/subracas.json` (`subspecies`) | 2: Anão da Colina, Pequenino Pés-Leves |
| `legacy/monstros.json` | 9: Gnomo das Profundezas, Drow, Duergar, Homem-Lagarto, Orc e os enxames de Besouros, Centopeias, Aranhas e Vespas |
| `legacy/itens-magicos.json` | 1: Unguento Restaurador |
| `legacy/equipamento.json` | 26 |

## Regras aplicadas
- **Raças nas regras de 2024:** `abilityBonuses` fica só como informação, com `abilityBonusesIgnored: true` e a nota. Os aumentos vêm do antecedente.
  - Anão e Pequenino (5.1) entram como base das sub-raças, com o mesmo slug do 2024 (`anao`, `pequenino`), separados pela origem.
- **Referências ao 2024:** magias dos monstros (`origin: "2024"`), equipamento dos monstros (`origin: "2024"`), armas e ferramentas das raças. O validador agora confere referências entre origens.
- **Monstros:**
  - Ataques no formato 5.1 ("Ataque Corpo a Corpo com Arma … *Acerto:*").
  - A CA guarda a origem (`ac[].from`).
  - A iniciativa foi calculada pela regra de 2024, com `initiative.derived: true` e `initiativeNote`.
  - Os enxames de Besouros, Centopeias, Aranhas e Vespas são variantes do Enxame de Insetos no SRD 5.1 (`variantNote`). Foram montados com o bloco base mais as diferenças.
- **Equipamento:**
  - Itens que só vinham dentro de pacotes (Caixa de Esmolas, Incensário, Vestes Sacerdotais etc.) não têm preço no SRD e levam `packOnly: true`.
  - O Asno usa o bloco de monstro da Mula, como no SRD 5.1.
- **Campos novos** (só neste lote): `species.speedNote`, `languagesText`, `extraCritDice` (Ataques Selvagens), `magicItem.healing`, `equipment.packOnly` e `equipment.speedMeters` (montaria).

## Fora por equivalência (aprovado)
- Golpe Marcante e Debilitar Mente.
- As formas de Vampiro e dos licantropos, e os 28 monstros que só mudaram de nome (Goblin, Veterano, Quipper etc.).
- Rato Gigante (Doente).
- 110 itens mágicos que só mudaram de nome ou viraram variante.
- 53 equipamentos que só mudaram de nome, de unidade ou têm regra geral no 2024 (bardas).
