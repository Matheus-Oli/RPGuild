# Fabula Ultima — Passo 8: Feitiços e Rituals

Feito em 17/12/2026, na branch `feature/fabula-ultima`.

## Decisões do Matheus (17/12/2026)

- **1A, feitiço com vários alvos:** um Magic Check só; contra os alvos do conflito, o servidor marca quem foi atingido. O dano é o mesmo para todos e cada um aplica à mão.
- **2A, custo "× alvo":** o jogador diz quantos alvos e a ficha desconta.
- **3A, Arcanos:** a ficha guarda os vinculados e o invocado, e o que é número entra no motor.
- **4A, Rituals:** o jogador escolhe disciplina, potência e área; a ficha mostra MP e Difficulty, desconta e rola.
- **5, nomes:** os feitiços e os Arcanos ficam em português, como no livro da Jambô; o inglês fica só no glossário.

## O que entrou

### API

- `check.spell` (`{ name, damage?, damageType? }`, só no `fu_check`, não junto da `weapon`) e `check.targetIds` (1 a 20 alvos do conflito, sem repetir, só com `spell`, sem `dl` e fora da resposta a pedido).
- Alvo que não existe: 400 `target_not_found`. Alvo sem Magic Defense: 400 `target_without_magic_defense`.
- A resposta traz `spell` (com `total` = HR + n quando há dano) e `spellTargets` (`{ id, name, hidden, magicDefense?, hit }`). Critical atinge todos e Fumble nenhum.
- Alvo escondido: a Magic Defense não fica gravada. Trait e Bond refazem o `hit` com a Magic Defense de agora.
- Sem migration.

### Front (`web/src/features/fichas/sistemas/fu/`)

- `feiticos.ts`: os 38 feitiços (Elementalist 13, Entropist 12, Spiritist 13), com MP, alvo, duração, ofensivo, dano e o resumo nosso; vagas por SL, Extra Spells e o feitiço livre.
- `arcanos.ts`: os 9 Arcanos, com domínios, fundir, dispensar (dano e cura pelo nível) e o efeito no motor.
- `rituais.ts`: disciplinas (com o par do Magic Check), potências, áreas e a conta do MP com ingrediente raro.
- `dados.ts`: `spells[].damage` e `damageType`; chave nova `arcana` (`bound`, `summoned`).
- `motor.ts` e `regras.ts`: Arcano fundido no motor (Roda +1 Defense, Portão +1 Magic Defense, Grimório INS um dado maior, Espada +5 de dano).
- `testes.ts`: `magicCheck` e `checkDoRitual`.
- `cards/Feiticos.tsx`: cards Feitiços (aprender, feitiço livre, lançar com alvos), Rituals e Arcanos (vincular, Arcano do grupo, invocar, dispensar); aba "Magia" no celular.
- Rolagens: o alerta e o histórico dizem quem foi atingido ("Atingiu Lobo (M. Defense 7), Sombra · Não atingiu Golem").

## Como foi verificado

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` limpos (só o erro de prerender no Windows, que já existia).
- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Na tela, com a API e o banco do Docker local (conta de teste local, ficha de NPC Elementalist/Spiritist/Arcanist nível 10):
  - aprende Ignis (Elementalist) e Curar (Spiritist), com o contador "1/2" de cada lista;
  - lança Ignis em Lobo, Golem e Sombra (escondida) da bandeja: 30 MP descontados, Magic Check HR 7 total 12, 22 de dano fire; atingiu Lobo (M. Defense 7) e Sombra, não atingiu Golem (M. Defense 14);
  - Ritual de Elementalism, Maior, Pequena, com ingrediente raro: 40 MP (80 pela metade), DL 13, Clock de 6; rolou e não passou;
  - vincula o Arcano da Espada e invoca: −40 MP, +10 HP (Arcane Regeneration), o dano dos ataques passa a HR + 5;
  - a 375 px no tema claro: aba Magia, lançar Curar (−10 MP, sem rolagem) e o card do Arcano fundido. PC no tema escuro.

## Decisões tomadas fora da lista

- **Dissipar e Espelhar não são ofensivos**, como no livro em português (não rolam Magic Check). Recomendo manter.
- **Extra Spells** soma as 2 vagas na primeira lista que passar do SL. Recomendo manter (quem tem duas listas raramente pega).
- **Arcano da Espada:** o dano fica sem tipo no texto, mas o tipo mandado para a rolagem não muda. Recomendo deixar para o passo 9 (afinidades).
- **MP descontado só depois que a rolagem sai** (se a API falhar, não perde MP). Recomendo manter.
- **Ritual pode responder a um pedido de teste INS + WLP aberto**, como qualquer check com esse par. Recomendo manter.
- **Spellblade e Cataclysm continuam lembretes.** Recomendo manter até alguém usar.
- **Feitiço livre pode ter dano** (HR + n e o tipo), para o Chimerist. Recomendo manter.

## Correção de passagem

- Card Arcanos: com o Arcano invocado, a classe do item saía colada (`fu-arcanofu-arcano-invocado`) e o texto perdia a quebra de linha. Agora usa `cn`. O plugin de Tailwind do prettier junta espaços dentro de className em template string; por isso o `cn`.

## Pontos de atenção

- Cura, status, Resistance, Defense da Barreira e as Opportunities dos feitiços aparecem como texto: o motor não aplica na ficha do alvo.
- Rituals sem Group Check; Arcanos sem o Arcane Circle automático; o Clock do Ritual em conflito é o passo 10.
