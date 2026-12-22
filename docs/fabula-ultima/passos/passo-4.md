# Fabula Ultima — Passo 4: Classes do livro básico

Feito em 16/12/2026, na branch `feature/fabula-ultima`.

## O que entrou

### Front (`web/src/features/fichas/sistemas/fu/`)

- `classes/`: um arquivo por classe (escolha do Matheus) com as 15 classes do livro básico, Free Benefits e as cinco Skills com o SL máximo e um resumo nosso; `classes/tipos.ts` com o formato e `classes/index.ts` com a lista `CLASSES`.
- `heroicas.ts`: as 31 Heroic Skills do livro básico com requisitos e resumo.
- `niveis.ts`: pôr e tirar nível escolhendo a Skill, Mastery no nível 10, três classes não dominadas, Heroic Skills devidas e o motivo de cada bloqueio, texto dos Free Benefits.
- Card **Classes** (`cards/Classes.tsx`), dica nova e aba "Classes" no celular; estilos em `styles/ficha-fu.css`.
- Classe livre e Heroic Skill livre, escritas à mão.

### API

Nada mudou.

## Como foi verificado

- API: `dotnet test RPGuild.sln -p:NuGetAudit=false`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Front: `tsc -b`, `eslint .`, `prettier --check .` e os dois `vite build` passando. O prerender falha no Windows (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), como antes.
- Listas, por script: 15 classes, cinco Skills cada, 75 ids únicos, 31 Heroic Skills com requisitos que apontam para classes existentes; Melee Weapon Mastery para no SL 4; a classe para no nível 10, fica dominada e libera só as Heroic Skills gerais e as do Weaponmaster.
- Tela (local, API + banco + Vite, Chrome sem janela): Orator 2 (Encourage SL 2/6) e Weaponmaster 4 (Melee Weapon Mastery repetida até SL 4/4; a opção fica desligada, "no limite"); Fury levada ao nível 10 ("Dominada", aviso "Classe dominada: escolha uma Heroic Skill", Monkey Grip escolhida; as de outras classes desligadas com o motivo). Conferido no PC (claro) e em 375 px (claro e escuro), sem erros no console.
- Nomes em inglês conferidos com a lista do sistema projectfu (Foundry VTT), que segue o Core Rulebook.

## Decisões tomadas fora da lista

- **SL máximo da edição brasileira** onde ela difere do inglês: Spellblade até 4 (inglês 3) e Condemn até 4 (inglês 6). Recomendo manter o livro que temos; dá para trocar num número.
- **A soma dos níveis nas classes só avisa** quando não bate com o nível do personagem (não bloqueia). O passo 5 liga o "Subir de nível" à classe.
- **O nível da classe do catálogo é a soma dos SL** das Skills: pôr um nível sempre escolhe a Skill; "−" numa Skill tira um nível dela e da classe (a classe não vai abaixo de 1: para tirar, use a lixeira).
- **Classe nova pede a Skill do primeiro nível logo ao entrar** (com "Cancelar").
- **Classe livre:** o `catalog` de cada Skill guarda o nome escrito à mão (o formato do `data` não muda).
- **Heroic Skills ficam no card Classes**, numa seção no fim, e aparecem quando há classe dominada ou Heroic Skill escolhida.
- **Ids** em kebab-case do nome em inglês (`weaponmaster`, `melee-weapon-mastery`).
- **"Engenhoca" virou Gadgets**, com os tipos Alchemy, Infusions e Magitech no resumo; "Infusions" ficou "incerto" no glossário.

## Pontos de atenção

- Free Benefits e Skills ainda não mexem em HP, MP, IP, Defense e Initiative (passo 5).
- Tirar um nível de uma classe dominada a faz voltar a não dominada, mas a Heroic Skill já escolhida fica na ficha (não há aviso de Heroic Skill a mais).
