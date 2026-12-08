# Lote 10 — Monstros 2024 (SRD 5.2.1): relatório de derivação

**330 registros** em `2024/monstros.json`. São os blocos de estatísticas de `12_MonstersA-Z` (235) e `13_Animals` (95) do markdown 5.2.1.
- O 5e-database tem 341 entradas: separa as formas de Vampiro e dos 5 licantropos (18 entradas) e não tem o Polvo.
- No SRD 5.2.1, cada uma dessas criaturas é um bloco só, com as formas descritas dentro dele. Ficou assim, por isso não há campo `forms`.

## Contagens
| Item | Quantidade |
|---|---|
| Ataques estruturados (`attack`) | 423 |
| Salvaguardas estruturadas (`save`) | 163 |
| Blocos de Conjuração de Magia | 59 (todas as magias existem em `magias.json`) |
| Magias em versão de nível maior (`castLevel`) | 35 |
| Ações lendárias | 30 criaturas |
| Equipamento (`gear`) com slug | 45 criaturas (Símbolo Sagrado fica só com nome) |

## Como foi derivado
- **Números** (CA, PV, deslocamento, iniciativa, atributos, salvaguardas, perícias, defesas, sentidos, ND, XP, BP): vêm do cabeçalho do bloco.
  - Salvaguarda e perícia só entram quando diferem do modificador.
  - Distâncias em metros (1 pé = 0,3 m).
- **Blocos** (`traits`, `actions`, `bonusActions`, `reactions`, `legendaryActions.actions`):
  - `name` vem em PT-BR e `originalName` em inglês.
  - `description` é o texto traduzido.
  - `attack`, `save`, `recharge` (`"5-6"`, `"shortOrLongRest"`), `usesPerDay` e `usesPerDayInLair` vêm do texto e do nome em inglês.
- **Tradução:** memória por linha, com números e distâncias convertidos na saída. O cabeçalho de ataque com dano é traduzido por regra, e o resto foi traduzido à mão (881 linhas únicas).
- **`description` do monstro:** é o bloco de estatísticas inteiro em markdown PT-BR, pronto para exibir. `summary` traz a linha "Tipo Tamanho, Tendência · ND x (XP)".

## Conferir no PDF
- **Usos de Ação Lendária:** o markdown e o 5e-database perderam a linha "Legendary Action Uses". Preenchi `uses: 3`, mais `usesInLair: 4` quando a criatura tem XP no covil. É o padrão do SRD 5.2.1 para as 30 criaturas lendárias. O texto vai em `legendaryActions.intro`.
- **Versões de magia de nível maior:** o markdown perdeu "(level N version)" nas listas de Conjuração de Magia. O nível veio do 5e-database e aparece como "(versão de nível N)" e em `castLevel`. Exemplo: a *Bola de Fogo* do lich é de nível 5.
- **Artefatos de link do markdown** (`[Area of Effect]|XPHB|`, `Cover|XPHB|`) foram limpos.

## Glossário
- Propostos no lote 10: Vampiro, Homem-Urso, Homem-Javali, Homem-Rato, Homem-Tigre e Lobisomem, como bloco único.
- Polvo passou a valer também para 2024.
- Nomes de traços e ações (404) não são termos de regra. Ficaram no gerador (`txmon/n01.py`), sem entrar no glossário.

## Referências cruzadas conferidas
- Os 29 slugs de `creatures` dos itens mágicos (lote 9) existem.
- As 8 montarias de `equipamento.json` existem.
- `recommendedForms` (Forma Selvagem) e `familiarForms` (Pacto da Corrente) existem.
