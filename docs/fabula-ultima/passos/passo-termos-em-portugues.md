# Fabula Ultima: tela em português

Pedido do Matheus (20/12/2026): tudo em português, com os termos dos livros da Jambô.

## O que mudou

- Assistente, ficha, NPC, bestiário, bandeja, relógios, veículos, regras da mesa, tour e mensagens da API: classes,
  poderes, feitiços, itens, armas, qualidades e os três Atlas com o nome do livro. Siglas: DES, AST, VIG, VON, PV, PM,
  PI, ND, RA e NP.
- Os `id` gravados no `data` continuam em inglês e iguais. Sem migration.
- Fichas antigas guardam uma cópia do nome em inglês de classes e itens. `fu/nomesSalvos.ts` troca pelo nome do livro ao
  abrir, só quando o nome é o original do catálogo; nome escrito pelo jogador fica como está.
- `fu/textos.ts` tem os nomes dos tipos de dano (`NOME_DO_DANO`, `deDano`).
- Caixas nativas: não havia mais nenhum `<select>`; as telas já usam o componente `Escolha`.

## Limites

- Rolagens antigas do histórico mantêm o texto da época ("DEX + DEX"). As novas saem em português.
- `/creditos` mantém o aviso oficial da licença em inglês.
- **Licença:** a seção 3 libera a terminologia do Core Rulebook e das publicações oficiais da Need Games e da Rooster
  Games; o trecho não cita a tradução da Jambô. Vale confirmar com a editora antes de divulgar.

## Verificação

- API: 497 testes unitários e 435 de integração, sem falhas.
- Front: `tsc`, ESLint, Prettier e build do Vite sem erros. O `prerender.mjs` falha no Windows (caminho `c:` no `import`),
  com ou sem esta mudança.
- Tela conferida com banco local: ficha de jogador, ficha de NPC, campanha, Novo NPC, assistente, bandeja e celular (390 px).
