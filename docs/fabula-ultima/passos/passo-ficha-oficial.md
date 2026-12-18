# Fabula Ultima — Ficha na ordem da oficial

Feito em 18/12/2026, na branch `feature/fabula-ultima`, depois do passo 10. Só front; sem migration (o `data` é JSON) e
sem testes novos.

## Decisões do Matheus (18/12/2026)

| #   | Tema                         | Decisão                                                                                      |
| --- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| 1   | Card Clocks na grade         | No fim, com os cards só do site, ao lado de Conflito. No celular, segue em "HP e conflito".   |
| 2   | Checks no celular            | Fica na aba Atributos.                                                                       |
| 3   | Colunas da página 1          | Metade cada uma (6 + 6 na grade de 12).                                                      |
| 4   | "Pode equipar" (marciais)    | Nos dois cards: Equipamento (novo) e Classes (como já era).                                   |

## O que entrou

- **Pronomes:** `traits.pronouns` (texto livre, até 40; `lerDados` corta e usa vazio por padrão), primeiro campo do card
  Traits e de "Editar personagem". Não é Trait que se invoca.
- **Nível e XP:** a regra da oficial no card (lista curta) e na dica. Só texto.
- **Fabula Points:** ganhos e usos no card e na dica.
- **Equipamento:** linha "Pode equipar (marciais)" com Armadura, Escudo, Corpo a corpo e À distância (✓ liberado, – não).
  Os quatro espaços (mãos, armadura, acessório) quebram em duas linhas quando a coluna é estreita.
- **Grade padrão:** esquerda Traits → Bonds → Fabula Points → Nível e XP → Equipamento → Ataques → Inventário →
  Anotações; direita Atributos → Status → HP, MP e IP → Defesas → Classes → Feitiços → Rituals; depois Arcanos, Checks,
  Ações de conflito, Conflito e Clocks.
- **Abas do celular:** Personagem (Traits, Bonds, Fabula Points, Nível e XP) · Atributos (Atributos, Status, Defesas,
  Checks) · HP e conflito (HP/MP/IP, Conflito, Ações, Clocks) · Classes · Equipamento (Equipamento, Ataques, Inventário) ·
  Magia · Anotações. A aba Bonds saiu (Bonds foi para Personagem).

## Detalhes definidos por Claude (o Matheus pode trocar)

- Pronomes dentro de `traits`, não no cabeçalho comum a todos os sistemas.
- XP só como texto, sem botão "Fim de sessão".
- Quem já salvou a própria grade mantém o arranjo; o padrão novo vale para fichas novas e "Restaurar layout".
- Disciplinas de Ritual continuam saindo das classes.
- **Ataques logo abaixo do Equipamento** na coluna esquerda (o passo pedia "perto do Equipamento").
- **Feitiços e Rituals na coluna direita**, embaixo de Classes, e Arcanos na esquerda, para as colunas terminarem juntas.
- Na aba Atributos, a ordem virou Atributos, Status, Defesas e Checks (antes Checks vinha primeiro).

## Como foi verificado

- `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` limpos (só o erro de prerender no Windows, que já existia).
- `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando.
- Na tela, com a API e o banco do Docker local: grade padrão no PC (nenhum card cortado; Checks subiu para 14 linhas),
  as 7 abas no celular (375 px) com os cards na ordem acima, "Pode equipar" com Guardian e Sharpshooter (Armadura,
  Escudo e À distância), e Pronomes salvo no `data` (`traits.pronouns = "ela/dela"`).
