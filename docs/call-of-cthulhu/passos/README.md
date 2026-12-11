# Call of Cthulhu: um passo por conversa

Cada passo do sistema de Call of Cthulhu tem um documento próprio e autossuficiente, para ser feito numa
conversa separada. Para começar um passo, abra uma conversa nova no projeto RPGuild e escreva:

> Faça o passo N do Call of Cthulhu seguindo `docs/call-of-cthulhu/passos/passo-N.md`.

Os passos são feitos **em ordem**: cada documento manda conferir, antes de começar, se o anterior está "Feito"
na tabela de `docs/call-of-cthulhu/especificacao.md` e enviado para a branch `feature/call-of-cthulhu`.

| Passo | Documento                | O que entra                                                                                     |
| ----- | ------------------------ | ----------------------------------------------------------------------------------------------- |
| 0     | (feito)                  | Branch, sistema ativo, base do tema por sistema, preferência de tema, especificação             |
| 1     | (feito)                  | Ficha e motor + visual completo do tema CoC; época nas Regras da mesa                           |
| 2     | [passo-2.md](passo-2.md) | Rolagens d100: bônus e penalidade, níveis de sucesso, forçar, Sorte, oposto, combinado, pedido  |
| 3     | [passo-3.md](passo-3.md) | Criação passo a passo (características, idade, ocupação, perícias, antecedentes, equipamento)   |
| 4     | [passo-4.md](passo-4.md) | Tira o tema do CoC (visual padrão); Sanidade e saúde (dano, lesão grave, morrendo, recuperação) |
| 5     | [passo-5.md](passo-5.md) | Combate (armas, lutar, esquivar, manobras, armas de fogo) e magia (feitiços, conjurar)          |
| 6     | [passo-6.md](passo-6.md) | Fase de desenvolvimento, regras opcionais nas Regras da mesa, NPCs e criaturas                  |
| 7     | [passo-7.md](passo-7.md) | Tour, celular, `/creditos` com o aviso da Chaosium, docs finais e PR (com o "pode")             |

O passo 1 foi feito na conversa que planejou o sistema, por isso não tem documento aqui.

## O que todos os documentos têm

Objetivo, onde está no livro (páginas do PDF), resumo das regras, o que já existe no código, o que entregar,
perguntas para fazer ao Matheus com a opção recomendada, o que fica fora, como verificar, as regras de
trabalho (branch, commits, sem PR, perguntar a cada decisão, livro como fonte sem copiar texto) e o que fazer
ao terminar.

Visual: desde 09/12/2026 o CoC usa o visual padrão do site. O tema "dossiê" feito nos passos 0 e 1 sai no
passo 4.

Os resumos de regras são orientação: em dúvida, vale o livro
(`/mnt/project-files/chamado-de-cthulhu---livro-basico-7-edicao.pdf`). Se a especificação contradisser um
documento destes (porque um passo anterior decidiu diferente), vale a especificação.
