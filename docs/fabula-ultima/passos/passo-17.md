# Fabula Ultima — Passo 17: Veículos (Atlas Techno Fantasy)

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do passo 16 (`94a36bc`). **Os passos 13, 14, 15, 16 e 17 estão só em commits locais: nada foi enviado (sem push, sem PR).** Decisões seguem as respostas do Matheus (17 a 19 = recomendadas). Fonte: PDF do Atlas Techno Fantasy, pp. 64–69, 79, 86–87 e 158–170.

## O que entrou

- **Veículo Pessoal** (`techno/veiculo.ts`, `cards/Veiculo.tsx`, dentro do card "Atlas Techno Fantasy"): estrutura Exoesqueleto, Mecha ou Montaria (escolhida uma vez, travada quando há módulos), catálogo de módulos (4 de armadura, 17 de arma incluindo o Escudo, 14 de suporte), exemplos raros, "base + versão rara" (+100 z por tipo de dano, +100 z de Accuracy, +4 de dano a cada +200 z, atributos do Accuracy, Quality; módulo nunca é marcial nem de duas mãos) e os 8 veículos prontos da p. 164.
- **Pilotando** (interruptor manual): o módulo de armadura ativo define Defense e Magic Defense; os módulos de arma ocupam as mãos e rolam Accuracy e dano pela ficha (itens virtuais `vm:<id>`, só no motor); suportes dão +2 (Mira Avançada), Defense (Aerowitzer), resistência (Antielemento) e lembretes (Poder, Turbo, Sensor, Contragolpe...). Limite 3 + NP ativos e 1 + 2 × NP no total (só avisam); Aéreo conta 2; suporte de mesmo nome não repete; arma exclusiva trava as demais.
- **Os cinco poderes do Pilot** (adiados do passo 16): Compressão Tecnológica (2 IP, grátis no Exoesqueleto), Configuração Flexível (painel "Trocar módulos" com limite de SL), Coração no Motor (10 MP, grátis na Montaria), Pulso Firme (MIG no lugar do menor dado nas armas do veículo), Veículo Pessoal.
- **Sem PV próprio:** "Danificado" e "Consertar" (100 × NP z), com aviso de que só se destrói com a concordância do jogador. Tamanho (Pequeno/Médio) é rótulo com dica, sem bloqueio.
- **Veículo de Grupo:** API (`campaign_vehicles`, migration `VeiculosDoGrupo`, CRUD, `dock`, modo veículo, tripulação, estado da batalha, SignalR `VehiclesChanged`, até 5 por campanha) e telas: seção "Veículos" na campanha (criar, editar, atualizar no porto, ligar o modo, apagar) e bloco "Veículo de Grupo" no card Techno da ficha (tripulante ou individual, PV da tripulação, PM e IP da ficha de quem controla, feitiços da tripulação em texto).
- **Modelo de NPC simplificado** (`fu/npc/`): atributos com saltos em 20/40/60, PV/PM/Crisis/Iniciativa/Defense/bônus do livro (pp. 302–303), ataques, feitiços, regras especiais, afinidades, perfis (comum e de veículo: até 3 ataques, +3 poderes, +5 de dano, sem Iniciativa), editor, resumo e o Gladsheimr como modelo. O passo 18 reaproveita.
- **Naves** (p. 79): 2 serviços e 4 transportes espaciais na tabela do passo 12 (com os multiplicadores planetário/interplanetário/interestelar numa dica). Comprar nave **não** cria Veículo de Grupo.
- Docs: especificação (seção, linha 17 "Feito", formato do `data`), glossário, estado atual e READMEs.

## Decisões pequenas (trocáveis)

1. **14 exemplos raros, não 16:** o livro traz 14 módulos raros de exemplo (8 na p. 86 e 6 na p. 87); entrou o que está impresso.
2. **Card único:** o Veículo Pessoal e o de Grupo ficam dentro do card "Atlas Techno Fantasy" (sem card novo no layout).
3. **Quem controla o turno:** não há campo "controlador"; os botões de MP e IP gastam da ficha aberta (de quem clica).
4. **Feitiços da tripulação:** só listados em texto; o gasto é manual pelo botão do feitiço do veículo.
5. **Gladsheimr:** atributos escolhidos para bater PV 60 e PM 45 (DES d10, AST d8, VIG d10, VON d8); a Defense e a Magic Defense impressas como 0 viraram o dado de DEX e INS (conta do livro). Conferir com o livro.
6. **Linha "Planetário" da p. 79:** o livro imprime "Veículo Planetário 20.000z" onde a tabela pede "Interestelar" (provável erro); entrou como "Veículo interestelar".
7. **Nível do veículo:** o PUT mantém o nível guardado; só o `dock` (mestre) o sobe. A edição pelo front não mexe no nível.
8. **Modelo de NPC:** o servidor só lê `level`; o resto do `data` é livre (até 32 KB).

## Pulos e pendências

- Veículos inimigos: passo 18.
- Os efeitos dos módulos de suporte sem número (Aéreo, Navegante, Escavação etc.) ficam como lembrete.
- Nenhuma tela foi aberta no navegador nesta rodada (conferência por tsc, eslint, build e testes).

## Conferência

`dotnet test RPGuild.sln`: 496 unitários e 435 de integração, todos passando. Front: `tsc -b`, `eslint .` e `vite build` sem erros; `prettier --check` só reclama do `web/README.md` (já era assim). Sem testes novos.
