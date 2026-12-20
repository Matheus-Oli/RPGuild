# Fabula Ultima — Passo 13: Atlas High Fantasy

Feito em 20/12/2026, na branch `feature/fabula-ultima`. Texto lido no PDF da Jambô (Atlas High Fantasy, PT-BR, p. 106–152). Respostas do Matheus às 13 perguntas em 20/12/2026.

## O que entrou

- 4 classes (Virtuoso/Chanter, Commander, Dancer, Symbolist) e 24 Heroic Skills novas.
- Card "Atlas High Fantasy": Danças, Símbolos, Versos (escalas e tons), Peculiaridade, Poder Zero.
- Armas personalizadas (montador, exemplos do livro, Trocar de forma) no Inventário.
- Regras da mesa `fu.quirks`, `fu.zeroPowers`, `fu.customWeapons`.
- 18 Personagens Clássicos do Atlas no assistente.
- Glossário e especificação atualizados.

## Decisões

1. **Chaves da mesa independentes** (1A). Classes e Heroic Skills sempre disponíveis; a seção de Peculiaridade, a de Poder Zero e o botão de arma personalizada só aparecem com a respectiva chave. Afinidades de uma Peculiaridade já gravada continuam valendo no motor se a regra for desligada depois.
2. **Nomes em inglês deduzidos** (2A), marcados "incerto" no glossário.
3. **Dancer: HP ou MP** guardado em `classes[].choice` (3A); o motor soma o escolhido (padrão HP).
4. **Heroic Skills do Atlas são lembretes**; novos campos de catálogo `minimo`, `nivel` e `livro`.
5. **Peculiaridades:** automatizadas só Revenant, Robot, Elemental Core e Arboreal (afinidade/imunidade); o resto é texto.
6. **Poder Zero:** o Relógio Zero é contador manual de 0 a 6; Poder Desperto é caixa de marcar; botão "Aposta" rola 3d6 (par/ímpar). **Poderes Zero Combinados ficaram de fora.**
7. **Armas personalizadas:** Defense Boost e Magic Defense Boost somam no motor com a arma equipada; "conta como escudo" e Quick (ataque com duas armas) são lembrete; Shifting cria duas formas ligadas. Marcial confirmado pela imagem da p. 108 (Magic Defense Boost, Powerful e Quick; Defense Boost não).
8. **Escalas e tons** dividem um limite só (SL de Magichant + 1); Símbolos: 2 × SL de Symbolism; Danças: SL de Dance.
9. **Personagens Clássicos do Atlas** (Q13 = B): nenhum passo do roteiro cobria, então entraram agora (14 de p. 132–134 e 4 da Banda, p. 135). Os Clássicos dos outros Atlas ficam com os passos 14 e 16.
10. **"Paso Doble"** exige Me Acompanhe (o "Eu Conduzo" do livro é escorregão de tradução).

## Pendências para o Matheus

- Conferir os nomes em inglês "incertos" no livro em inglês.
- Poderes Zero Combinados (opção complexa do livro) não foram feitos.
- Magia de NPC do Arbóreo não é modelada.
- O assistente de criação **não oferece** Peculiaridade, Poder Zero e arma própria (ficam na ficha, pela regra da mesa). Dizer se quer no assistente.
- Irmã Mais Velha Durona: o livro lista 3 níveis de Virtuoso com só Magicanto e Barreira Sonora; ficou Magicanto 2 e Barreira Sonora 1.
- Dancer nos Clássicos fica em HP; trocar no card Classes.
- Conferência visual no navegador não foi feita (só tsc, eslint, prettier).

## Como foi verificado

`tsc`, `eslint` e `prettier` no front; testes unitários da API (496) rodados e verdes; os de integração (Docker) não foram rodados, a API não mudou. Sem testes novos.
