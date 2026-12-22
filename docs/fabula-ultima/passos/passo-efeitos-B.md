# Fabula Ultima: efeitos automáticos, passo B (terioformas e dons na própria ficha)

Feito em 21/12/2026, na branch `feature/fabula-ultima` (PR 54), por cima do passo A (`682ff8c`). Só no front.

## O que entrou

### Terioformas (Mutante)

- **Eletrófora, Pirófora, Pneumófora e Toxicófora:** todo o dano de ataques e feitiços vira raio, fogo, ar ou veneno.
  - A ordem de prioridade do tipo é: terioforma, hoplosfera, Damage Change, arma.
- **Polípoda:** os ataques desarmados mostram "Multi (3)" no card Ataques.
  - O site não guarda o multi. Por isso é um aviso, como no ataque com duas armas.
- **Anfíbia:** toda recuperação de PV soma 5, em `recuperar`.
  - Isso vale para poção, cura, botão "+" do PV e absorção.
  - A opção de tirar uma condição continua como texto.
- **Arpátida:** caixa "Algum alvo em crise" no card Ataques e nos feitiços com dano, com +5 de dano.
- **Dinamotéria e Taquitéria:** no "Aplicar num relógio" do mestre, o sucesso num Check com VIG ou DES soma "1 (Dinamotéria)" ou "1 (Taquitéria)".
  - Para isso, o modal lê a ficha de quem rolou.
  - Vale para a rolagem do histórico. Nos pedidos de teste, a resposta não traz a ficha, então ainda não soma.
- **Biofagia:** botão no bloco Terioformas. Em crise, recupera NP × 5 PV.
  - Com a **Neurofagoida**, recupera também 4 + o NP de Teriomorfose em PM.

### Dons Psíquicos (Esper)

- **Atmo, Foto, Gravito e Termocinese:** escolha "Dom no dano" no card Ataques e nos feitiços com dano.
  - Soma +2 + as seções do Relógio Mental e troca o tipo para um dos dois do dom.
  - O PM sai e o Relógio avança só se acertar, como a infusão.
- **Escudo Psíquico:** o "Usar" mostra a Defesa e a Defesa Mágica do teste. Vale VON + 2 × seções, ou a atual, se for melhor.
- **Transferência de Vida:** em crise, o "Usar" recupera o PV na sua ficha. Fora de crise, o aviso diz que o PV vai para o aliado (passo D).
- Os dons de dano usados pelo "Usar" do bloco lembram onde escolher o dom para somar sozinho.

## Decisões pequenas (trocáveis)

1. Os números dos dons usam as seções de agora (mínimo 1), como o texto que já aparecia.
2. A Arpátida é uma caixa, porque o site não sabe se o alvo está em crise. Ela se desmarca depois de cada rolagem.
3. No feitiço, o PM do dom não entra na conta do botão "Lançar". O dom só aparece se o PM de agora paga o dom.

## Ficou para depois

- Continuam como texto:
  - a Clarividência;
  - o voo da Pterotéria;
  - as condições que as terioformas elementais causam no desarmado (passo D, em outra ficha);
  - a condição que a Anfíbia tira.
- Presença Reconfortante, Retaliação Psíquica e a Transferência de Vida no aliado vão para o passo D.

## Conferência

- `tsc -b`, `eslint` e `prettier` nos arquivos mexidos, e `vite build`, todos sem erro.
- A API não mudou.
- Nenhuma tela foi aberta no navegador.
