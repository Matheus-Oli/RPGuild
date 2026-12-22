# Fabula Ultima — Passo 14: Atlas Natural Fantasy

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do passo 13 (que está só em commit local, sem push). Texto lido no PDF da Jambô (Atlas Natural Fantasy, PT-BR, p. 109–169 do livro). O Matheus foi dormir e deixou o passo para a sessão fazer sozinha; as decisões abaixo seguem as respostas dele e as opções recomendadas do coordenador.

## O que entrou

- 4 classes (Floralista, Gourmet, Invocador, Mercador), com Free Benefits e 5 Skills cada; 21 Poderes Heroicos novos.
- 10 Peculiaridades novas, com contadores e escolhas.
- 15 Atividades de Acampamento, com benefício para o aliado pela API.
- 7 famílias de armas personalizadas (14 armas, básicas e raras).
- 18 Personagens Clássicos (10 soltos, Amigos de Infância e Brigada da Cozinha) e um passo do assistente.
- Glossário, especificação, estado atual e READMEs.

## Decisões

1. **Chaves da mesa:** classes e Poderes Heroicos sempre disponíveis; Peculiaridades em `fu.quirks` (do passo 13); Atividades de Acampamento em `fu.campActivities` (nova). O card Acampamento também aparece com a Peculiaridade Big Bro.
2. **"13 Peculiaridades novas" eram 10:** Arma Antiga, Desperto, Fera Falante, Grimório Misterioso, Herdeiro Relutante, Irmãozão, Oficina Itinerante, Pária Feérico, Sobrevivente e Um Sonho Longo. Amaldiçoado, Voo, Arbóreo, Cerne Elemental e Robô já existiam no passo 13 (mesmas regras).
3. **Floralista:** card Jardim (magissemente plantada, Relógio de Germinação de 4 seções, Plantar por 20 PM, Fim do turno com o efeito da seção exata, Enxerto, Dedo Verde ±1, Remover com Árvore da Vida). O motor aplica Resistência, imunidade a condição e dado um passo maior da magissemente plantada; dano, cura e condições em inimigos viram texto com os números calculados (NP e bônus do nível 30). O jardim limpa no "Fim da cena".
4. **Gourmet** (só na própria ficha, como o Matheus pediu): card Receitas com ingredientes (nome e sabor), 15 combinações gravadas no primeiro d12, Preparar iguaria (2 ou 3 ingredientes; 4 uma vez por cena com Rodízio; um só efeito 5 e um só 12), comprar ingrediente (10 z sorteado, 20 z à escolha). Aplicar a iguaria nos outros e os efeitos nos inimigos fica à mão. Sorteios (sabor d6, efeito d12, Colheita, Exploração) rolam no servidor e entram no histórico, com a opção de digitar.
5. **Invocador:** mananciais da cena marcados pelo jogador na ficha (resposta do Matheus), invocações liberadas pelo NP, botão por invocação (5 MP, +10 por alvo extra de Invocações Conectadas) com dano e cura já com os bônus dos níveis 20 e 40 e o NP de Expandir Manancial.
6. **Mercador:** Pontos de Comércio máximo NP + 3, +NP + 1 ao descansar (botão), Verdadeiro Tesouro uma vez por sessão, lista de assentamentos com prosperidade e os efeitos de 10, 15 e 20 ou mais. Começa com 2 pontos na criação.
7. **Poderes Heroicos:** os 21 cadastrados; ids de classes do Techno (`esper`, `mutant`, `pilot`) reservados (os requisitos valem no passo 16). Automatizados: Dosagem Precisa (PV e PM até 150%; volta ao máximo no "Fim da cena"), Manancial Interior (Resistência ao tipo do manancial; manancial extra), Muralha de Espinhos (Resistant a light e poison), Rodízio, Especialidade da Casa (escolha de três efeitos), Cloromancia Maior e Dedo Verde (marca de uso). O resto é lembrete.
8. **Peculiaridades automatizadas:** Sobrevivente (+5 PV e PM; itens marciais ou +2 PI), Fera Falante (+2 Defense e Magic Defense sem armadura), Herdeiro Relutante (+1.000 z ao escolher), contadores (Desperto 0–6, Grimório 0–10, Exaustão 0–10, Últimos Adeuses 0–10), Arma Antiga abre o criador de arma personalizada, Oficina Itinerante só deixa escolher com Gourmet ou Tinkerer.
9. **Atividades de Acampamento:** conhece 2 (3 com Irmãozão), faz 1 por descanso (2 com Irmãozão). "Fazer" registra o benefício ativo com marca de usado; Descansar limpa. Colheita dá os ingredientes (só com Cooking) e Exploração dá IP e zenit. **Aliado recebe o benefício na ficha dele** (resposta do Matheus): `GET /api/campaigns/{id}/camp-allies` lista só ids e nomes de fichas de jogadores de outras pessoas; `POST /api/characters/{id}/camp-benefits` grava em `data.camp.active` do aliado, só para membros da mesma campanha, ficha de Fabula Ultima de jogador (não NPC), atividade da lista da API e até 40 benefícios.
10. **Armas Personalizadas:** as 14 do livro no seletor de exemplos; o tipo de dano das raras agora vem do exemplo (as raras de exemplo saíam com dano physical, também as do passo 13).
11. **Assistente:** 18 Personagens Clássicos (rótulo "Atlas Natural Fantasy"); o passo "Natural Fantasy" só aparece com Floralista, Gourmet, Mercador ou a regra de acampamento (10 ingredientes de sabor aleatório rolados no servidor, magissementes, 2 atividades). Mercador começa com 2 Pontos de Comércio em `montarFicha`.

## Limites e pendências para o Matheus

- **Push:** o passo 13 e este passo estão só em commit local. Nada foi enviado.
- **Nomes em inglês:** todos marcados "incerto" no glossário (classes ficaram "ok").
- **Cravo-Furioso:** o livro não diz a seção; assumi as seções 2 e 3. **Rosa-Serrilhada**, seção 3: segui o PDF ("dano de luz"); conferir os dois.
- **Mineradora Rabugenta:** o livro lista "Andarilho (2 níveis)" com três Skills; pus 3 níveis para fechar o nível 5.
- **Pistolas duplas de bolso (Pesquisador):** certeira e rápida (2 + 1 personalizações).
- **Dosagem Precisa:** a ficha aceita HP e MP acima do máximo (até 150%) para quem tem o poder, em qualquer cura; não distingue poção, iguaria e feitiço.
- **Benefício de aliado × Descansar:** se o aliado já descansou antes de receber, o benefício só some no próximo descanso dele; um benefício recebido antes do descanso é apagado.
- **Estoque Pessoal, Valiant Strike, Fera Falante (feitiço e armas), Poder dos Cinco Mananciais e outros:** só descritos (lembrete).
- **Oficina Itinerante:** não põe o veículo na mochila (o catálogo de veículos fica no passo 16).
- **Módulos de arma e armadura da Fera Falante:** esperam o passo 16.
- **Prosperidade dos assentamentos:** o efeito é texto; "descansar sem zenit" e "custo pela metade" não mexem no zenit sozinhos.
- **Iguarias:** o efeito não é aplicado nos aliados nem nos inimigos; o texto mostra o resultado.
- **Testes:** nenhum teste novo (regra desde 30/11/2026). tsc, eslint, prettier, o `vite build`, os 496 testes de unidade e os 435 de integração da API passam; o prerender do build completo falha no Windows (ignorado, como combinado).
