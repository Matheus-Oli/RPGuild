# Fabula Ultima — Passo 9: Conflito na ficha

Feito em 17/12/2026, na branch `feature/fabula-ultima`.

## Decisões do Matheus (17/12/2026)

- **1A, histórico:** Surrender e Sacrifice ficam só na ficha (nada no histórico da campanha).
- **2A, afinidades do PJ:** o motor lê sozinho as Qualities dos Rare Items equipados (Resistance, Dual Resistance, Bladebreaker, Immunity), o Arcano fundido, o Dark Blood em Crisis e o Guard; o resto vai numa lista escrita na ficha (chave nova `affinities`).
- **3A, status dos efeitos:** a janela "Tomar dano" da própria ficha marca os status, respeitando as imunidades. Na ficha de outro PJ, só o mestre (como antes).
- **4A, Opportunity:** gravada na rolagem por um endpoint novo; todos veem no histórico.
- **5A, zero HP:** Surrender marca "Rendido", dá +2 Fabula Points (livro, p. 89) e tem "Próxima cena" (sobe o HP até o limite de Crisis). Sacrifice marca "Sacrificado" com aviso; a ficha continua editável e dá para desfazer.

## O que entrou

### API

- `POST /api/campaigns/{id}/rolls/{rollId}/opportunity` (`{ choice, notes? }`): quem tirou o Critical anota a Opportunity. `choice` é um dos 12 ids (`afflict`, `assess`, `bond`, `unmask`, `favor`, `information`, `lost-item`, `faux-pas`, `progress`, `plot-twist`, `advantage`, `other`); `notes` até 200 caracteres, obrigatória em `other`. Dá para trocar enquanto o Check não for rolado de novo. Devolve a rolagem (`RollUpdated` para todos).
- Erros: 409 `cannot_choose_opportunity` (não é Critical, não é Check do Fabula Ultima, outra pessoa, já rolado de novo); 404 fora da campanha ou com mais de 7 dias; 400 com escolha inválida.
- `check.opportunity` (`{ choice, notes }`) na resposta. O Trait que rola de novo não leva a Opportunity para a rolagem nova.
- Lista de ids em `CheckDoFabulaUltima.Oportunidades` (API) e `OPORTUNIDADES` em `features/rolagens/checkFu.ts` (front).
- Sem migration.

### Front

- `fu/dados.ts`: chaves novas `affinities` (por tipo de dano: `vulnerable`, `resistant`, `immune`, `absorb` ou null), `statusImmunities` (booleanos) e `conflict` (`guard`, `surrendered`, `sacrificed`).
- `fu/conflito.ts` (novo, funções puras): de onde vem cada afinidade, a afinidade final (Absorb > Immune > Vulnerable + Resistant se anulam), o dano recebido (dobro, metade para baixo, zero, cura), `receberDano` com os status, Surrender, próxima cena, Sacrifice, descanso, Magic Tent e o texto das ações de conflito.
- `fu/motor.ts`: `origensDaImunidade` e `imuneAoStatus` (Antistatus e Perfect Health equipados, Arcano fundido, escrita na ficha). Status a que o personagem é imune não baixa dado (p. 94) e não conta para Adversity.
- `fu/arcanos.ts`: os Arcanos fundidos ganharam `resistente` e `imuneA` (Forja fire; Geada ice e enraged; Roda slow; Carvalho earth, poison e poisoned; Céu air e bolt; Portão dark).
- `fu/efeitos.ts`: lembretes ao fazer Guard (Bodyguard, Withstand, Hawkeye).
- `fu/inventario.ts`: a Magic Tent "em mim" descansa (HP, MP e status cheios) além de gastar 4 IP.
- Card **Conflito**: aviso de Crisis em destaque, 0 HP com Surrender/Sacrifice (NPC: "0 HP. O mestre decide"), Rendido com "Próxima cena", Sacrificado com "Desfazer"; "Tomar dano…" (dano, tipo, "ignora Resistance", status do efeito com os imunes desligados e a prévia da conta); "Fazer Guard"/"Acabou o Guard"; afinidades de agora (com a origem na dica) e "Editar afinidades…" (por tipo e imunidades a status); "Descansar" e "Magic Tent (4 IP)".
- Card **Ações de conflito**: Attack, Skill, Spell, Study, Guard (com o botão), Hinder, Objective, Inventory e Equipment, com resumos nossos.
- Card **Status**: status com imunidade aparece "imune" e não pega.
- Celular: a aba "HP e MP" virou "HP e conflito" (HP, MP e IP; Conflito; Ações de conflito).
- Alerta e histórico: no Critical, botão "Opportunity" (lista do livro, p. 41, com resumo e detalhe); depois "Trocar Opportunity". A linha mostra "Opportunity: Afflict (o Golem fica weak)".

