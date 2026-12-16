# Fabula Ultima — Passo 5: Motor das classes e subir de nível

Feito em 16/12/2026, na branch `feature/fabula-ultima`.

## O que entrou

### Front (`web/src/features/fichas/sistemas/fu/`)

- `motor.ts`: as parcelas de HP, MP, IP, Defense, Magic Defense e Initiative com a origem (Free Benefits, Fortress, Focused, Dodge, Extra HP/MP/IP), `bonusDaFicha`, Adversity nos Checks, `bonusDoAtaque` e `bonusDoFeitico` (Accuracy, Magic Check e dano para os passos 6 e 8), itens marciais liberados, Rituals, Projects e os lembretes por estado (Crisis).
- `efeitos.ts`: a classificação das 75 Skills e das 31 Heroic Skills (automática ou lembrete, com a nota e de que estado depende).
- `regras.ts`: o `bonus` de cada conta passa a ser o da ficha (`bonusDaFicha`) quando não vem; o `subirDeNivel` antigo (só nível e XP) saiu.
- `niveis.ts`: `subirDeNivel`, `faltaNaSubida`, `classesDepoisDaSubida`, `dominadaNaSubida` e `pedeAtributo` (níveis 20 e 40).
- `testes.ts`: Adversity soma +1 na fórmula do Check com algum status.
- `cards/SubirDeNivel.tsx`: a janela de subir de nível (classe, Skill, Free Benefits da classe nova, atributo nos níveis 20 e 40, Identity e Theme, Heroic Skill da Mastery, o que falta e a prévia).
- Cards: Nível e XP abre a janela; Defesas com as parcelas ("DEX d10 · +1 · Dodge"); HP, MP e IP com a conta do máximo na dica e os lembretes em Crisis; Classes com a marca "no motor" e "Pelas classes: equipa ... marciais · faz Rituals". Estilos em `styles/ficha-fu.css`.

### Docs

- `docs/fabula-ultima/limites-do-motor.md` (novo, decisão do Matheus: como o D&D).
- Especificação: seção "Motor das classes e subir de nível (passo 5)" com a classificação de todas as Skills, linha 5 como "Feito" e o roteiro de conferência do passo.

### API

Nada mudou.

## Como foi verificado

- API: `dotnet test RPGuild.sln`: 496 unitários e 435 de integração passando. Sem testes novos (regra do projeto).
- Front: `tsc -b`, `eslint .`, `prettier --check .` e os dois `vite build` passando. O prerender falha no Windows (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), como antes.
- Motor, por script (fora do repositório): Apostador (p. 172) dá HP 40, MP 50, IP 8, Defense 11, Initiative 0; Valquíria (p. 175) HP 58, MP 50, IP 6; Sábio (p. 175) MP 68. 75 Skills e 31 Heroic Skills classificadas, nenhum id sobrando. Do 19 para o 20 pede o atributo (d12 recusado); Guardian ao 10 pede a Heroic Skill (Monkey Grip recusada, Rampart aceita); a quarta classe não dominada é recusada e volta a valer depois de dominar uma.
- Tela (local, API + banco + Vite, no navegador do app): Apostador recriado (40 / 50 / 8 / Defense 11 com "+1 · Dodge"); subiu para o 6 com Dodge (Defense 12) e a quarta classe apareceu desligada; Veterano do 19 para o 20 com Guardian dominada, Extra HP e MIG d8 → d10 (HP 105); do 20 para o 21 com classe nova (Orator, "+1 HP · +6 MP"). Conferido no PC (escuro) e em 375 px (claro e escuro): janela, card Classes e lembrete de Adrenaline em Crisis. Sem erros novos no console (só o aviso do SignalR ao trocar de página, que já existia).

## Decisões tomadas fora da lista

- **Quais Skills são automáticas:** só as que mudam um número da ficha sem depender de alvo ou de ação (Fortress, Focused no MP, Dodge, Melee e Ranged Weapon Mastery, Magic Artillery, Adrenaline; Heroic: Extra HP, MP e IP, Powerful Strike, Shot e Spell, Adversity, Ambidextrous). As de ação (+SL num Check de uma ação) ficam como lembrete. Recomendo manter; dá para promover uma Skill mudando uma linha em `efeitos.ts`.
- **Adversity soma +1 em todo Check pela ficha** (inclusive Initiative e, no passo 6, Accuracy), já na fórmula. Recomendo manter (é "todos os testes" no livro).
- **Dodge:** até o passo 6 só o escudo equipado desliga; armadura nenhuma conta como marcial.
- **A origem do bônus aparece na dica** (`title`) do máximo de HP, MP e IP e na linha de baixo de Defense, Magic Defense e Initiative ("DEX d10 · +1 · Dodge").
- **Lembretes em Crisis** no card HP, MP e IP (lista curta embaixo do limite da Crisis).
- **Marca "no motor"** ao lado das Skills e Heroic Skills automáticas, com a dica do que entra na conta.
- **Subir de nível numa janela** (como o "Recuperar entre sessões" do CoC), com Identity e Theme já preenchidos e a prévia do que muda. A Heroic Skill da Mastery é escolhida na própria janela (também dá a livre, escrita depois no card).
- **Classe livre no subir de nível:** só as que já existem (sobem um nível; a Skill se escreve no card). Classe livre nova continua pelo card Classes.
- **O campo Nível continua editável** à mão e o card Classes continua com "Pôr um nível": a janela é o caminho com as regras, não o único.

## Pontos de atenção

- Accuracy, Magic Check e dano já saem do motor, mas só aparecem na tela com o equipamento (passo 6) e os feitiços (passo 8): os passos devem usar `bonusDoAtaque` e `bonusDoFeitico`.
- O passo 6 precisa ligar `armaduraMarcialEquipada` ao catálogo e somar armadura e escudo no `Bonus` (Defense, Magic Defense, Initiative), junto com o `bonusDaFicha`.
- O app não sabe quando a sessão acabou: com 20 XP dá para subir dois níveis seguidos (no livro, um por sessão).
