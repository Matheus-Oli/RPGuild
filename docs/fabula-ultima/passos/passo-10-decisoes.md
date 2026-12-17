# Fabula Ultima — Passo 10 (Clocks compartilhados): decisões do Matheus

Decisões tomadas em 17/12/2026, antes da execução. Com elas, o passo 10 pode ser executado sem novas perguntas
(seguindo `C:\Users\Usuario\Downloads\RPGuild\Fabula Ultima\passos\passo-10.md`). Onde este arquivo e o prompt do
passo divergirem, vale este arquivo.

Regras do livro consideradas: livro básico p. 52–55 (Clocks), 72–73 (ação Objective) e p. 41 (Opportunity
Progress).

## Decisões

| #   | Tema                       | Decisão                                                                                                                                                                                                                                                                                         |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Clock escondido            | Interruptor "Visível para os jogadores" em cada Clock, **ligado por padrão**. Clock escondido só aparece para o mestre (na API e no SignalR).                                                                                                                                                    |
| 2   | Máximo por campanha        | **Sem limite.**                                                                                                                                                                                                                                                                                 |
| 3   | Progresso ou ameaça        | Campo **"Tipo"** no Clock (Progresso ou Ameaça). A ajuda de avanço já vem com a conta do tipo (Progresso conta o sucesso; Ameaça conta a falha), mas **o mestre pode trocar na hora de aplicar** (contar sucesso ou falha, preencher ou apagar), sem mudar o tipo gravado.                       |
| 4   | +2 do Critical / Fumble    | Caixa **"Gastar a Opportunity (+2)"** na ajuda. Vem marcada quando a Opportunity gravada na rolagem (passo 9) é **Progress**; o mestre confirma ou desmarca. Vale para o Critical contando sucesso e para o Fumble contando falha.                                                                |
| 5   | Voltar pela ajuda          | Na ajuda, o mestre escolhe **"Preencher" ou "Apagar"**; a mesma conta vale para os dois.                                                                                                                                                                                                         |
| 6   | Onde fica a ajuda          | Botão **"Aplicar num Clock"** na linha do Check, no histórico de rolagens e na bandeja, **só para o mestre**. Abre o seletor (`Escolha`) do Clock e mostra a conta antes de confirmar. Nada é aplicado sem o mestre confirmar.                                                                   |
| 7   | Clock cheio ou zerado      | **Para no limite** (não passa do total nem de 0) e mostra "Completo" quando cheio. **Sem notificação**, só a atualização ao vivo.                                                                                                                                                              |
| 8   | Clock do Ritual            | **Nada automático:** o mestre cria o Clock à mão com as seções que o card Rituals já mostra.                                                                                                                                                                                                   |

## A conta da ajuda (p. 53–54)

- Contando sucesso: 1 seção se passou; +1 se passou por 3 ou mais; +2 (em vez de +1) se passou por 6 ou mais; +2 se
  "Gastar a Opportunity" estiver marcada num Critical.
- Contando falha: 1 seção se falhou; +1 se ficou 3 ou mais abaixo; +2 (em vez de +1) se ficou 6 ou mais abaixo; +2 se
  "Gastar a Opportunity" estiver marcada num Fumble.
- Margem: contra a Difficulty do Check; no Opposed Check, contra o resultado do oponente. Check sem Difficulty nem
  oponente: o botão não aparece (o mestre usa os botões +1/−1 e +2/−2 do card).
- O resultado é limitado entre 0 e o total de seções (decisão 7).

## Detalhes definidos no planejamento (o Matheus não trocou)

- Campos do Clock: nome, tipo (Progresso/Ameaça), seções (4 a 12, qualquer número), preenchidas, visível para os
  jogadores, ordem. Sem descrição e sem histórico de avanços.
- Reordenar com setas ↑↓ (funciona bem no celular).
- Avanço por um endpoint próprio que recebe o delta (+N ou −N), para dois cliques seguidos não se atropelarem; o
  servidor limita entre 0 e o total. CRUD: só o mestre cria, edita, avança, volta e apaga; todos da campanha leem (os
  jogadores só os visíveis). Só em campanhas de Fabula Ultima.
- Evento SignalR `ClockChanged`, no padrão dos eventos da campanha (`CampaignHub.Eventos`); Clock escondido só vai
  para o grupo do mestre, e esconder um Clock faz os jogadores o tirarem da tela.
- Front: card "Clocks" na página da campanha (mestre: criar, editar, +1/−1, +2/−2, esconder, reordenar, apagar) e na
  ficha de Fabula Ultima (só leitura para o jogador), relógio em seções desenhado em SVG no visual do site.
