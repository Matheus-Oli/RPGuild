# Fabula Ultima — Passo 16: Atlas Techno Fantasy (classes, opções e Tecnosferas)

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do passo 15. **Os passos 13, 14, 15 e 16 estão só em commits locais: nada foi enviado (sem push).** As decisões seguem as respostas do Matheus (16.1=A, 16.2=A, 16.3=A, 16.4=A, 16.5=B, 16.6=B) passadas pelo coordenador.

## O que entrou

- **Classes Esper, Mutant e Pilot** (`classes/esper.ts`, `mutant.ts`, `pilot.ts`, `livro: 'techno-fantasy'`) com Free Benefits e as cinco Skills de cada uma, e **18 Heroic Skills novas** (`heroicas.ts`). Os requisitos que estavam reservados no passo 14 passam a valer.
- **Card "Atlas Techno Fantasy"** (`cards/Techno.tsx`): Dons Psíquicos do Esper (9 dons, "Usar" cobra 5 MP × seções do Relógio Mental, mínimo 5, e avança o relógio), Relógio Mental (0 a 4, zera no fim da cena), terioformas do Mutant (12 formas; manifestar custa um terço dos PV atuais; até 2, ou 3 com Greater Theriomorphosis; estender por 10 MP; encerrar) e o lembrete do Pilot.
- **11 Peculiaridades novas** (Agitator, Planet Augur, Diabolist, Fugitive Experiment, Cognitive Ghost, Prodigy Inventor, Thousand Faces, Neo-Human, Repentant Officer, Enigmatic Relic, Xiphosymbiosis), com os seletores novos no card Atlas (neo-humano e fantasma cognitivo) e o uso único que volta por cena.
- **14 armas personalizadas** do Techno (7 famílias, básica e rara, 2 mutáveis) em `atlas/armasPersonalizadas.ts`.
- **Tecnosferas** (`techno/tecnosferas.ts`, funções puras):
  - **16.1:** seletor do modo em Regras da mesa (Desligado, Completo, Integradas, Só mnemosferas, Só hoplosferas), chaves `fu.technospheres.*`.
  - **16.3:** lista fixa de 15 classes recomendadas para mnemosferas, mais **uma classe extra** que o mestre escolhe em Regras da mesa (`fu.technospheres.extraClass:<id>`). O Arcanist fica fora da lista.
  - **16.4:** nos modos Completo e Só hoplosferas o equipar **bloqueia** arma que não é personalizada e escudo; os ajustes do modo valem (+5 PV e PM com mnemosferas, armas marciais liberadas com hoplosferas) e a ficha mostra avisos (espaço estourado, poder repetido, limite de integradas).
  - Card "Tecnosferas" (`cards/Tecnosferas.tsx`): mnemosferas (poderes até nível 5, Heroic Skill ao dominar, valor 500 + 300 × nível), 36 hoplosferas, espaços α/β/γ/δ com encaixe nos itens, integradas (limite 1 + nível/15) e o perfil da mesa.
  - Motor: SL e Heroic Skills das mnemosferas ativas; hoplosferas em Defense, Magic Defense, Initiative, Accuracy, imunidades, afinidades, dado maior e tipo de dano da arma; Acromorphosis e Sharp no Accuracy e no dano; Placophora na Defense.
- **16.2 — Baú do grupo** (API): tabela `campaign_technospheres` (migration `TecnosferasDoBau`), `GET/POST/PUT/DELETE /api/campaigns/{id}/technospheres`, `POST .../{sphereId}/take` (baú → ficha) e `POST .../store` (ficha → baú), SignalR `TechnospheresChanged`. O mestre guarda e apaga; mestre e jogadores passam esferas entre o baú e a ficha (jogador, só a própria).

## Decisões pequenas (trocáveis)

1. **Modo e perfil:** o modo vem de `optionalRules` (chaves excludentes); a ficha guarda o `profile` e a tela sugere "Aplicar o perfil da mesa" quando diverge (o motor é puro e não conhece a regra da mesa).
2. **Equipamento restrito** vale nos modos Completo e Só hoplosferas; em "Só mnemosferas" e "Integradas" o equipamento é normal.
3. **"Interruptor" da classe extra** virou um seletor de uma classe (uma só por mesa).
4. **Coagulação:** o bônus numérico vale **por esfera** quando há 2 ou mais iguais no item (o exemplo do livro: 3 Gladiadoras = Defense +3). Resistant com 1 esfera, Immune com 2 ou mais nas elementais.
5. **Baú:** a API não confere o modo da mesa; o baú aceita até 200 esferas e 4 KB de dados por esfera; uma esfera pega da ficha de volta ao baú sai dos encaixes e das integradas; ao pegar, ganha id novo. O mestre cria no baú hoplosferas do catálogo e mnemosferas vazias (os poderes se editam depois de pegar). Ficha de NPC não vale.
6. **Armas personalizadas do Techno** usam o nome em PT-BR do livro (o inglês não está à mão); Ectorrifle forma II usa Elemental (luz) para bater o dano 7 do livro.
7. **Dons e terioformas** só cobram o custo e marcam o estado; os efeitos ficam como texto.

## Pulos e pendências

- **16.5 e 16.6 (B):** poderes do Veículo Pessoal do Pilot (módulos, estrutura) ficam no passo 17; o Familiar do Diabolista, no 18 (a Peculiaridade é só lembrete).
- **Não feitos neste passo:** itens raros do Techno (armas, armaduras, escudos e acessórios p. 80–87), Personagens Clássicos do Techno, o perfil das Tecnosferas no assistente de criação e investir nível em mnemosfera no "Subir de nível". Ficam para uma passada à parte; a ficha cobre tudo isso pelos criadores já existentes (item livre, Rare Item, mnemosferas manuais).
- Nomes em inglês dos dons, terioformas, hoplosferas e peculiaridades estão como **incertos** no `glossario.md`.
- **Nenhuma tela foi aberta no navegador**: vale uma passada visual dos cards Atlas Techno Fantasy e Tecnosferas e do baú.
- `/mnt/project-files/fabula-ultima/passos/passo-16-perguntas.md` não existe nesta máquina; segui o roteiro e as respostas do briefing.

## Como foi verificado

- Front: `tsc`, `eslint` e `vite build` limpos (`prettier --check` só acusa o `web/README.md`, que já vinha assim). Não há testes de front.
- Back: `dotnet test` 496 de unidade e 435 de integração passam (a migration roda nos testes de integração).
- **Testes novos:** nenhum (regra desde 30/11/2026).
