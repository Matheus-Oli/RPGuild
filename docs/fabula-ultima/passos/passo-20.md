# Fabula Ultima — Passo 20: Tour, celular, créditos, docs finais e PR

Feito em 20/12/2026, na branch `feature/fabula-ultima`, por cima do relatório do que ficou de fora (`133c100`). Decisões do Matheus para este passo: autor do aviso "The RPGuild Team", sem aviso de conteúdo de IA e sem os logos da licença.

## O que entrou

- **Tour próprio da ficha** (`character_fu`):
  - API: `Tour.FichaFu` na lista fixa (`RPGuild.Domain.Tours.Tour`), com o caso no `TourTests`. Sem migration (a lista é só código).
  - Front: `NomeDoTour` em `lib/api/tours.ts`; definição em `features/tours/definicoes/characterFu.ts` com `tourDaFichaDoFu` (16 passos) e `tourDoNpcDoFu` (11 passos), ligados em `fu/index.ts` (`tour` na definição e na variante de NPC). Os cards ganharam o `tour` (`fu-atributos`, `fu-checks`, `fu-medidas`, `fu-bonds`, `fu-classes`, `fu-equipamento`, `fu-feiticos`, `fu-conflito`, `fu-clocks`, `fu-npc`, `fu-vilao`, `fu-acoes-npc`).
  - `irAteOAlvo` e `irParaAPrimeiraAba` saíram do tour do CoC para `features/tours/dom.ts`, usados pelos dois.
- **Celular:** o topo fixo da ficha de NPC mostrava IP e FP (que o NPC não tem); agora mostra "UP" (Ultima Points) só quando é Villain (`cards/Medidas.tsx`).
- **`/creditos`:** seção "Fabula Ultima" em inglês com o aviso da seção 6 da licença ("RPGuild is an independent production by The RPGuild Team and is not affiliated with Need Games or Rooster Games…"), a linha "RPGuild requires the Fabula Ultima Core Rulebook." e o link do PDF da licença, mais um parágrafo em português.
- **Docs finais:** especificação (seção do passo 20, linha 20 "Feito", roteiro de conferência do sistema inteiro, avisos "sem push" dos passos 18 e 19 retirados), glossário (seção do passo 20), `estado-atual.md` (passos 18 a 20 e as pendências) e os READMEs (tour `character_fu`, créditos).

## Como foi verificado

- Tela (local: API com o Postgres do Docker, Vite, navegador do app, conta de teste local):
  - NPC ("NPC ou Vilão") no PC, claro: o tour abriu sozinho e passou pelos 11 passos.
  - Ficha completa (Personagem Clássico Feiticeiro Vermelho) no PC, claro: 15 passos (o do topo é pulado no PC).
  - Ficha completa em 375 px, escuro: 16 passos; o tour trocou de aba sozinho (HP e conflito, Personagem, Classes, Equipamento, Magia). Sem rolagem horizontal em nenhuma das sete abas. Alerta da rolagem (Check frequente) legível acima dos botões. Clock criado na seção Clocks da campanha e visto no card da ficha. Assistente de criação aberto em 375 px.
  - NPC em 375 px, claro: topo, abas e tour.
  - `/creditos` no PC, claro.
  - Console: só o aviso antigo do SignalR ao trocar de página.
- API: `dotnet test`: 497 unitários (um a mais, o caso `character_fu` do `TourTests`) e 435 de integração, todos passando. Front: `tsc -b`, `eslint .`, `prettier --check .` e os dois `vite build` sem erros. Sem testes novos além do caso na lista de tours.

## Decisões tomadas fora da lista

1. **Licença por link, sem cópia em `web/public`:** a seção 6 aceita "a copy or a working link". Baixar o PDF pede a sua confirmação antes, então ficou só o link. Recomendo manter assim; se quiser a cópia no site, é só pedir.
2. **Abreviação "UP"** no topo do celular do Villain (ao lado de HP e MP), como "IP" e "FP" no PJ. Recomendo manter.
3. **Os helpers de aba do tour foram para `dom.ts`** (antes eram locais do tour do CoC). Recomendo manter.
4. **Parágrafo em português** em `/creditos`, como nos outros sistemas, dizendo que as dicas são nossas e que é preciso ter o livro básico. Recomendo manter.

## Pendências da licença

- **Aviso de conteúdo de IA:** risco de descumprir a seção 6 da licença, que pede esse aviso; ficou de fora por decisão do Matheus.
- **Seção 7** (a obra não pode se associar a outras marcas): o RPGuild tem D&D e Call of Cthulhu no mesmo site e na mesma página de créditos. Não foi avaliado com a Need Games.
- **Nomes PT-BR da Jambô no bestiário:** as criaturas usam os nomes da edição brasileira (marca da Jambô, fora da licença da Need Games). Vale decidir se ficam ou se trocam pelos nomes em inglês.

## Pontos de atenção

- No celular, o card destacado pelo tour fica com o topo por baixo do topo fixo da ficha (comportamento da página de ficha, igual no CoC).
- Na ficha de NPC no celular, o nome longo quebra no meio da palavra ("FEITICEI-RA") porque divide a linha com o selo "Ficha de NPC" e o lápis (página de ficha, todos os sistemas).
- No rodapé do site em 375 px, o botão "Bandeja" cobre parte do link "Ver Créditos" (vale para todos os sistemas).
- `scripts/prerender.mjs` continua quebrando no Windows (erro antigo do script).
