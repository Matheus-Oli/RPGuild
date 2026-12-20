# Fabula Ultima: o que ficou de fora (passos 6 a 19)

Feito em 20/12/2026, na branch `feature/fabula-ultima` (PR 54), por cima do passo 19 (`7d1b47f`), um commit por item.
Pedido do Matheus: "Quero incluir tudo que ficou de fora". Respostas às cinco perguntas: **1 B, 2 A, 3 A, 4 A, 5 A**.
O passo 20 não foi feito. Fonte: os PDFs dos quatro livros (edição da Jambô).

## O que entrou

- **Gerador de materiais (Natural):** as tabelas do livro (pp. 78–81: natureza por forma do corpo ou tipo e descritor por elemento e por função) substituem as listas provisórias do passo 15.
- **Arboreal (High):** aprende um Feitiço de NPC (menos Devastation). O feitiço é personalizável, o Magic Check é INS + WLP e custa 5 MP a menos sob o sol.
- **Poderes Zero Combinados (2A, regra da mesa `fu.zeroPowers.combined`, High p. 131):** Relógio Zero de 4 seções, efeitos de dupla e a API que usa o efeito e apaga os dois relógios (`GET campaigns/{id}/zero-partners`, `POST characters/{id}/zero-combined`).
- **Assistente de criação:** o passo Atlas (com as regras da mesa ligadas) tem Peculiaridade, Poder Zero e Tecnosferas (perfil do modo, três classes inatas, mnemosferas iniciais). A arma personalizada fica no passo Equipamento.
- **Itens raros dos três Atlas** (armas, armaduras, escudos e acessórios de exemplo; marcial pelo ícone do livro) e o **Omnidex** (Techno): equipado, um Estudo de 12 ou menos vale 13, exceto em Fumble (conferido no servidor).
- **Personagens Clássicos do Techno:**
  - 10 personagens solo.
  - Célula Rebelde, com mnemosferas.
  - Os pilotos M001, M002, M003 e M005, com veículo e módulos.
- **Investir o nível numa mnemosfera** (Techno p. 134/136):
  - "Subir de nível" oferece as mnemosferas, e com classes inatas dá para subir no nível 50.
  - A Heroic Skill da mnemosfera entra no nível 5.
- **Familiar do Diabolista:** rola ataque e feitiço pelo botão, com o MP dele.
- **Histórico:** a rolagem de Estudo tem o botão "O que descobri".
- **Dosagem Precisa (correção):** só quem tem o poder passa do máximo (até 150%). Corrigido também um erro antigo: um valor acima do máximo era gravado como "cheio".
- **Povoado atual (3A):** o card Equipamento ganhou o povoado e a Prosperidade dele. Com Prosperidade 10 ou mais, compras, serviços, recargas de IP, ingredientes, materiais, projetos e consertos custam a metade (arredonda para baixo). Com 15 ou mais, descansar é de graça. Os povoados do Merchant têm o botão "Estamos aqui".
- **Iguaria do Gourmet (3A):**
  - "Quem recebe" pode ser Você, Você e um aliado, ou Inimigos.
  - Para o aliado, a iguaria vai à ficha dele pela API (`POST characters/{id}/delicacies`), e ele aplica ou descarta no card HP, MP e IP.
- **Antagonista Ambiental (4A):**
  - Entra no Bestiário (aba Vilões: menor, maior e supremo), com a "Influência perceptível".
  - Um NPC pode compartilhar os Pontos de Ultima de outro vilão. O gasto é descontado da ficha de origem, e Mimesis segue com as fichas que já existem.
- **Itens antigos dos passos 6 a 9 (5A):**
  - **Duas armas** (p. 69): botão "Atacar com as duas", que faz dois ataques com HR 0 no dano. Vale com armas da mesma categoria, ou de qualquer categoria com Ambidextrous.
  - **Ambidextrous:** +5 de dano no segundo ataque, quando as categorias são diferentes.
  - **Guard:** +2 no teste oposto. O card Checks ganhou a caixa "Teste oposto".
  - **Cataclysm:** até SL × 10 MP a mais, com +5 de dano a cada 10 MP.
  - **Spellblade:** o feitiço sai pela arma, com a fórmula do Accuracy dela (+SL se tiver DEX).
  - **Arcano da Espada fundido:** o dano dos ataques sai sem tipo, e o "Tomar dano" tem a opção "Dano sem tipo". A API ganhou `noHighRoll` e `untyped` na arma do ataque.