## Como foi verificado

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` limpos (só o erro de prerender no Windows, que já existia).
- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Na tela, com a API e o banco do Docker local (conta de jogador de teste local, ficha com Aegis, Ignis equipado: Resistance a fire):
  - 15 de fire: Resistant, perdeu 7 (45 → 38) e ficou Slow (DEX d8 → d6);
  - escritas Vulnerable a ice e fire e Absorb a poison, imune a Dazed: fire ficou sem afinidade (Vulnerable + Resistant), 10 de ice tirou 20 (38 → 18, Crisis em destaque), Dazed apareceu "imune", 10 de poison curou 10 (18 → 28);
  - Guard: Resistant a tudo; 200 physical tirou 100 → 0 HP, e apareceu a escolha;
  - Surrender: +2 Fabula Points (3 → 5), Guard desligado, "Rendido"; "Próxima cena" deixou 22 HP (Crisis);
  - Descansar: HP e MP cheios e status limpos, conferido depois de recarregar a página;
  - Opportunity num Critical (rolagem pela API): 409 num Check sem Critical, 400 em "other" sem nota; pela tela, Afflict com "o Golem fica weak" ficou na linha do histórico;
  - 375 px nos temas claro e escuro (aba "HP e conflito" e a janela "Tomar dano"); PC no escuro.

## Decisões tomadas fora da lista

- **Resistant arredonda para baixo** (15 → 7), como o resto das contas do livro. Recomendo manter.
- **"Próxima cena" põe o HP no limite de Crisis** (metade do máximo, para baixo); se o HP já for maior, não mexe. Recomendo manter.
- **Surrender desliga o Guard; Sacrifice desliga o Guard e o Rendido.** Recomendo manter.
- **O Guard fica ligado até o jogador clicar "Acabou o Guard"** (a ficha não sabe quando começa o próximo turno). O descanso também desliga. Recomendo manter.
- **Opportunity pode ser trocada** enquanto o Check for o mais recente. Recomendo manter (erro de clique acontece).
- **A Opportunity é só do Critical do personagem de jogador** (o botão vem das ações da ficha; a API aceita de qualquer Critical de quem rolou). O Fumble continua só com o texto "a oposição ganha uma Opportunity". Recomendo manter até o passo de NPCs.
- **Nomes das Opportunities em inglês** (Afflict, Assess, Bond, Unmask, Favor, Information, Lost Item, Faux Pas, Progress, Plot Twist, Advantage, Other), marcados "incerto" no glossário. Recomendo conferir com a edição em inglês.
- **Ficha de NPC com 0 HP** só mostra "O mestre decide o destino do NPC" (Surrender e Sacrifice são de PJ, p. 88). Recomendo manter até o passo 18.
- **Magic Tent "em outra criatura"** só gasta os IP (como os outros itens); "em mim" descansa. Recomendo manter.
- **Celular:** a aba "HP e MP" virou "HP e conflito". Recomendo manter.

## Pontos de atenção

- Efeitos que só existem como texto (Perfect Health "em Crisis", Rampart na primeira rodada, Arcano da Torre nos aliados, Bodyguard no aliado coberto) entram pela lista escrita de afinidades ou ficam como lembrete.
- O dano sem tipo do Arcano da Espada (do atacante) continua sem efeito automático: quem recebe escolhe o tipo e pode marcar "ignora Resistance" na mão, mas a regra é "Affinities não contam". Fica para o passo de NPCs, que aplica dano em criaturas.
- O +2 do Guard nos Opposed Checks é lembrete (não entra sozinho na fórmula).
- A cena de descanso (criar Bond, somar ou trocar emoção) é lembrete no aviso do descanso.
