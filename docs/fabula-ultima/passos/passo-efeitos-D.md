# Fabula Ultima: efeitos automáticos, passo D (PV, PM e condição na ficha de outra criatura)

Feito em 21/12/2026, na branch `feature/fabula-ultima` (PR 54), por cima do passo C (`364efe5`).

## Como funciona

- **API:** rota nova `POST characters/{id}/effects`, no molde da iguaria.
  - Qualquer membro da campanha manda um efeito para uma ficha de Fabula Ultima dela, de jogador ou de NPC.
  - O efeito entra em `data.incomingEffects`, até 20 de cada vez. Ninguém escreve direto nos números de outra pessoa.
  - O efeito pode ter:
    - PV, negativo para dano (com o tipo e "ignora Resistência") e positivo para cura;
    - PM, a mais ou a menos;
    - condições que causa e condições que tira;
    - um texto;
    - um efeito que dura, usado pelo passo E.
  - Erros novos: "Efeito inválido" e "Ficha sem efeito".
- **Quem recebe:** o card HP, MP e IP (e o do NPC) mostra os efeitos recebidos, com Aplicar e Recusar.
  - Ao aplicar, o dano passa pela afinidade e pela imunidade a condições, como no "Tomar dano".
  - Na cura, a Anfíbia e a Dosagem Precisa contam.
- **Para quem dá para mandar:**
  - aliados, que são as fichas dos outros jogadores (a mesma lista da iguaria);
  - inimigos, que são os alvos do conflito que o mestre ligou a uma ficha (passo C).

## O que manda sozinho

- **Provocar:** fica enfurecido e precisa mirar você (passo E).
- **Condenar:** perde NP × 10 PM e fica abalado ou atordoado, à sua escolha. Toda fonte causa +NP de dano nele até o seu próximo turno (passo E).
- **Encorajar:** o aliado recupera NP × 5 PV e um atributo, à sua escolha, sobe um tamanho (passo E).
- **Dons do Esper:**
  - a Presença Reconfortante dá PM ao aliado e pode tirar uma condição;
  - a Retaliação Psíquica tira PM do inimigo e o deixa atordoado ou abalado;
  - a Transferência de Vida, fora de crise, dá PV ao aliado.
- **Alquimia:** quando a mistura cai em outra criatura, o dano, a cura, a condição ou a limpeza vão para a ficha dela. O efeito só de texto vai como nota.
- **Ataque e feitiço:**
  - Ao acertar um alvo ligado a uma ficha, aparece o botão "Mandar … para Fulano" com o dano gravado e o tipo.
  - O ataque sem tipo (Arcano da Espada) vai sem tipo.
  - No feitiço com vários alvos, há um botão por alvo atingido.

## Decisões pequenas (trocáveis)

1. Mandar é sempre um botão depois do uso, nunca automático. Assim, quem perdeu o teste oposto não manda nada por engano.
2. Ninguém aplica direto na ficha de outra pessoa, nem o mestre: ele aplica no card do NPC.
3. A Magisfera e o ataque com duas armas ainda não mostram o botão de mandar o dano.

## Conferência

- Front: `tsc -b`, `eslint`, `prettier` e `vite build` sem erro.
- API: `dotnet build` sem erro e 497 testes de unidade passando.
- O `dotnet format --verify-no-changes` acusa 145 erros, mas nenhum é dos arquivos deste passo. Parecem ser de encoding e de ordem dos imports nesta máquina.
- Nenhuma tela foi aberta no navegador.