- **Lembretes que os relatórios citavam:**
  - **Talking Beast:** +6 de dano desarmado (+10 no nível 30), Feitiço de NPC com MIG + WLP e armas personalizadas.
  - **Power of the Five Wellsprings:** depois de invocar, o atributo do manancial conta um tamanho maior até o fim da cena (a terra é à escolha).
  - **Personal Stock:** 1 Ponto de Comércio no lugar dos IP.
  - **Traveling Workshop:** põe o veículo na mochila e acha material com 1 Fabula Point.
  - **Valiant Strike:** lembrete no card Ataques.
  - **Relógios com mais de 12 seções:** a nota aparece ao criar o grupo no Bestiário.
- **Skills de ação do livro básico com botão (1B):**
  - No topo do card Ações de conflito, com custo, Check (+SL e Guard quando é oposto) e efeito.
  - São elas: Provoke, Condemn, Encourage, Persuasive, Unexpected Ally, Stolen Time, Quick Assessment, High Speed, Soul Steal, See You Later, Barrage, Crossfire, Bladestorm, Shadow Strike (rola o dado de MIG, perde o HP e ataca com dano dark) e Breach.
- **Gadgets do Tinkerer:**
  - **Alchemy:** mistura com os d20 rolados no servidor e as tabelas de alvo e efeito (p. 208–209). Soma a Secret Formula e lembra a Potion Rain, e "Aplicar em mim" aplica o efeito na própria ficha.
  - **Infusions:** no card Ataques. +5 de dano e o tipo muda; os 2 IP saem só se o ataque acertar.
  - **Magitech:** Sobreposição (10 MP), Magicanhão (2 IP, vai para a mochila e destrói o anterior) e Magisferas (3, 4 no nível 20 e 5 no 40, lançadas por 2 IP).

## Decisões pequenas (trocáveis)

1. **Três classes inatas** valem em todos os modos das mnemosferas.
2. **Tipo de dano do feitiço do Arboreal e da Talking Beast:** nasce vazio, e a pessoa escolhe.
3. **Opção do par nos Poderes Zero Combinados:** texto livre.
4. **Spellblade:** soma o par de atributos e o bônus de Accuracy da arma, os bônus de Magic Check de sempre e +SL se o par tiver DEX.
5. **Prosperidade:** a metade arredonda para baixo. A taxa da fabricação (10%, cobrada no servidor) não tem desconto.
6. **Pontos de Ultima compartilhados:** a sincronia roda quando o card Vilão do NPC que compartilha está aberto.
7. **Antagonista ambiental:** é uma ficha de vilão em branco, porque o livro não dá números.
8. **Familiar:** HP e MP dele não voltam no descanso.
9. **Duas armas:** o botão faz os dois ataques em sequência. Se o primeiro for cancelado, o segundo não sai.
10. **Infusão:** os 2 IP saem quando o ataque acerta ou quando não há Defense para comparar.
11. **Alchemy:** o dano das misturas usa o nível de quem prepara.
12. **Five Wellsprings:** o aliado aplica o tamanho maior à mão na ficha dele.
13. **Talking Beast:** os módulos de arma e armadura entram como item livre, com os números do módulo.
14. **Teste novo da iguaria:** foi apagado, porque o projeto não cria testes novos.

## Pulos e pendências

- **Dons Psíquicos e terioformas:** cobram o custo e marcam o estado, mas os efeitos continuam como texto, porque são situacionais.
- **Efeito em outra criatura** (Provoke, Condemn, Encourage, a poção em aliado ou inimigo): não é aplicado na ficha dela. O texto diz o quê.
- **Focused, Painful Lessons e o +SL do High Speed no ataque livre:** ainda não entram na fórmula.
- **Nenhuma tela foi aberta no navegador:** a conferência foi por tsc, eslint, prettier, vite build e os testes da API.

## Conferência

- Front: `tsc -b`, `eslint` e `prettier` nos arquivos mexidos, e `vite build` sem erro.
- API: `dotnet build` sem erro, 496 testes de unidade passando e os testes de integração (resultado na mensagem do PR).
