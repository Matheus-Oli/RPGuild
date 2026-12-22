# Fabula Ultima — Passo 1: ficha e motor base

Feito em 15/12/2026, na branch `feature/fabula-ultima`.

## O que entrou

### Front (`web/src/features/fichas/sistemas/fu/`)

- `dados.ts`: o `data` versão 1 com todas as chaves da especificação (classes, equipamento, feitiços etc. já existem, vazias, para os próximos passos), `lerDados` que nunca quebra e `dadosIniciais`.
- `regras.ts`: dado atual, HP/MP/IP máximos e atuais, Crisis, Defense, Magic Defense, Initiative, força dos Bonds, subir de nível simples. Bônus de classe e equipamento entram como parâmetro `Bonus`, vazio.
- Cards: Traits, Nível e XP, Fabula Points, Atributos, Status, HP/MP/IP, Defesas, Bonds e Anotações; topo fixo e abas do celular; `CamposDoPersonagem` (Traits e nível); `dicas.ts`; `resumo` ("Identity · nível N").
- Resumo do mestre na página da campanha: Identity, nível, HP e "Crisis".
- Estilos em `styles/ficha-fu.css`. O placeholder `EmConstrucao.tsx` saiu.
- `useFichaAberta` ganhou `mestre` e `mudarComoMestre`.

### API

- `FichaService`: o mestre pode fazer `PATCH` na ficha de um jogador quando o corpo é só `data.statuses` com booleanos (`SoOsStatus`). Qualquer outra chave continua 403.

## Respostas do Matheus

- Status: ligados pelo dono **e** pelo mestre (escolheu "Dono e mestre"; a recomendação era só o dono).
- XP: avisa com 10 XP e o botão gasta os 10 (a recomendada).

## Como foi verificado

- API: `dotnet test RPGuild.sln -p:NuGetAudit=false`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Front: `tsc -b`, `eslint .`, `prettier --check .` e `npm run build` (inclui o prerender, que passa no Linux) passando.
- Motor: conferido por script (MIG d10 com Weak e Poisoned vira d6; HP máx 55 com MIG d10 e nível 5; dado nunca abaixo de d6; ficha placeholder antiga abre com os padrões; Bond com as duas emoções de um par fica com uma).
- Tela (local, API + banco + Vite, Chrome): ficha criada numa campanha `fu`; PC (claro e escuro) e celular 375 px com topo fixo e abas; Bonds com Admiration e Hatred dão Força 2; o mestre liga Slow na ficha do jogador (200) e a API recusa com 403 nível, HP, nome ou status que não seja booleano.

## Decisões tomadas fora da lista

- **Nível editável direto** no card (5 a 50), além do botão "Subir de nível". Recomendo manter: o mestre pode precisar acertar um personagem que entra no meio da campanha.
- **Quantidade única para Dano/Cura/Gastar/Recuperar** (campo "Quantos pontos", padrão 1) em vez de um campo por medida.
- **Dado base pela `Escolha` em botões** (d6, d8, d10, d12), seguindo a regra de não usar `<select>`. Quer outro formato? É só dizer.
- **IP sem barra** (só número); HP e MP com barra.
- **Fabula Points com −1 e +1** e campo numérico, sem teto além de 999.
- **Layout padrão** de 12 colunas e abas do celular (Personagem, Atributos, HP e MP, Bonds, Anotações) escolhidos por mim.
- **Atributos de nível 20 e 40:** ficam editáveis a qualquer hora pela `Escolha`; a regra só entra no passo 5.
- **Glossário:** adicionei status e atributos como "ok" (nomes do livro em inglês).

## Pontos de atenção

- Os pontos de HP/MP não limitam ao máximo se o nível cai (a leitura já corta no máximo calculado).
- O mestre só liga status; ele ainda não edita HP, nível etc. da ficha de jogador (igual ao CoC, pergunta que ficou em aberto lá).
- O tour é o `character` do D&D até o passo 20.
