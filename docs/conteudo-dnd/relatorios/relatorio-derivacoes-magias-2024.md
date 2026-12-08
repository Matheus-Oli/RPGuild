# Relatório de derivações — magias 2024 (lote 8)

Gerado a partir do markdown SRD 5.2.1 (`07_Spells.md`) com os campos numéricos conferidos contra o 5e-database 2024. Tudo abaixo foi resolvido à mão ou merece conferência.

## Contagem

- 339 magias: nível 0: 27, nível 1: 57, nível 2: 57, nível 3: 42, nível 4: 34, nível 5: 38, nível 6: 31, nível 7: 20, nível 8: 17, nível 9: 16
- Com salvaguarda: 134; com jogada de ataque: 19; com área: 79; com dano estruturado: 99; com cura estruturada: 10; com `activation` (efeito aplicado pelo motor): 34.

## Texto incompleto nas duas fontes

- **Telecinesia**: o markdown e o 5e-database cortam a frase final ("such as manipulating a simple tool,"). Completei com a continuação do SRD 5.1, igual no 5.2.1: "abrir uma porta ou um recipiente, guardar ou pegar um item de um recipiente aberto ou derramar o conteúdo de um frasco". Conferir no PDF do SRD 5.2.1.

## Dano que o 5e-database não estrutura ou estrutura errado (ajuste à mão)

- Dois tipos de dano na mesma magia: Faca de Gelo (perfurante + frio), Coluna de Chamas (fogo + radiante), Muralha de Espinhos (perfurante + cortante), Tempestade de Gelo (concussão + 4d6 frio fixo), Chuva de Meteoros (fogo + concussão), Muralha de Gelo (10d6 ao surgir, +2d6/nível; 5d6 no ar gélido, +1d6/nível), Mão Arcana (Punho Cerrado 5d8 energético +2d8/nível; Mão Agarradora 2d6 + mod. concussão +2d6/nível).
- Dano por projétil: Mísseis Mágicos (`perDart` 1d4+1, `darts` por nível), Raio Ardente (`perRay` 2d6, `rays`), Rajada Mística (`beams` por nível do personagem).
- Dano sem rolagem ou fixo: Guardião da Fé (20 radiante), Desintegrar (10d6+40, +3d6/nível), Dedo da Morte (7d8+30), Espada Arcana (4d12 + mod.), Lâmina Flamejante e Arma Espiritual (`addMod`).
- Tipo escolhido ou aleatório: Glifo de Proteção (`typeChoice`), Spray Prismático e Muralha Prismática (`typeRandom`, pelo d8).
- Bola de Fogo Retardada: base 12d6 + `growsPerTurn` 1d6. Tempestade da Vingança: um dano por turno (`part`).
- Truques que não são dano direto da magia: Shillelagh (dado da arma; energético opcional) e Golpe Certeiro (radiante extra a partir do nível 5).
- Desejo: o 5e-database traz 1d10 necrótico (o desgaste); removido, porque não é dano da magia.

## Cura

- Derivada do texto ("recupera Pontos de Vida iguais a XdY + modificador") e da escala "a cura aumenta em XdY". Casos à mão: Cura Completa (70, +10/nível), Cura Completa em Massa (700 dividido), Regenerar (4d8+15), Palavra de Poder: Curar (total), Oração de Cura (2d8, +1d8/nível), Conjurar Celestial (4d12 + mod., +1d12/nível).

## Salvaguarda e área

- `save` é a primeira salvaguarda citada no texto; `onSuccess: "half"` quando o texto fala em metade do dano. Ajustes: Muralha Prismática usa DES (a de CON é só a cegueira por chegar perto); Terremoto: DES sem metade (a metade é do desabamento, `part: "collapse"`).
- Áreas que o regex não lê, preenchidas à mão: Enredar e Tentáculos Negros (quadrado de 6 m), Graxa (quadrado de 3 m), Invocar Relâmpagos (esfera de 1,5 m no ponto do raio), Terremoto (círculo de 30 m), Tempestade da Vingança (círculo de 90 m). Muralhas (Fogo, Pedra, Gelo, Espinhos, Vento, Força, Lâminas, Prismática) e Tsunami ficam sem `area`: as dimensões estão no texto.
- Formas novas em `Area.shape`: `square` (quadrado no chão) e `circle` (círculo no chão).

## Termos novos (propostos, já no glossário com a nota "proposto no lote 8")

- Montaria Sobrenatural (Otherworldly Steed), Objeto Animado (Animated Object), Espírito Dracônico (Draconic Spirit): fichas que vêm dentro das magias.
- Pendor das Sombras (Shadowfell), Agrestia das Fadas (Feywild), Etéreo Fronteiriço (Border Ethereal).

## Duração e alcance "Especial"

- Criação (duração pela tabela de materiais) e Sonho (alcance especial).
