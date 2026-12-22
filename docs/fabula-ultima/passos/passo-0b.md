# Fabula Ultima — Passo 0b: especificação conferida com o livro básico

Feito em 15/12/2026, na branch `feature/fabula-ultima`. Só documentação; nenhum código mudou.

## O que entrou

- `docs/fabula-ultima/especificacao.md` conferida com o livro básico da Jambô (`Fabula ultima_livroBase.pdf`), com as
  páginas do livro em cada seção de regras.
- Quatro inclusões no escopo e no roteiro: veículos, fabricação, bestiário pronto e Clocks compartilhados.
- `docs/fabula-ultima/glossario.md`: tabela PT-BR ↔ inglês, com os termos incertos marcados.

## Correções na especificação

| Antes                                            | Agora (livro básico)                                                                                        |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Fabula Points: 3 a cada sessão (ou o que sobrou) | 3 ao criar o personagem; quem começa a sessão com 0 ganha 1 (p. 96, 165)                                    |
| Fumble: só a Opportunity da oposição             | Também dá 1 Fabula Point ao PJ (p. 40)                                                                      |
| Group Check: apoio contra "uma Difficulty"       | Support Check contra 10, +1 por apoio que passa e a maior força de Bond entre eles (p. 50)                  |
| Opposed Check: empate empata ou repete           | Empate repete; Fumble é o menor resultado e Critical o maior (p. 48)                                        |
| Initiative: o lado sai de um Check de grupo      | Group Check de DEX + INS; Difficulty do líder = maior Initiative dos adversários (p. 61)                    |
| Cada nível de classe dá uma Skill, até 10 Skills | Cada classe tem cinco Skills, algumas repetíveis com limite (SL); classe até o nível 10 (p. 160–161, 228)   |
| (não tinha)                                      | Começa com 2 ou 3 classes; no máximo 3 classes não dominadas; Heroic Skill além da Skill do 10º nível       |
| "Alguns níveis" sobem atributo                   | Só nos níveis 20 e 40, um tamanho, até d12 (p. 227)                                                         |
| Zenit: 500 menos o equipamento                   | 500 para o equipamento básico; o que sobra soma com 2d6 × 10 (p. 164–165)                                   |
| Clocks de 4, 6, 8, 10 ou 12 seções               | De 4 a 12, com a conta de avanço por margem (3+ e 6+) e Opportunity (p. 52–53)                              |
| Itens de IP: "Elixir, Remedy, Tonic etc."        | Elixir (3, 50 MP), Remedy (3, 50 HP), Tonic (2, status), Elemental Shard (2), Magic Tent (4); 10 zenit/IP   |
| Rank do NPC "multiplica HP e ações"              | Elite e Champion com as contas do livro (p. 295)                                                            |
| Defense e Magic Defense sem dizer qual dado      | Dado atual de DEX e de INS; HP e MP usam o dado base e nunca mudam com status (p. 163)                      |
| Afinidades listadas sem precedência              | Vulnerable + Resistant se anulam; Immune vence os dois; Absorb vence todas (p. 92)                          |
| Itens marciais por classe sem lista              | Darkblade, Fury, Guardian, Sharpshooter e Weaponmaster, com o que cada uma libera (p. 164)                  |
| Sorteador: rolar de novo com Fabula Point        | Invocar Trait rola de novo (quantas vezes pagar); invocar Bond soma a força, uma vez; nada depois de Fumble |

Também entraram: Projects do livro básico (p. 134), transporte e serviços (p. 124), as regras opcionais do livro
(Success at a Cost, invocar falhas, escolha compartilhada de atributo), o capítulo 5 (bestiário) e as categorias de
armas pelos nomes do livro.

## Roteiro

Passou de 16 para 22 linhas (0, 0b e 1 a 20). Novos ou mudados:

- **10. Clocks compartilhados:** Clocks da campanha, do mestre, vistos por todos em tempo real (API, migration,
  SignalR e card). Fica cedo porque não depende de classes.
- **12. Projects e transporte** do livro básico.
- **15. Materiais e fabricação** do Natural Fantasy (separado das classes do Atlas).
- **17. Veículos** do Techno Fantasy (veículos do Pilot, batalhas em escala de veículo, Veículo de Grupo).
- **19. Bestiário pronto:** os NPCs do capítulo 5 como modelo para o mestre (vilões dos Atlas a confirmar).
- Opus continua só no passo 5 (motor das classes).

## Verificação

Só docs. Conferido no texto extraído do PDF (`pdftotext`), página a página, nas seções citadas.

## Decisões tomadas fora da lista

- **Glossário num arquivo próprio** (`glossario.md`), e não dentro da especificação, para crescer a cada passo.
- **Textos exatos da seção 3 da licença:** como a fonte é a tradução, as dicas serão resumos nossos em português; o
  texto exato em inglês só se houver fonte em inglês.
- **Clocks compartilhados no passo 10**, logo depois do conflito na ficha.
- **Vilões prontos dos Atlas e Exemplos de Chefes** ficam a confirmar no passo 19.

## Para o Matheus conferir

- O glossário, principalmente os **incertos**: Virtuoso → Chanter, Sucesso custoso → Success at a Cost, Cena de
  interlúdio → Montage scene, Poderes de NPC → NPC Skills, e os termos de veículos e fabricação dos Atlas.
- O roteiro de passos (continua "a confirmar").
