# Fabula Ultima: efeitos automáticos, passo E (efeitos que duram)

Feito em 21/12/2026, na branch `feature/fabula-ultima` (PR 54), por cima do passo D (`4dff843`).

## O que entrou

- **Lista nova `data.temporaryEffects`**, com até 20 efeitos. Cada um guarda de quem é, o nome, o tipo, o atributo, o valor e até quando vale. Os tipos são:
  - `sizeUp`: o atributo fica um tamanho maior (até d12). O `dadoAtual` lê, então vale em todo teste, defesa e conta.
  - `damageTaken`: toda fonte causa +N de dano. O "Tomar dano" e o dano recebido de outra ficha somam antes da afinidade, e a conta mostra "(efeitos que duram)".
  - `resistAll`: Resistente a todo dano. Entra nas afinidades com a origem.
  - `mustTarget`: o card Ataques e os feitiços avisam "Provocado: precisa mirar X".
  - `note`: só o texto.
- **Até quando vale:**
  - `scene`: acaba no "Fim da cena".
  - `turn`: acaba no botão "Começou o turno de X", porque o site não tem ordem de turno no Fabula Ultima, ou no fim da cena.
  - `manual`: acaba no botão Encerrar. Todo efeito tem Encerrar.
- **Onde aparece:** no card HP, MP e IP (e no do NPC), abaixo dos efeitos recebidos.
- **De onde vêm** (pela caixa de entrada do passo D):
  - Encorajar: o atributo escolhido sobe um tamanho até o próximo turno de quem encorajou.
  - Condenar: +NP de dano recebido até o próximo turno de quem condenou.
  - Provocar: precisa mirar quem provocou, até encerrar.
  - Trespassar: +NP × 2 de dano recebido até o próximo turno. O botão aparece se o ataque acertou.
  - Guarda-costas: na Guarda, manda Resistente a todo dano ao aliado coberto, até o próximo turno.

## Decisões pequenas (trocáveis)

1. Dois efeitos `sizeUp` no mesmo atributo não somam. O dado sobe um tamanho só, como as outras fontes de dado maior.
2. O efeito do Provocar dura até alguém clicar em Encerrar, porque a condição Enfurecido não tem prazo.
3. O mestre encerra pelo card do NPC. Na ficha de jogador, quem encerra é o dono.

## Conferência

- Front: `tsc -b`, `eslint .`, `prettier --check .` e `vite build` sem erro.
- API (sem mudança neste passo): 497 testes de unidade e 435 testes de integração passando, rodados aqui com o Postgres em Docker.
- Nenhuma tela foi aberta no navegador.
