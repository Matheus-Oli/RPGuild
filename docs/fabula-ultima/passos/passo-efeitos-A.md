# Fabula Ultima: efeitos automáticos, passo A (bônus que eram somados à mão)

Feito em 21/12/2026, na branch `feature/fabula-ultima` (PR 54), por cima da correção de PV e PM (`a82bbf8`).
Pedido do Matheus: automatizar tudo, inclusive os efeitos que duram (plano em 5 passos, A a E). Este é o A, só no front.

## O que entrou

- **Foco (Loremaster):** +NP nos testes abertos de AST + AST.
  - No card Checks, o teste é aberto quando não tem DL nem "Teste oposto". O rótulo mostra "(Foco +N)".
  - Os testes frequentes também ganham o bônus, quando a DL está vazia.
  - O Estudo de NPC é sempre aberto, então também ganha o bônus.
- **Lição Dolorosa (Darkblade):**
  - No card Estudar, cada NPC ganha o botão "Me feriu: Lição Dolorosa (+N)". Ele rola o Estudo com +NP.
  - O "Tomar dano" lembra do botão quando a ficha perde PV.
- **Alta Velocidade (Rogue):** botão próprio no topo das Ações de conflito.
  - Paga 10 PM e rola, com +NP no teste, uma destas três opções:
    - o ataque livre, com a arma escolhida;
    - o Impedimento, com os dois atributos escolhidos;
    - o Objetivo, com os dois atributos escolhidos.
  - Com a Heroica Caçador Silencioso e uma arma das categorias arco, lança ou arremesso, o ataque livre soma 5 × NP de dano.
- `efeitos.ts`: as três Skills passam de lembrete para automática, com a nota nova.

## Decisões pequenas (trocáveis)

1. Para o Foco, o teste é "aberto" quando não tem DL nem é oposto.
2. A Lição Dolorosa fica no card Estudar, e não na janela "Tomar dano", porque o "Tomar dano" não sabe quem causou o dano.
3. O Impedimento e o Objetivo da Alta Velocidade deixam escolher os dois atributos, porque o livro não fixa o par.

## Conferência

- `tsc -b`, `eslint` e `prettier` nos arquivos mexidos, e `vite build`, todos sem erro.
- A API não mudou.
- Nenhuma tela foi aberta no navegador.
