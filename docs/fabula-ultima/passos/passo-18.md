# Fabula Ultima — Passo 18: NPCs e Vilões

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do passo 17 (`daeac40`). **Os passos 13, 14, 15, 16, 17 e 18 estão só em commits locais: nada foi enviado (sem push, sem PR).** Decisões seguem as respostas do Matheus (1 a 6 = recomendadas; 18.1, 18.2 e 18.3 = A). Fonte: PDF do livro-base, pp. 101–103, 294–295, 302–311 e 319, e do Atlas Techno Fantasy, pp. 66 e 122.

## O que entrou

- **NPC da campanha** (ficha do mestre, `kind: 'npc'`): variante da definição do sistema (`variante` no `index.ts`) com os cards NPC (editor do modelo do passo 17), Traços e espécie, Vilão e Pontos de Ultima, HP e MP (sem IP), Ataques e feitiços (rola Accuracy e Magic Check com o dado de atributo do NPC; feitiço gasta o PM), Status, Conflito (o do passo 9: Receber dano, afinidades da espécie e da ficha, imunidades), Atributos, Defesas, Checks, Clocks e Anotações. Botões: Pôr em cena, Marcar como veículo inimigo e **Duplicar**.
- **Motor** (`regras.ts`, `conflito.ts`, `motor.ts`, `npc/ficha.ts`): HP, MP, Iniciativa e dados do NPC saem das contas do livro (inclui aumento de atributo em 20/40/60 e Campeão com "soldados substituídos"); as afinidades e imunidades da espécie entram nas fontes de afinidade e de imunidade com origem "espécie".
- **Espécies** (`npc/especies.ts`): oito, com as regras das pp. 304–305 e as escolhas de tipo de dano.
- **Catálogo** (`npc/catalogo.ts`): 16 poderes e 15 feitiços de NPC do livro-base (nomes do livro, resumo nosso), mais o criador livre.
- **Estudar**: nova chave `study` (INS + INS, Check aberto), ligada ao NPC; o servidor revela por faixa (7+, 10+, 13+; Fumble nada). Card "Estudar um NPC" na ficha do jogador, lista os NPCs em cena, trava o repetido até o NPC mudar (`studyEpoch`) e mostra o que foi descoberto. API: `GET campaigns/{id}/study-targets`, `GET campaigns/{id}/rolls/{rollId}/study`.
- **Vilão**: tipo (menor 5, maior 10, supremo 15), Pontos de Ultima que não recarregam, **Fuga**, **Recuperação**, **Escalonar** (devolve os pontos, libera novo Estudo, +1 Fabula Point nos jogadores), **Vilão entra em cena** (+1 Fabula Point em cada ficha de jogador; API `POST campaigns/{id}/villain-enters`, só o mestre) e o contador de pontos gastos na sessão, só do mestre. Evocar Traço usa o histórico de rolagens: o NPC ganhou um 4º Traço (`extra`) e gasta Ponto de Ultima em vez de Fabula Point. Sem pontos vira NPC comum.
- **Novo NPC** (assistente do mestre): escolhe entre NPC ou Vilão (nome, nível, espécie, posto, conjunto de atributos), Veículo inimigo (construto) e ficha completa de personagem.
- **Familiar do Diabolist** (card Atlas Techno Fantasy): bloco com PV do familiar (5 × dado de MIG + metade do nível do dono), perfil sem Iniciativa, até 2 ataques, +3 em Accuracy e Magic, poder extra em 20 e 40.
- **Regras da mesa** (`fu.*`): Comprar características, Evocando Falhas (botão +1 Fabula Point, uma vez por cena, zerado no fim da cena e no descanso), Laços Iniciais (o assistente exige um Bond de uma só emoção) e Sucesso Custoso (lembrete nos Checks). Conflito e avanço ficam de fora, como decidido.
- Docs: especificação (seção, linha 18 "Feito"), glossário.

## Decisões pequenas (trocáveis)

1. **Conjuntos de atributos:** "Pau pra toda obra" = d8 × 4; Padrão, Especializado e Superespecializado mandam os dados na ordem MIG, DEX, INS, WLP (trocável na ficha).
2. **Estudar uma vez só** é travado no front (por época, guardado no aparelho); o servidor não impede repetir o Estudo.
3. **Sem botão avulso "Evocar Traço":** fica nos botões do histórico de rolagens, onde o Traço refaz os dados.
4. **Recuperação** limpa as condições e devolve 50 PM; a Fuga tira o NPC da cena.
5. **Escalonar** também dá +1 Fabula Point aos jogadores (como entrar em cena).
6. **Contas duplicadas:** `Application/Rolagens/EstudoDeNpc.cs` repete as fórmulas do front (`npc/modelo.ts`); há um comentário pedindo para mudar os dois juntos.
7. **Familiar:** guardado no `data` do dono (`familiar`, `familiarHp`); ainda sem botões de rolar próprios.
8. **Veículo inimigo** = NPC construto com a marca `vehicle`; a forma compartilhada de Pontos de Ultima com o Vilão que o opera é lembrete em texto.

## Pulos e pendências

- **Omnidex** (Techno: resultado até 12 vale 13 no Estudo, menos Fumble): não implementado.
- Poderes e feitiços de NPC dos **Atlas**: ficam para o passo 19 (o catálogo cobre o livro-base).
- O familiar não rola ataque nem feitiço pelo botão; o Estudar não tem o modal "O que descobri" no histórico (o resultado aparece no card).
- `npm run build` termina nos dois `vite build`; o `scripts/prerender.mjs` quebra no Windows (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), erro do script e não desta rodada.
- Nenhuma tela foi aberta no navegador nesta rodada (conferência por tsc, eslint, prettier, build e testes).

## Conferência

`dotnet test` (em `api/`): 496 unitários e 435 de integração, todos passando. Front: `tsc -b`, `eslint .`, `prettier --check src` e os dois `vite build` sem erros. Sem testes novos.
