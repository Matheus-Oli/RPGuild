# RPGuild — Conteúdo D&D: especificação para o Claude Code

Este arquivo descreve **todo** o conteúdo D&D que entra no RPGuild. Ele vira os prompts da etapa "Conteúdo D&D".

**Modo de entrega (opção B, decidida em 04/12/2026):** os JSONs do seed são **gerados prontos fora do repositório** (no chat auxiliar de regras), já convertidos, traduzidos e com as contagens conferidas, e entregues em lotes. O Claude Code **não converte nem traduz**: ele cria a infra do seed, copia os arquivos entregues para `/api/seed/dnd/`, valida (seção 8) e carrega no banco. As seções 6 e 7 documentam como os arquivos foram gerados (para auditoria e para regerar).

Anexo obrigatório: `glossario.csv` (inglês → PT-BR; colunas `categoria;en;pt_br;origem;nota;tema`, separador `;`, UTF-8 com BOM, para abrir direto no Excel em português). `categoria` = tipo do registro; `tema` organiza os termos de referência (Combate, Defesa, Movimento, Sentidos, Magia, Descanso, Morte e cura, Personagem, Criaturas, Interação, Exploração, Equipamento, Condições, Unidades) e vira `tags` dos registros `rule`; nos tipos de conteúdo (magias, itens, monstros…) fica vazio. Fica em `/docs/conteudo-dnd/glossario.csv`. Os nomes de atributos, perícias, condições, tipos de dano, classes, espécies e antecedentes seguem os que a ficha já usa (`textos.ts`).

Status do glossário: **completo** (2.446 termos em 6 lotes + revisão de 04/12 + 16 propostos nos lotes de seed 7 e 8, e 1 no lote 9, e 6 no lote 10): regras e referência, classes, subclasses, espécies, antecedentes, talentos, categorias de equipamento (lote 1); 341 magias (lote 2); 318 itens de equipamento, venenos, montarias, veículos, serviços e estilos de vida (lote 3); 474 características de classe e traços de espécie (lote 4); 400 itens mágicos, incluindo os 15 do SRD 5.2.1 (lote 5); 382 monstros (lote 6). A busca no glossário ignora maiúsculas/minúsculas e trata `’` como `'`. Nomes compostos (dragões por idade e cor, "Giant X", "Swarm of X", formas de licantropos, poções e anéis de resistência, pedras Ioun, estatuetas) foram montados por partes; o gerador usa os nomes inteiros do CSV.

Versão do documento: 07/12/2026 (regras do validador ajustadas no prompt 2; ficha v2 aprovada, com o bloco `manual`, na seção 12.16; `baseRef` no item do inventário no prompt 5).

---

## 1. Decisões fixas (não mudar sem o Matheus)

| Tema | Decisão |
|---|---|
| Edições | **2024 = SRD 5.2.1** (`origin: "2024"`). **Legacy = SRD 5.1** (`origin: "legacy"`), **só o que não tem equivalente no 2024** (opção B, decidida em 04/12/2026; ver 12.14). Nada além do SRD. |
| Fontes de dados | `5e-bits/5e-database` (JSON estruturado) + `nemo-illusionist/ttrpg_srd_markdown` (texto integral do SRD). Ver seção 2. |
| Escopo | Classes, subclasses, características, espécies/raças, antecedentes, talentos, magias, equipamento, itens mágicos, **todos os monstros**, regras de referência e tabelas de apoio. |
| Idioma | Textos em PT-BR. `originalName` guarda o nome oficial em inglês. |
| Nomes de campo | Inglês camelCase (igual ao `data` da ficha). Valores de enum em inglês camelCase (`blinded`, `bonusAction`). |
| Unidades | Métrico de mesa: **1 pé = 0,3 m** (5 pés = 1,5 m), **1 milha = 1,5 km**, **1 libra = 0,5 kg**, 1 polegada = 2,5 cm, 1 galão = 4 L, 1 quartilho (pint) = 0,5 L. Distâncias em campos `...Meters` e pesos em `weightKg`. |
| Detalhe | Toda característica tem `description`. Campos de efeito (`effects`, `grants`, `resources`, `activation`) só onde o motor automatiza. Itens mágicos e talentos: todos com efeito estruturado quando mexem em números. |
| 2014 x 2024 | Registros separados. O mesmo `slug` pode existir nas duas origens. Sem vínculo `substitui`. |
| Onde fica | Seed: `/api/seed/dnd/<origem>/<tipo>.json`. Docs: `/docs/conteudo-dnd/`. |
| Banco | Tabela `system_content`: `id, system_id, tipo, slug, nome, origem, dados (JSONB), versao`. O seed mapeia o envelope (seção 3) para essas colunas. |
| Regras de trabalho | Sem testes novos. Os testes existentes continuam passando antes de cada push. Uma branch e um PR para `develop` no módulo. |

## 2. Fontes

| Fonte | Uso | Licença |
|---|---|---|
| `github.com/5e-bits/5e-database`, commit `a6212be`, pastas `src/2024/en` e `src/2014/en` | Base estruturada de todos os tipos. | Código MIT; conteúdo do SRD (CC-BY 4.0) |
| `github.com/nemo-illusionist/ttrpg_srd_markdown`, commit `b9ac7f6`, pastas `src/dnd/srd-5.2/en` e `src/dnd/srd-5.1/en` | Texto integral do SRD 5.2.1 e 5.1: glossário de regras, tabelas, o que falta no 5e-database e a **conferência**. | Código MIT; conteúdo do SRD (CC-BY 4.0) |
| PDF oficial `SRD_CC_v5.2.1.pdf` e `SRD_CC_v5.1.pdf` (dndbeyond.com/srd) | Desempate manual se as duas fontes divergirem. | CC-BY 4.0 |

**Regra de precedência:** o markdown 5.2.1 vence o 5e-database em texto e números. O 5e-database 2024 reflete o SRD **5.2**, não o 5.2.1 (ver seção 9).

**Proibido como fonte:** páginas de listagem do D&D Beyond (misturam todos os livros), Regras Básicas (`/sources/dnd/br-2024`), Unearthed Arcana, livros traduzidos protegidos. Os dois repositórios **não entram no repositório do RPGuild**; só os JSONs gerados.

## 3. Envelope comum (todo registro)

```jsonc
{
  "system": "dnd2024",          // system.slug da campanha (Legacy também é "dnd2024": é conteúdo legado dentro do mesmo sistema)
  "type": "spell",              // ver lista de tipos na seção 5
  "slug": "bola-de-fogo",       // PT-BR, minúsculas, ASCII, hífen; único por (type, origin)
  "name": "Bola de Fogo",
  "origin": "2024",             // "2024" | "legacy"
  "version": 1,                 // versão do registro; sobe quando o conteúdo muda
  "data": {
    "originalName": "Fireball",
    "description": "…",         // texto completo traduzido; markdown simples (negrito, itálico, listas, tabelas)
    "summary": "…",             // opcional: 1 frase para o "?" e para listas
    "source": { "document": "SRD 5.2.1", "section": "Spells › Fireball", "sourceIndex": "fireball" }
    // …campos do tipo (seção 5)
  }
}
```

- `source.sourceIndex` = `index` do 5e-database (ou o título do markdown, quando o registro vem só dele). Serve para auditoria e para regerar.
- Referências entre registros usam **slug** (ex.: `"classes": ["mago", "feiticeiro"]`). Nunca nome.
- Chaves que a ficha já usa ficam **iguais às de `web/src/features/fichas/sistemas/dnd2024/dados.ts`**: atributos `str dex con int wis cha`, perícias `acrobatics…survival`, condições `blinded…unconscious`, moedas `cp sp ep gp pp`, níveis de perícia `none proficient expert`.

## 4. Vocabulário comum (usado em vários tipos)

### 4.1 `effects` — o que o motor aplica

```ts
type Effect = {
  target:
    | 'ac' | 'attackRoll' | 'damageRoll' | 'abilityCheck' | 'savingThrow' | 'd20Test'
    | 'initiative' | 'speed' | 'hpMax' | 'abilityScore' | 'spellAttack' | 'spellSaveDc'
    | 'passive' | 'sense' | 'damageTaken' | 'conditionImmunity' | 'concentration'
    | 'actions' | 'speech' | 'critical' | 'carryingCapacity' | 'hitPointDice'
  side?: 'self' | 'against'                 // 'against' = rolagens feitas contra você
  mode:
    | 'bonus' | 'penalty' | 'set' | 'setMin' | 'reduce' | 'multiply'
    | 'advantage' | 'disadvantage' | 'autoFail' | 'autoCrit'
    | 'resistance' | 'immunity' | 'vulnerability' | 'ends' | 'blocked'
  value?: number | string                    // número ou dado ("1d6")
  perLevel?: number                          // por nível do efeito (ex.: exaustão)
  abilities?: Atributo[]                     // restringe a atributos
  skills?: Pericia[]
  damageTypes?: DamageTypeKey[]              // ver 5.1
  attackKind?: 'melee' | 'ranged' | 'weapon' | 'spell' | 'unarmed'
  movement?: 'walk' | 'swim' | 'climb' | 'fly' | 'burrow'
  senseKind?: 'darkvision' | 'blindsight' | 'tremorsense' | 'truesight'
  rangeMeters?: number
  requires?: { attuned?: true; equipped?: true; wielded?: true; active?: string; noArmor?: true; noShield?: true; noHeavyArmor?: true; wearingArmor?: true }
  max?: number                               // teto do valor resultante (ex.: Cinto dos Anões: CON +2, máx. 20)
  when?: string                              // condição em PT-BR; efeito com `when` é SÓ lembrete na tela, o motor não aplica
}
```

Regras: efeito **sem** `when` o motor aplica sozinho; **com** `when` vira lembrete. `requires.active` = slug de uma ativação (ex.: `furia`) que precisa estar ligada.

### 4.2 `grants` — o que o registro concede

```ts
type Grants = {
  savingThrows?: Atributo[]
  skills?: Pericia[]
  expertise?: Pericia[]
  armor?: ('light' | 'medium' | 'heavy' | 'shield')[]
  weapons?: ('simple' | 'martial' | 'martialLight' | 'martialFinesseOrLight' | string)[]   // string = slug de arma específica; martialLight = armas marciais com Leve (Monge); martialFinesseOrLight = marciais com Acuidade ou Leve (Ladino)
  tools?: string[]                              // slugs de ferramentas
  languages?: string[]                          // slugs de idiomas
  senses?: { kind: 'darkvision' | 'blindsight' | 'tremorsense' | 'truesight'; meters: number }[]
  speeds?: { kind: 'walk' | 'swim' | 'climb' | 'fly' | 'burrow'; meters: number | 'equalWalk' }[]
  spells?: { slug: string; origin?: '2024' | 'legacy'; atLevel?: number; alwaysPrepared?: boolean;
             freeCasts?: { uses: number | 'profBonus' | { ability: Atributo; min: number } | { byLevel: Record<number, number> }; recharge: Recharge };
             ability?: Atributo | 'choice' }[]
  feats?: string[]                              // slugs
  features?: string[]                           // slugs de `feature`
  resistances?: DamageTypeKey[]
}
```

### 4.3 `choices` — escolhas do jogador

```ts
type Choice = {
  id: string                                    // estável dentro do registro (ex.: "pericias")
  label: string                                 // PT-BR ("Escolha 2 perícias")
  kind: 'skill' | 'tool' | 'language' | 'ability' | 'abilityIncrease' | 'feat' | 'spell'
      | 'equipment' | 'weaponMastery' | 'expertise' | 'subspecies' | 'option'
  choose: number
  from: string[] | { filter: Record<string, unknown> }   // lista fechada ou filtro (ex.: { type: 'spell', classes: 'mago', level: 1 })
  atLevel?: number
}
```

### 4.4 `resources` e `activation` — contadores e ações com uso

```ts
type Recharge = 'shortRest' | 'longRest' | 'dawn' | 'turn' | 'none'
type Resource = {
  id: string                                    // "usos-de-furia"
  name: string
  max: number | 'profBonus' | { ability: Atributo; min: number } | { byLevel: Record<number, number> }
  recharge: Recharge
  partialRecharge?: { on: Recharge; amount: number }   // ex.: Fúria recupera 1 no descanso curto
}
type Activation = {
  id: string
  name: string
  action: 'action' | 'bonusAction' | 'reaction' | 'free' | 'special'
  reactionTrigger?: string
  cost?: ({ resource: string; amount: number } | { spellSlot: number | 'any' })[]  // tenta em ordem: 1º recurso grátis, depois espaço
  concentration?: boolean
  duration?: { amount: number; unit: 'round' | 'minute' | 'hour' } | 'untilEnded'
  effects?: Effect[]                            // valem enquanto ativo
  endsWhen?: string[]                           // ex.: ["heavyArmor", "incapacitated"]
  grants?: Grants                               // valem enquanto ativo (ex.: deslocamento de voo, Sentido Sísmico)
  area?: Area[]                                 // opções de área (Arma de Sopro: Cone 4,5 m ou Linha 9 × 1,5 m)
  save?: { ability: Atributo; dc: number | string; onSuccess: 'half' | 'none' | 'special' }   // dc pode ser fórmula: "8+con+prof"
  damage?: { type: DamageTypeKey | 'fromSubspecies'; dice?: string; byCharacterLevel?: Record<number, string> }
  tempHp?: number | 'profBonus'
  size?: string                                 // muda o tamanho enquanto ativo (Forma Grande)
}
```

Exemplo (Marca do Caçador, característica Inimigo Favorito do Patrulheiro 2024): `grants.spells = [{ slug: "marca-do-cacador", alwaysPrepared: true, freeCasts: { uses: { byLevel: {1:2, 5:3, 9:4, 13:5, 17:6} }, recharge: "longRest" } }]` e o efeito da magia (`+1d6` de dano energético em toda jogada de ataque que acerte o alvo) fica no registro da magia.

### 4.5 Distância, área, duração, custo

```ts
type Range = { kind: 'self' | 'touch' | 'distance' | 'sight' | 'unlimited' | 'special'; meters?: number; longMeters?: number }
type Area  = { shape: 'cone' | 'cube' | 'cylinder' | 'emanation' | 'line' | 'sphere' | 'square' | 'circle';   // square e circle = no chão (Enredar, Terremoto)
                sizeMeters: number; heightMeters?: number; widthMeters?: number }
type Duration = { kind: 'instant' | 'timed' | 'untilDispelled' | 'special'; amount?: number; unit?: 'round' | 'minute' | 'hour' | 'day'; upTo?: boolean }
type Cost = { amount: number; coin: 'cp' | 'sp' | 'ep' | 'gp' | 'pp' }
type Damage = { dice: string; type: DamageTypeKey; bonus?: 'abilityMod' | number }
```

## 5. Tipos e esquemas (`data` de cada tipo)

Arquivos: `/api/seed/dnd/2024/<arquivo>.json` e `/api/seed/dnd/legacy/<arquivo>.json`, com um array de registros.

### 5.1 Referência

| `type` | Arquivo | Campos de `data` além dos comuns |
|---|---|---|
| `ability` | `atributos.json` | `key` (`str`…), `abbreviation` ("FOR"), `skills` (chaves) |
| `skill` | `pericias.json` | `key` (`stealth`…), `ability` |
| `condition` | `condicoes.json` | `key`, `includes` (slugs), `effects`, `stacking?` `{maxLevel, fatalAt, removedPerLongRest}` |
| `damageType` | `tipos-de-dano.json` | `key` (`acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder`) |
| `language` | `idiomas.json` | `key`, `rare` (bool), `roll?` `{die: "d12", range: "3-4"}` (tabela de idiomas padrão, 2024), `script?`, `typicalSpeakers?` |
| `weaponProperty` | `propriedades-de-armas.json` | `key` (`ammunition finesse heavy light loading range reach thrown twoHanded versatile` + legacy `special monk`) |
| `weaponMastery` | `maestrias.json` (só 2024) | `key` (`cleave graze nick push sap slow topple vex`), `effects?` |
| `magicSchool` | `escolas-de-magia.json` | `key` |
| `alignment` | `tendencias.json` | `key`, `abbreviation` |
| `creatureType` | `tipos-de-criatura.json` | `key` (`aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead`) |
| `size` | `tamanhos.json` | `key` (`tiny small medium large huge gargantuan`), `spaceMeters`, `carryMultiplier` |
| `rarity` | `raridades.json` | `key` (`common uncommon rare veryRare legendary artifact`) |
| `action` | `acoes.json` | `key` (`attack dash disengage dodge help hide influence magic ready search study utilize`), `effects?` |
| `rule` | `regras.json` | `key`, `tags` (ex.: `["descanso"]`), `seeAlso` (slugs). **Uma entrada por verbete** do Glossário de Regras (5.2.1) e das seções de regra (5.1). |
| `table` | `tabelas.json` | `key`, `columns` (`[{key, label}]`), `rows` (array de objetos). Lista mínima na 5.2. |

### 5.2 Tabelas de apoio (`type: "table"`)

Origem 2024 (entregue no lote 2, 18 tabelas): `abilityModifiers`, `typicalDifficultyClasses`, `proficiencyBonus`, `travelPace`, `classOverview`, `pointBuyCosts`, `standardArray`, `standardArrayByClass`, `level1HitPoints`, `fixedHitPoints`, `characterAdvancement`, `startingEquipmentHigherLevels`, `multiclassSpellSlots`, `coinValues`, `spellPreparationByClass`, `magicItemCrafting`, `spellScrollCosts`, `xpBudgetPerCharacter`. A capacidade de carga está no verbete `rule` "Capacidade de Carga". Bugigangas (`trinkets`), estilos de vida, comida, hospedagem, contratados e serviços entram no lote de equipamento. Tabelas que pertencem a uma magia ou item (ex.: Varinha das Maravilhas) ficam dentro do registro dele. Origem legacy: as equivalentes do SRD 5.1 que existirem.

### 5.3 `class` — `classes.json`

```ts
{
  key: string                                  // "wizard" (index do 5e-database)
  hitDie: 'd6' | 'd8' | 'd10' | 'd12'
  primaryAbilities: Atributo[]
  savingThrows: Atributo[]
  grants: Grants                               // armaduras, armas, ferramentas
  choices: Choice[]                            // perícias, ferramentas, equipamento inicial A/B
  startingEquipment: { option: 'A' | 'B' | 'C'; items: { slug: string; qty: number }[]; coins?: Cost }[]
  multiclass: { prerequisites: { abilities: Partial<Record<Atributo, number>>; any?: boolean }; grants: Grants }
  spellcasting?: {
    ability: Atributo
    progression: 'full' | 'half' | 'third' | 'pact'
    preparation: 'prepared' | 'spellbook'     // mago = spellbook
    focus?: string                             // slug da categoria de foco
    ritualCasting?: boolean
    slotRecharge?: 'shortRest'                 // Bruxo (Magia de Pacto)
  }
  subclassLevel: number                        // 3 no 2024
  subclasses: string[]                         // slugs
  resources: Resource[]
  progression: {                               // 20 entradas
    level: number
    profBonus: number
    features: string[]                         // slugs de `feature`
    cantrips?: number
    preparedSpells?: number
    spellbookAdds?: number                     // mago: 2 por nível depois do 1
    slots?: number[]                           // índice 0 = nível 1 de magia
    pactSlots?: { count: number; level: number }
    counters?: Record<string, number | string> // class_specific: "rages": 3, "rageDamage": 2, "martialArtsDie": "1d6"…
  }[]
  spellList?: Record<number, string[]>         // nível da magia → slugs (derivada das magias; 0 = truques)
}
```

### 5.4 `subclass` — `subclasses.json`

`key`, `class` (slug), `summary`, `progression: { level, features: string[] }[]`, `alwaysPreparedSpells?: { level: number; spells: string[] }[]`, `resources?`.

### 5.5 `feature` — `caracteristicas.json`

Uma por característica de classe ou subclasse (inclui opções como Invocações Místicas e Metamagia, ver 9).

`key`, `owner: { class: string; subclass?: string; level: number }`, `optionOf?: string` (slug da característica-mãe, ex.: cada Invocação aponta para `bruxo-invocacoes-misticas`), `prerequisites?: { classLevel?: { class: string; level: number }; feature?: string; cantrip?: { class: string; dealsDamage?: boolean; attackRoll?: boolean }; text?: string }`, `repeatable?`, `featureKey?`, `effects?`, `grants?`, `choices?`, `resources?`, `activation?`.

**Campos estruturados extras (lote 7).** Quando uma característica tem mecânica que o vocabulário comum não cobre, ela ganha um campo próprio. O motor pode implementar aos poucos: o que ele não reconhece vira só texto na ficha (a `description` sempre tem a regra inteira). Agrupados:

- CA e ataques: `acFormula { base, add[], requires?, allowsShield? }`, `attacksPerAction`, `critRange`, `extraDamage`, `onHit { oncePerTurn?, with?, cost?, damage, condition?, save?, onFail?, optionalHeal? }`, `pushOnHit`, `pactWeapon`, `pactWeaponExtraAttacks`, `martialArts`, `cunningStrike` / `cunningStrikeOptions`.
- Defesa e PV: `hpBonus`, `selfHeal`, `regenWhenBloodied`, `evasion`, `deathSave`, `resistanceFromChoice`, `resistanceFromOption`, `cureCondition`, `noAdvantageAgainst`, `onReduceToZero`, `shortRestExhaustionReduction`.
- Testes: `rollBonus`, `jackOfAllTrades`, `minD20OnProficientChecks`, `jumpAbility`, `onInitiative`, `extraTurnFirstRound`, `senses`.
- Auras: `aura`, `auraEffects`.
- Magia: `spellbook`, `ritualFromSpellbook`, `swapPreparedOn`, `slotRecovery`, `pactSlotRecovery`, `spellSlotToResource`, `slotToPoints` / `pointsToSlot` (Fonte de Magia), `freeSpellbookSpells`, `spellModifier`, `damageBonus`, `damageBonusFromChoice`, `rangeBonusFromChoice`, `healingBonus`, `maximizeDamage` / `backlash` (Sobrecarga), `maximizeHealingDice`, `sculpt`, `cantripHalfDamageOnMissOrSave`, `concentrationImmuneToDamage`, `useAnySpellScroll`, `bookOfShadows`, `metamagicPerSpellWhileActive`, `freeMetamagicPerTurnWhileActive`, `innateSorceryAltCost`.
- Recursos: `shortRestRecovery`, `chargeSaveOn`, `cost` (opções com custo, ex.: Metamagia), `options` / `upgrades` (opções internas de uma característica).
- Formas e companheiros: `knownForms`, `recommendedForms` (Forma Selvagem), `familiarForms`, `familiarUpgrade`.
- Outros: `abilityIncrease` (Campeão Primordial, Corpo e Mente), `attunementSlots`, `bonusActions`, `save`, `saveDc`.

Opções de característica (Invocações Místicas, Metamagia, Golpes Astutos etc.) têm slug `<classe>-<nome>` e `owner.level` igual ao nível mínimo do pré-requisito.

### 5.6 `species` / `subspecies` — `especies.json`, `subespecies.json` (2024); `racas.json`, `subracas.json` (legacy, `type: "species"` e `"subspecies"`)

- `species`: `key`, `creatureType`, `sizeOptions` (`["medium"]` ou `["small","medium"]`), `sizeText`, `speedMeters`, `traits: { name, description, atLevel?, effects?, grants?, choices?, resources?, activation?, rerollOnNatural?, heroicInspirationOnLongRest? }[]`, `subspecies?` (slugs), `subspeciesLabel?` ("Linhagem Élfica", "Ancestral Dracônico"…). Uma escolha de subespécie é um `choice` com `kind: "subspecies"`; `choices[].recommended?` sugere uma opção (Humano → Habilidoso). Legacy acrescenta `abilityBonuses: Partial<Record<Atributo, number>>`, `ageText`, `alignmentText`, `sizeText`, `languages`.
- `subspecies`: `key`, `species` (slug), `traits` (mesmo formato), `damageType?` (ancestral dracônico, legado ínfero), `spellcastingChoice?` (escolha INT/SAB/CAR para as magias da linhagem), `abilityBonuses?` (legacy). Slug = "Rótulo: Opção" (`ancestral-draconico-preto`, `linhagem-elfica-drow`).

### 5.7 `background` — `antecedentes.json`

2024: `abilityOptions: [Atributo, Atributo, Atributo]` (o jogador aplica +2/+1 ou +1/+1/+1, máx. 20), `feat: { slug, option? }` (ex.: Iniciado em Magia com `option: "cleric"`), `grants` (perícias, ferramenta), `choices?` (Soldado: tipo de jogo), `startingEquipment` (A/B). Item do equipamento: `{ slug, qty, note? }`, `{ choiceOf: slug[], qty }` (Símbolo Sagrado) ou `{ choiceRef: idDaEscolha, qty }` (o mesmo jogo escolhido).
Legacy: `grants` + `choices` (idiomas), `feature: { name, description }`, `personality: { traits, ideals, bonds, flaws }` (listas de rolagem), `startingEquipment`.

### 5.8 `feat` — `talentos.json`

`category: 'origin' | 'general' | 'fightingStyle' | 'epicBoon'` (legacy: `'general'`), `prerequisites?: { level?: number; abilities?: Partial<Record<Atributo, number>>; anyAbility?: boolean; featureKey?: string; spellcasting?: boolean; text?: string }` (`featureKey: "fightingStyle"` = ter a característica Estilo de Luta de qualquer classe), `repeatable?: boolean`, `abilityIncrease?: { choose: number; from: Atributo[]; amount: number; max: number } | { mode: "plus2OrPlus1x2"; from; max }`, `options?` (Iniciado em Magia: lista de classe), `effects?`, `grants?`, `choices?` (`from.filter` pode usar `$idDaEscolha`, ex.: `classes: "$lista"`; `grantsAs` diz como a magia escolhida é concedida), `resources?` (`recharge: "turn"`; `alsoOn: "initiative"`), `activation?`, e marcações para o motor: `rerollDamage`, `minDieResult`, `addModToLightExtraAttack`.

### 5.9 `spell` — `magias.json`

```ts
{
  key: string
  level: number                                 // 0 = truque
  school: string                                // key da escola
  classes: string[]                             // slugs
  subclasses?: string[]                         // legacy
  castingTime: { action: 'action' | 'bonusAction' | 'reaction' | 'time'; amount?: number; unit?: 'minute' | 'hour'; reactionTrigger?: string }
  ritual: boolean
  range: Range
  area?: Area
  components: { verbal: boolean; somatic: boolean; material: boolean; materialText?: string; materialCost?: Cost; consumed?: boolean }
  duration: Duration
  concentration: boolean
  attack?: 'melee' | 'ranged'
  save?: { ability: Atributo; onSuccess: 'half' | 'none' | 'special' }
  damage?: {
    type?: DamageTypeKey; typeChoice?: DamageTypeKey[]; typeRandom?: DamageTypeKey[]   // um dos três
    bySlotLevel?: Record<number, string>       // já expandido do nível da magia até 9
    byCharacterLevel?: Record<number, string>  // truques: 1, 5, 11, 17
    addMod?: boolean; fixed?: number; extra?: boolean; optional?: boolean
    perDart?: string; darts?: Record<number, number>; perRay?: string; rays?: Record<number, number>; beams?: Record<number, number>
    growsPerTurn?: string                      // Bola de Fogo Retardada
    part?: string                              // qual parte da magia causa este dano (ex.: "appear", "turn2", "collapse")
    note?: string
  }[]
  healing?: { bySlotLevel?: Record<number, string>; addMod?: boolean; fixed?: number; divided?: boolean; full?: boolean }
  higherLevels?: string                         // texto "Usando um espaço de nível superior" / "Aprimoramento de truque"
  effects?: Effect[]                            // ex.: Escudo Arcano: +5 CA até o seu próximo turno
  activation?: Activation & { acFormula?; options?: { id; name; sizeStep?; effects }[]; endsWhen? }   // efeitos em quem recebe a magia (34 magias: Escudo Arcano, Bênção, Velocidade, Armadura Arcana…)
  summary: string                               // linha pronta: "Nível 3 de Evocação · Ação · 45 m · Esfera de 6 m · salv. DES (metade) · 8d6 fogo"
}
```

Gatilho de reação (`castingTime.reactionTrigger`) e componente material (`components.materialText`) vêm traduzidos. O que foi resolvido à mão está em `relatorio-derivacoes-magias-2024.md` (vai para `/docs/conteudo-dnd/`).

```ts
```

### 5.10 `equipment` — `equipamento.json`

Campos comuns: `key`, `kind: 'weapon' | 'armor' | 'shield' | 'gear' | 'ammunition' | 'focus' | 'tool' | 'pack' | 'mount' | 'tack' | 'vehicle' | 'poison' | 'service' | 'lifestyle'`, `categories: string[]`, `cost?: Cost`, `weightKg?: number`, `quantity?: number`, `summary` (linha pronta para listas, gerada dos números).

- **Munição**: `storage?` (slug do recipiente).
- **Foco**: `focusType: 'arcane' | 'druidic' | 'holy'`, `use?` (símbolo sagrado: segurado, usado no corpo ou em tecido/escudo).
- **Serviço / estilo de vida**: `per?: 'day' | 'mile'`, `pricesByLifestyle?` (refeição, hospedagem), `pricesBySpellLevel?` (serviço de conjuração).
- **Lança de Montaria**: `notes: ['twoHandedUnlessMounted']`.

- **Arma**: `weaponCategory: 'simple' | 'martial'`, `weaponRange: 'melee' | 'ranged'`, `damage: Damage`, `versatileDamage?: string`, `properties: string[]` (keys), `range?: Range` (alcance normal/longo em metros), `mastery?: string` (só 2024), `ammunitionType?: string`.
- **Armadura**: `armorCategory: 'light' | 'medium' | 'heavy'`, `baseAc: number`, `dexCap: null | 0 | 2` (`null` = Destreza inteira; `0` = sem Destreza), `strMinimum?: number`, `stealthDisadvantage: boolean`, `donMinutes`, `doffMinutes`.
- **Escudo**: `acBonus: 2`.
- **Ferramenta**: `toolCategory: 'artisan' | 'gaming' | 'musical' | 'other'`, `ability: Atributo`, `utilize: { description: string; dc: number }[]`, `craft: string[]` (slugs).
- **Pacote**: `contents: { slug: string; qty: number }[]`.
- **Montaria/veículo**: `carryKg?`, `monster?` (slug do bloco de monstro), `speedKmh?`, `crew?`, `passengers?`, `cargoTons?`, `ac?`, `hp?`, `damageThreshold?`.
- **Veneno** (2024): `poisonType: 'contact' | 'ingested' | 'inhaled' | 'injury'`, `save?`, `damage?`.

### 5.11 `magicItem` — `itens-magicos.json`

```ts
{
  key: string; originalName: string
  itemKind: 'armor' | 'weapon' | 'ammunition' | 'potion' | 'ring' | 'rod' | 'scroll' | 'staff' | 'wand' | 'wondrous' | 'shield'
  baseItem?: { kind: string; text: string                     // texto PT ("qualquer simples ou marcial")
               slugs?: string[]                                // armas/armaduras específicas de equipamento.json
               filter?: { weaponCategory?; weaponRange?; armorCategory?; kind?; exclude?: string[] } }
  rarity: string | 'varies' | { byVariant: Record<string, string> }
  attunement: { required: boolean; by?: string; classes?: string[]; spellcaster?: true
                speciesOr?: { species: string[]; attunedTo: string } }   // Machado dos Senhores Anões
  charges?: { max: number | string; recharge?: 'dawn'; regain?: string | 'all'; lastChargeRoll?: true }
  variantOf?: string                      // slug do item-base (+1/+2/+3, Trompa de Valhalla por metal)
  cursed?: true; consumable?: true        // consumable: poções e pergaminho
  effects?: Effect[]                      // requires.attuned quando exige sintonização; wielded (arma, munição, cajado, varinha, bastão, escudo) ou equipped
  grants?: Grants & { weaponsIfProficient?: string[] }   // Lâmina Solar
  resources?: Resource[]; activation?: Activation[]
  spells?: { slug: string; charges?: number; chargesText?: string; maxCharges?: number; castLevel?: number; dc?: number }[]
  creatures?: string[]                    // slugs de monstros invocados/citados (conferidos no lote 10)
  summary: string                         // "Arma (Espada Longa), Raro (exige sintonização)"
  description: string; source
}
```

Regras do motor:
- Em item `weapon`, `ammunition`, `staff` e `rod`, efeitos `attackRoll`/`damageRoll` valem **só para ataques com o próprio item**.
- Em `wand`, `spellAttack` vale enquanto empunhada.
- `spells[].charges` é o custo para conjurar pelo item. Com `maxCharges`, cada carga extra sobe o nível da magia em 1 a partir de `castLevel`.
- Tabelas próprias do item (Varinha das Maravilhas, Baralho Misterioso, Cinto de Força do Gigante) ficam na `description`.
- Itens com tipo sorteado ou escolhido (resistências, pedras Ioun, gigantes) usam efeito com `when` (lembrete).

### 5.12 `monster` — `monstros.json`

```ts
{
  key: string; originalName: string
  size: string | string[]                       // ["medium","small"] quando "Medium or Small"
  creatureType: string
  subtypes?: string[]                           // PT-BR: "Diabo", "Goblinoide", "Cromático"…
  swarmOf?: { size: string; creatureType: string }
  alignment: string                             // key da tendência
  header: string                                // "Dragão Enorme (Cromático), Leal e Mau"
  ac: { value: number }[]
  hp: { average: number; formula: string }       // 52, "8d8 + 16"
  speedMeters: Partial<Record<'walk' | 'swim' | 'climb' | 'fly' | 'burrow', number>>; hover?: true
  speedText: string                             // "9 m, voo 24 m (pairar)"; formas: "9 m, 12 m (só na forma de lobo)"
  abilities: Record<Atributo, number>
  savingThrows?: Partial<Record<Atributo, number>>   // só quando difere do modificador
  skills?: Partial<Record<Pericia, number>>
  initiative: { bonus: number; score: number }
  resistances?: string[]; immunities?: string[]; vulnerabilities?: string[]; conditionImmunities?: string[]
  resistancesText?: string; immunitiesText?: string; vulnerabilitiesText?: string   // linha pronta em PT-BR (inclui casos especiais)
  senses: { kind: string; meters: number }[]; passivePerception: number; sensesText: string
  languages: string                             // PT-BR: "Comum e mais um idioma", "Entende Infernal, mas não fala"
  telepathyMeters?: number
  cr: string; xp: number; xpInLair?: number; profBonus: number
  gear?: { slug?: string; name: string; qty: number }[]
  traits?: Block[]; actions: Block[]; bonusActions?: Block[]; reactions?: Block[]
  legendaryActions?: { uses: number; usesInLair?: number; intro: string; actions: Block[] }
  summary: string                               // "Fera Grande, Sem Tendência · ND 2 (450 XP)"
  description: string                           // bloco de estatísticas inteiro em markdown PT-BR, pronto para exibir
}
type Block = {
  name: string; originalName: string; description: string
  attack?: { kind: 'melee' | 'ranged' | 'meleeOrRanged'; bonus: number; reachMeters?: number; range?: Range;
             damage: ({ dice: string; average: number; type: DamageTypeKey } | { fixed: number; type: DamageTypeKey })[] }
  save?: { ability: Atributo; dc: number; onSuccess: 'half' | 'none' | 'special'; damage?: { dice; average; type }[] }
  recharge?: string                             // "5-6", "6", "shortOrLongRest"
  usesPerDay?: number; usesPerDayInLair?: number
  spellcasting?: { ability: Atributo; dc?: number; attackBonus?: number;
                   atWill?: { slug: string; castLevel?: number }[]; perDay?: Record<number, { slug: string; castLevel?: number }[]> }
}
```

No SRD 5.2.1, Vampiro e licantropos são **um bloco só**, com as formas descritas dentro dele (sem `forms`). Os monstros alimentam `companions` da ficha (familiar, montaria, companheiro) e, mais tarde, o mestre. O que foi derivado ou completado está em `relatorio-monstros-2024.md`.

## 6. Mapeamento 5e-database → formato

> Usado na geração dos JSONs (fora do repositório). O Claude Code não executa esta seção; ela fica como documentação.

Regras gerais do gerador:
1. `slug` = nome PT-BR do glossário → minúsculas → sem acento → espaços e símbolos viram `-`.
   - **Exceção `feature`**: o slug leva a classe na frente (`clerigo-canalizar-divindade`, `paladino-canalizar-divindade`), porque várias classes têm características com o mesmo nome (Conjuração de Magia, Ataque Extra, Aumento no Valor de Atributo…). Característica de subclasse usa a subclasse (`campeao-critico-aprimorado`).
   - Nomes compostos do 5e-database ("Draconic Ancestor: Black", "Eldritch Invocation: Agonizing Blast", "Channel Divinity (2/rest)") são traduzidos por partes com o glossário: "Ancestral Dracônico: Preto" → `ancestral-draconico-preto`. Se ainda assim dois registros do mesmo tipo e origem caírem no mesmo slug, o gerador para e lista.
2. `name` = PT-BR do glossário. Termo fora do glossário: o lote para e os termos novos vão para aprovação do Matheus.
3. `key` = `index` do 5e-database convertido para camelCase quando for enum (ex.: `two-handed` → `twoHanded`, `skill-sleight-of-hand` → `sleightOfHand`, `very-rare` → `veryRare`).
4. Texto (`desc`/`description`/`higher_level`) → traduzir (seção 7) → `description`/`higherLevels`. Juntar arrays de parágrafos com `\n\n`.
5. Unidades: converter em campos e em texto (seção 7.3).
6. Referências `{index, name, url}` → slug do registro alvo, via tabela `index → slug` montada antes.

| Tipo | 2024 (`src/2024/en`) | Legacy (`src/2014/en`) | Observações |
|---|---|---|---|
| ability | `Ability-Scores` | `Ability-Scores` | `description`/`desc` |
| skill | `Skills` | `Skills` | |
| condition | `Conditions` + markdown `08_RulesGlossary` | `Conditions` | `effects` à mão a partir do texto (15 por origem; ver 5.1 e o piloto aprovado) |
| damageType | `Damage-Types` | `Damage-Types` | |
| language | `Languages` | `Languages` | 2024: `is_rare`, `note`; legacy: `type`, `typical_speakers`, `script` |
| weaponProperty / weaponMastery | `Weapon-Properties`, `Weapon-Mastery-Properties` | `Weapon-Properties` | |
| magicSchool, alignment | `Magic-Schools`, `Alignments` | idem | |
| rule | markdown `08_RulesGlossary.md` (um verbete = um `####`) + `01_PlayingTheGame.md` | `Rule-Sections` + `Rules` | 2024 não tem Rules no 5e-database |
| table | markdown (seção 5.2) | markdown 5.1 | converter tabelas markdown em `columns/rows` |
| class | `Classes` + `Levels` (sem `subclass`) + markdown `03_Classes/*` (tabela de características) | `Classes` + `Levels` | `class_specific` → `counters` em camelCase; `spellcasting` dos níveis → `slots`/`cantrips`/`preparedSpells`; bruxo → `pactSlots` |
| subclass | `Subclasses` + `Levels` (com `subclass`) | `Subclasses` + `Levels` | |
| feature | `Features` + markdown `03_Classes/*` e `14_Glossary` (Class Feature Options) | `Features` (usa `parent` → `optionOf`) | ver lacunas 9.2 |
| species / subspecies | `Species`, `Subspecies`, `Traits` | `Races`, `Subraces`, `Traits` | traços entram inline em `traits` |
| background | `Backgrounds` + markdown `04_CharacterOrigins` | `Backgrounds` | |
| feat | `Feats` | `Feats` | `type` → `category` (`fighting-style` → `fightingStyle`, `epic-boon` → `epicBoon`) |
| spell | `Spells` | `Spells` | 2024 não tem `dc` nem `area_of_effect`: **derivar do texto** (seção 6.1) |
| equipment | `Equipment` + `Equipment-Categories` + `Poisons` + markdown `06_Equipment` (montarias, veículos, serviços) | `Equipment` + `Equipment-Categories` | ver lacunas 9.2 |
| magicItem | `Magic-Items` + markdown `10_MagicItems` | `Magic-Items` | 2024: faltam 15 itens do 5.2.1 (seção 9.1) |
| monster | markdown `12_MonstersA-Z` + `13_Animals` (texto e números); `Monsters` só para o nível das magias de conjuração | `Monsters` | 2024: bloco único por criatura, como no SRD 5.2.1 |

### 6.1 Derivações a partir do texto (magias 2024)

- `save`: regex `(\w+) saving throw` → atributo; `half as much damage` → `onSuccess: "half"`; sem menção → `"none"`; casos estranhos → `"special"` + lista no relatório.
- `area`: `(\d+)-foot(-radius)? (Sphere|Cone|Cube|Cylinder|Line|Emanation)` → `shape` + `sizeMeters` (convertido).
- `range`: `"Self"`, `"Touch"`, `"Sight"`, `"Unlimited"`, `"N feet"`, `"N miles"`, `"Self (15-foot Cone)"` (vira `self` + `area`).
- `castingTime`: `"Action"`, `"Bonus Action"`, `"Reaction, which you take when …"` (o resto vira `reactionTrigger`), `"1 minute"`, `"Action or Ritual"` (`ritual: true`).
- `duration`: `"Instantaneous"`, `"Concentration, up to 1 minute"`, `"Until dispelled"`, `"1 hour"`.
- `components.materialCost`: `worth (at least )?(\d[\d,]*)\+? GP` e `which the spell consumes` → `consumed: true`.
- Truques: `damage.damage_at_character_level` → `byCharacterLevel`.

Tudo que o regex não resolver vai para `relatorio-derivacoes.md` (o Matheus confere).

## 7. Tradução

> Feita na geração dos JSONs. Vale também para qualquer texto novo que o Matheus cadastrar à mão.

### 7.1 Regras

1. Use **somente** o `glossario.csv` para nomes e termos de regra. Termo novo: pare e proponha.
2. Traduza do inglês do SRD. **Nunca** copie texto de livros traduzidos protegidos.
3. Linguagem clara para leigo. Frases curtas. Mantenha números, dados (`2d6`, `1d20`) e a estrutura de parágrafos e listas.
4. Termos fixos: "nível de magia" (não "círculo"), "salvaguarda", "teste de atributo", "jogada de ataque", "Classe de Armadura (CA)", "Pontos de Vida (PV)", "Dados de Vida", "vantagem"/"desvantagem", "ação", "ação bônus", "reação", "descanso curto"/"descanso longo", "espaço de magia", "truque", "CD", "sintonização", "deslocamento", "mestre" (GM).
5. Nomes de magias e itens no texto vão em itálico: `*Bola de Fogo*`. Condições e termos com maiúscula no SRD (ex.: "Prone", "Bloodied") mantêm a maiúscula em PT ("Caído", "Sangrando").
6. Gênero neutro onde o SRD é neutro ("você", "a criatura", "o alvo").
7. Lotes de no máximo ~40 registros por vez. Depois de cada lote, conferir: todos os números do original aparecem convertidos, nenhum termo fora do glossário.

### 7.1.1 Revisão do glossário (04/12/2026)

- **Termos com duas traduções resolvidas:** *Spellcasting* = "Conjuração de Magia" (a escola *Conjuration* continua "Conjuração"); propriedade *Loading* = "Carregamento" (o *Recharge* de monstro continua "Recarga").
- **"Magia"** continua servindo para *Spell* e para a ação *Magic*; na tela a ação aparece como "ação Magia".
- **Acrescentados:** Minuto, Hora, Milha, Pé, Ponto de Vida, Morrendo, Resistência à Magia, Conjurador, Ação de Covil (legacy), Ordem de Iniciativa, Ataque Mágico Corpo a Corpo e à Distância (legacy).
- **Não entram** (não são termos do SRD ou duplicariam termo fixado): "falha crítica" (o 1 natural só erra o ataque), "ataque em grupo", "proficiência dupla" (= Especialização), "teste de resistência" (= Salvaguarda).
- **Tipos de dano no texto** seguem a coluna `nota` do glossário: "dano de ácido", "dano energético", "dano perfurante", "dano cortante", "dano de concussão" etc. O gerador normaliza (`fix_dmg`) antes de gravar, junto com "Totalmente/Levemente Obscurecido" e "Cobertura de Três Quartos".
- **Propostos nos lotes 7 e 8** (no glossário com a nota "proposto no lote N"): 7 Invocações Místicas só do 2024, Livro das Sombras, Magia Buscadora, Magia Transmutada, Montaria Sobrenatural, Objeto Animado, Espírito Dracônico, Pendor das Sombras, Agrestia das Fadas e Etéreo Fronteiriço.
- Mesmo termo PT em categorias diferentes é esperado quando o conceito é o mesmo (idioma Anão e espécie Anão; magia e traço Visão no Escuro). O slug só precisa ser único por (tipo, origem).

### 7.2 Moedas

| Inglês | Chave (`data`) | PT-BR | Sigla PT |
|---|---|---|---|
| copper piece | `cp` | peça de cobre | PC |
| silver piece | `sp` | peça de prata | PP |
| electrum piece | `ep` | peça de electro | PE |
| gold piece | `gp` | peça de ouro | PO |
| platinum piece | `pp` | peça de platina | PL |

⚠️ No texto PT, "PP" é **prata**. A chave `pp` no `data` é **platina**. Nunca converter sigla do texto direto para chave.

### 7.3 Unidades no texto

`N feet`/`N-foot` → `N × 0,3 m` (5→1,5 m; 10→3 m; 15→4,5 m; 20→6 m; 30→9 m; 60→18 m; 90→27 m; 120→36 m; 150→45 m; 300→90 m; 500→150 m; 1.000→300 m); `N mile(s)` → `N × 1,5 km`; `N pound(s)`/`lb.` → `N × 0,5 kg`; `inch` → `2,5 cm`; `gallon` → `4 L`; `pint` → `0,5 L`. Decimal com vírgula no texto ("1,5 m"); ponto nos campos numéricos (`1.5`). Velocidade por hora em viagem: `mph` → `km/h` × 1,5.

## 8. Validação (cada lote só fecha se passar)

1. **Esquema**: JSON Schema por tipo em `/api/seed/dnd/_schemas/<tipo>.schema.json`, gerado a partir da seção 5; todos os arquivos validam.
2. **Unicidade**: `slug` único por `(type, origin)`; `key` único por `(type, origin)`, **exceto `feature`**: a `key` só precisa ser única por dono (`owner.class` + `owner.subclass` + `owner.level`), porque várias classes têm a mesma característica (`extraAttack`, `spellcasting`…).
3. **Referências**: todo slug referenciado existe (mesma origem, ou a origem indicada).
4. **Glossário**: todo `name` está no glossário; nenhum termo de regra em inglês sobrou no texto (lista de termos proibidos = coluna `en` do glossário).
5. **Contagens** (falha se diferente; o Matheus aprova qualquer ajuste):

| Tipo | 2024 | Legacy (opção B) |
|---|---|---|
| class | 12 | não entra (igual ao 2024) |
| subclass | 12 | não entra (igual ao 2024) |
| species / subspecies | 9 / 24 | 4 / 2 (Anão e Pequenino como base; Meio-Elfo, Meio-Orc; Anão da Colina, Pequenino Pés-Leves) |
| background | 4 | não entra (igual ao 2024) |
| feat | 17 (4 origem, 2 gerais, 4 estilo de luta, 7 dádivas épicas) | não entra (igual ao 2024) |
| spell | 339 (0:27, 1:57, 2:57, 3:42, 4:34, 5:38, 6:31, 7:20, 8:17, 9:16) | 0 (as 2 exclusivas têm equivalente no 2024) |
| magicItem | 262 do 5e-database + 15 do 5.2.1 = **277** registros (base + variantes) | 1 (Unguento Restaurador) |
| monster | **330** (235 de `12_MonstersA-Z` + 95 de `13_Animals`; Vampiro e licantropos em bloco único) | 9 |
| condition | 15 | não entra (igual ao 2024) |
| damageType | 13 | não entra (igual ao 2024) |
| skill / ability | 18 / 6 | não entra (igual ao 2024) |
| language | 19 | não entra (igual ao 2024) |
| weaponProperty / weaponMastery | 10 / 8 | não entra (igual ao 2024) |
| magicSchool / alignment | 8 / 10 | não entra (igual ao 2024) |
| equipment | **239**: 182 do 5e-database + 14 venenos + 43 do markdown 5.2.1 (8 montarias, 4 arreios, 12 veículos, 12 serviços, 7 estilos de vida). Por `kind`: gear 72, weapon 38, tool 37, poison 14, armor 12, vehicle 12, service 12, focus 10, mount 8, pack 7, lifestyle 7, ammunition 5, tack 4, shield 1 | 26 |

6. **Conferência com o markdown**: para magias, itens mágicos, talentos e monstros, todo título do markdown tem registro e vice-versa (fora os títulos de introdução).
7. Os testes existentes do front e do back continuam passando.

## 9. Lacunas conhecidas e como tratar

### 9.1 5e-database 2024 está no SRD 5.2, não no 5.2.1

**Druídico** é idioma raro no 5.2.1 (o 5e-database marca como padrão): vale o SRD.

Faltam 15 itens mágicos adicionados no 5.2.1: Bead of Nourishment, Cloak of Invisibility, Elixir of Health, Energy Bow, Gloves of Thievery, Hat of Many Spells, Potion of Invulnerability, Potion of Longevity, Potion of Vitality, Quarterstaff of the Acrobat, Rod of Resurrection, Sending Stones, Sentinel Shield, Shield of the Cavalier, Thunderous Greatclub. **Gerar a partir do markdown 5.2.1.** Para os outros tipos, comparar texto com o markdown e usar o do markdown quando divergir (errata do 5.2.1); listar as divergências no relatório.

### 9.2 O que o 5e-database 2024 não tem (pegar do markdown 5.2.1)

- Glossário de Regras inteiro (tipo `rule`) e as tabelas de apoio.
- Opções de característica de classe como registros próprios (Invocações Místicas, Metamagia etc., em `14_Glossary` / "Class Feature Options"): `feature` com `optionOf`.
- Montarias, arreios, veículos, despesas de estilo de vida, comida/hospedagem, serviços e contratação: `equipment` com `kind` `mount | tack | vehicle | service`.
- CD de salvaguarda e área das magias (derivar, seção 6.1).

### 9.2.1 Magias citadas em listas de classe que não estão no SRD 5.2.1

- *Control Flames* (*Controlar Chamas*) aparece na lista de magias do Druida no markdown, mas a magia não está no SRD. Ficou fora da `spellList` (na 1ª entrega do lote 7 ela tinha entrado por engano; corrigido na v2); o Matheus cadastra à mão se a mesa usar.
- *Telekinesis* (*Telecinesia*): as duas fontes cortam a última frase. Completada com o texto do SRD 5.1 (igual no 5.2.1); conferir no PDF.

### 9.3 Fora do SRD (não entra; o Matheus cadastra à mão se a mesa usar)

Subclasses além de 1 por classe, espécies como Aasimar, antecedentes além de Acólito, Criminoso, Sábio e Soldado (2024), talentos além dos 17, magias e itens só do Livro do Jogador/Livro do Mestre. **Atenção:** as sugestões do "Editar personagem" (`textos.ts → SUGESTOES`) listam Aasimar e 11 antecedentes que não estão no SRD.

## 10. Prompts para o Claude Code (nesta ordem)

1. **Infra do seed** (um prompt): pasta `/api/seed/dnd/{2024,legacy,_schemas}`; JSON Schemas a partir da seção 5; validador com as regras da seção 8 (esquema, unicidade, referências, contagens); carga na tabela `system_content` **idempotente** por `(system, type, slug, origin)`, atualizando quando `version` sobe; comando para rodar a carga (ex.: na inicialização em desenvolvimento ou por um comando da API). Endpoint de leitura do catálogo para o front (filtro por `type`, `origin`, busca por nome).
2. **Carregar lote entregue** (um prompt por lote, mesmo texto, muda só a lista de arquivos): copiar os arquivos para a pasta, rodar o validador, carregar, conferir as contagens, commit. Ordem de entrega dos lotes 2024: referência → regras e tabelas → equipamento → espécies → antecedentes → talentos → classes, subclasses e características → magias → itens mágicos → monstros. Depois, o lote 11 Legacy (opção B: só o que não tem equivalente no 2024, com lista aprovada).
3. **Mudanças na ficha** (seção 12.15).
4. **Motor de regras** (seção 12).
5. **Créditos** (seção 11).

Os itens 3 a 5 podem começar quando os lotes de referência, equipamento, espécies, antecedentes, talentos e classes estiverem carregados.

### 10.1 Lotes entregues

| Lote | Origem | Arquivos | Status |
|---|---|---|---|
| 1. Referência | 2024 | `atributos`, `pericias`, `condicoes`, `tipos-de-dano`, `idiomas`, `propriedades-de-armas`, `maestrias`, `escolas-de-magia`, `tendencias`, `tipos-de-criatura`, `tamanhos`, `raridades`, `acoes` (145 registros) | entregue 04/12 |
| 2. Regras e tabelas | 2024 | `regras` (128 verbetes do Glossário de Regras, sem condições e ações, que estão no lote 1; "Save" foi fundido em Salvaguarda), `tabelas` (18) | entregue 04/12 |
| 3. Equipamento | 2024 | `equipamento` (239) + `tabelas` atualizado (bugigangas d100, total 19 tabelas) | entregue 04/12 |
| 4. Espécies e subespécies | 2024 | `especies` (9), `subespecies` (24) | entregue 04/12 |
| 5. Antecedentes | 2024 | `antecedentes` (4) | entregue 04/12 |
| 6. Talentos | 2024 | `talentos` (17) | entregue 04/12 |
| 7. Classes, subclasses e características | 2024 | `classes` (12), `subclasses` (12), `caracteristicas` (270, inclui 28 Invocações Místicas, 10 Metamagias e as demais opções de classe) | entregue 04/12; **v2** em 04/12 (ver abaixo) |
| 8. Magias | 2024 | `magias` (339) + `relatorio-derivacoes-magias-2024.md` | entregue 04/12 |
| 9. Itens mágicos | 2024 | `itens-magicos` (277) + `relatorio-itens-magicos-2024.md` + correção de `caracteristicas.json` (`bruxo-dadiva-das-profundezas` v2) | entregue 04/12 |
| 10. Monstros | 2024 | `monstros` (330) + `relatorio-monstros-2024.md` | entregue 04/12 |
| 11. Legacy exclusivo | legacy | `racas` (4), `subracas` (2), `monstros` (9), `itens-magicos` (1), `equipamento` (26) + `relatorio-legacy-exclusivo.md` (lista aprovada em 04/12) | entregue 04/12 |

**Seed completo** (opção B): 11 lotes, 1.825 registros 2024 + 42 Legacy.

**Lote 7 v2 (substitui a 1ª entrega):** Druida sem *Control Flames* na lista de magias; Círculo da Terra com *Borrão* (estava com slug errado); Bruxo com os nomes do glossário, *Contatar o Patrono* e *Arcana Mística* (slugs `bruxo-contatar-o-patrono` e `bruxo-arcana-mistica`; os slugs antigos `bruxo-contatar-patrono` e `bruxo-arcano-mistico` somem); dano energético e perfurante/cortante no texto de 2 invocações. Registros alterados com `version: 2`. Se a 1ª entrega já foi carregada no banco, apagar as duas linhas de slug antigo.

## 11. Créditos (texto pronto)

Na página "Sobre/Créditos", em inglês, **exatamente** como a licença pede (e sem outra atribuição à Wizards):

> This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

> This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Logo abaixo, em PT-BR: "Textos traduzidos e adaptados para o português pelo RPGuild (medidas convertidas para o sistema métrico). O RPGuild é compatível com a quinta edição (5E) e não tem relação com a Wizards of the Coast." Dados estruturados obtidos de 5e-bits/5e-database (MIT) e ttrpg_srd_markdown (MIT).

Rodapé da tela de adicionar item: "Conteúdo do SRD 5.2.1 / SRD 5.1 (CC-BY 4.0). Ver Créditos." (link para a página).

## 12. Regras do motor (front, TypeScript)

O motor lê o conteúdo e o `data` da ficha e **calcula**; o servidor só sorteia os dados. As regras abaixo são do SRD 5.2.1 (fonte entre colchetes). **Só regras 2024** (opção B): o conteúdo Legacy é jogado com as regras de 2024, como no D&D Beyond. As regras do 5.1 não entram no motor.

### 12.1 Criação do personagem [Character Creation › Create Your Character]

1. **Classe**: define dado de vida, salvaguardas, proficiências, perícias (escolha), equipamento inicial (A ou B) e as características de nível 1.
2. **Origem (antecedente + espécie)**: o antecedente dá **+2 num atributo e +1 em outro, ou +1 nos três**, sempre entre os 3 da lista dele, sem passar de 20; dá também o **talento de origem**, 2 perícias, 1 ferramenta e o equipamento (A ou B). A espécie dá tamanho, deslocamento e traços. Idiomas: Comum + 2 à escolha da tabela de idiomas padrão.
3. **Atributos** — três métodos:
   - Arranjo padrão: 15, 14, 13, 12, 10, 8 (tabela `standardArrayByClass` como sugestão).
   - Compra de pontos: 27 pontos; custo 8→0, 9→1, 10→2, 11→3, 12→4, 13→5, 14→7, 15→9 (só valores 8–15, antes dos aumentos).
   - Rolagem: 4d6 descartando o menor, 6 vezes (o **servidor** rola).
   Modificador = ⌊(valor − 10) / 2⌋ (já em `calculos.ts`).
4. **Tendência** (opcional).
5. **Detalhes**: PV no nível 1 = **máximo do dado de vida + mod. CON** (12 bárbaro; 10 guerreiro/paladino/patrulheiro; 8 bardo/clérigo/druida/monge/ladino/bruxo; 6 feiticeiro/mago). 1 dado de vida. Proficiência +2.
6. **Magias**: truques e magias preparadas pela tabela da classe no nível 1. **Mago:** grimório com **6 magias de nível 1** + **3 truques**; prepara 4 do grimório no nível 1.
7. **Equipamento**: opção A (itens + moedas) ou B (só moedas) da classe e do antecedente.

### 12.2 Subir de nível [Character Creation › Gaining a Level]

- XP para cada nível na tabela `characterAdvancement` (300, 900, 2.700, 6.500, 14.000, 23.000, 34.000, 48.000, 64.000, 85.000, 100.000, 120.000, 140.000, 165.000, 195.000, 225.000, 265.000, 305.000, 355.000).
- **PV**: +1 dado de vida; rolar (servidor) + mod. CON, **mínimo 1**, ou o fixo: d12→7, d10→6, d8→5, d6→4 (+ mod. CON).
- Subir o mod. CON aumenta o PV máximo em 1 **por nível** do personagem.
- Características novas pela `progression` da classe e da subclasse. **Subclasse no nível 3.**
- Proficiência: +2 (1–4), +3 (5–8), +4 (9–12), +5 (13–16), +6 (17–20).
- Nos níveis da característica "Aumento no Valor de Atributo" (2024: é um talento geral) o jogador escolhe esse talento (+2 em um ou +1 em dois, máx. 20) ou outro talento cujos pré-requisitos cumpra. No 19, Dádiva Épica (máx. 30 no atributo).
- Espaços de magia pela tabela da classe (`slots`/`pactSlots`).
- **Multiclasse** (se a ficha suportar, ver 12.13): pré-requisitos de atributo (13) nas duas classes; nível total define proficiência e XP; PV do nível 1 só no primeiro nível de personagem; espaços: soma dos níveis de bardo, clérigo, druida, feiticeiro e mago + **metade (arredondada para cima) de paladino e patrulheiro** → tabela `multiclassSpellSlots`. Pacto do Bruxo fica separado.

### 12.3 Descansos [Rules Glossary › Short Rest / Long Rest]

- **Curto (1 h, precisa ter ≥ 1 PV)**: gastar dados de vida, um por vez; cada um cura **dado + mod. CON (mínimo 1)**. Recupera recursos `shortRest` e espaços de Pacto.
- **Longo (8 h, precisa ter ≥ 1 PV)**: recupera **todos os PV** e **todos os dados de vida gastos**; PV máximo reduzido volta ao normal; atributos reduzidos voltam; **−1 nível de Exaustão**; todos os espaços de magia; recursos `longRest`. Só 1 por 16 h.
- Interrupções (iniciativa, conjurar magia que não seja truque, sofrer dano; no longo também 1 h de esforço) ficam como texto: o jogador decide.

### 12.4 Concentração [Rules Glossary › Concentration]

- **Só uma** ativa. Iniciar outra encerra a anterior (o motor pergunta antes).
- Ao sofrer dano: salvaguarda de CON com **CD = maior entre 10 e metade do dano (arredondado para baixo), máximo 30**. Uma por fonte de dano.
- Encerra com a condição **Incapacitado** (e, portanto, Atordoado, Paralisado, Petrificado, Inconsciente, que a incluem) ou com a morte. PV 0 deixa Inconsciente → encerra.

### 12.5 Crítico [Rules Glossary › Critical Hit]

20 natural no d20 de ataque = acerto automático e crítico: **rola todos os dados de dano do ataque duas vezes** e soma; modificadores entram uma vez. Ataque contra alvo Paralisado ou Inconsciente a até 1,5 m que acerta é crítico.

### 12.6 Condições nas rolagens de d20 [Rules Glossary › condições]

| Condição | Aplicado automaticamente pelo motor (efeitos sem `when`) | Só lembrete (`when`) |
|---|---|---|
| Cego | desv. nos seus ataques; vant. contra você | falha em teste que exige visão |
| Enfeitiçado | — | não ataca quem enfeitiçou; ele tem vant. social |
| Surdo | — | falha em teste que exige audição |
| Exaustão | **−2 × nível** em todo teste de d20; deslocamento **−1,5 m × nível**; nível 6 = morte | — |
| Amedrontado | — | desv. em testes de atributo e ataques com a fonte à vista; não se aproxima |
| Agarrado | deslocamento 0 | desv. em ataques contra quem não for quem agarra |
| Incapacitado | sem ação, ação bônus, reação; encerra concentração; não fala; **desv. na iniciativa** | — |
| Invisível | **vant. na iniciativa**; vant. nos seus ataques; desv. contra você | perde o benefício contra quem o vê |
| Paralisado | Incapacitado; deslocamento 0; falha em salv. FOR/DES; vant. contra você | crítico se o atacante estiver a até 1,5 m |
| Petrificado | Incapacitado; deslocamento 0; falha em salv. FOR/DES; vant. contra você; resistência a todo dano; imune a Envenenado | — |
| Envenenado | desv. em **ataques e testes de atributo** (não em salvaguardas) | — |
| Caído | desv. nos seus ataques | contra você: vant. a até 1,5 m, desv. de mais longe |
| Impedido | deslocamento 0; desv. nos seus ataques; vant. contra você; desv. em salv. DES | — |
| Atordoado | Incapacitado; falha em salv. FOR/DES; vant. contra você | — |
| Inconsciente | Incapacitado + Caído; deslocamento 0; falha em salv. FOR/DES; vant. contra você | crítico a até 1,5 m |

- **Vantagem + desvantagem se anulam** (qualquer quantidade de cada → rolagem normal). Várias vantagens não somam.
- Condições que incluem outras (`includes`) aplicam os efeitos das incluídas.

### 12.7 Testes de d20 e perícias [Playing the Game › D20 Tests]

- Teste de atributo/perícia = d20 + mod. + (proficiência se proficiente; **×2 se especialista**).
- Salvaguarda = d20 + mod. + proficiência (se proficiente).
- Passiva = 10 + bônus da perícia (+5 com vantagem, −5 com desvantagem).
- Treino de armadura: armadura leve/média/pesada **sem treino** → desvantagem em todo teste de d20 de FOR ou DES e **não pode conjurar**; escudo sem treino não dá CA.
- **Ferramentas**: teste = d20 + mod. do atributo da ferramenta (`ability`) + proficiência se proficiente. Se também for proficiente numa perícia que se aplica, tem **vantagem**.

### 12.8 CA [Equipment › Armor]

- Sem armadura: **10 + mod. DES**.
- Com armadura: `baseAc` + mod. DES conforme `dexCap` (leve: inteiro; média: máx. +2; pesada: nenhum).
- Escudo: **+2** (só com treino).
- Fórmulas alternativas (Defesa sem Armadura do bárbaro: 10 + DES + CON, pode usar escudo; do monge: 10 + DES + SAB, sem armadura e **sem escudo**; *Armadura Arcana*: 13 + DES sem armadura): o motor calcula todas as fórmulas disponíveis e usa a **maior**. Só uma fórmula base vale por vez.
- Depois soma bônus de itens/efeitos (`effects` com `target: "ac"`, só se sintonizado quando exigido) e ajustes manuais.
- Força mínima da armadura pesada não atingida: **deslocamento −3 m**.

### 12.9 Sintonização [Rules Glossary › Attunement]

Máximo **3** itens sintonizados. Item com `attunement.required` só aplica `effects`/`grants` quando `attuned`. O motor bloqueia o 4º. Sintonizar = descanso curto com o item (texto).

### 12.10 Carga [Rules Glossary › Carrying Capacity]

Capacidade = **FOR × 7,5 kg** (Pequeno/Médio) — é FOR × 15 lb convertido. Arrastar/levantar/empurrar = FOR × 15 kg. Multiplicador por tamanho: Minúsculo ×0,5; Grande ×2; Enorme ×4; Imenso ×8. Acima da capacidade só arrastando, com deslocamento máx. 1,5 m.

### 12.11 Magias [Spells; classes]

- **CD de magia** = 8 + proficiência + mod. do atributo de conjuração. **Ataque de magia** = proficiência + mod. (já em `calculos.ts`).
- Espaços: tabela da classe. Conjurar com espaço gasta 1 do nível escolhido (≥ nível da magia); efeitos de nível superior pelo `damage.bySlotLevel`. Truques escalam pelo **nível do personagem** (5, 11, 17).
- **Pacto do Bruxo**: espaços todos do mesmo nível (`pactSlots`), recuperam em **descanso curto ou longo**. Arcana Mística (níveis 6–9) = 1 uso por descanso longo cada, sem espaço.
- Rituais: +10 minutos, sem gastar espaço, se a magia tem `ritual` e a classe permite.
- Preparação: a ficha guarda preparadas; o limite vem de `preparedSpells` da progressão. Mago escolhe do grimório; os outros da lista da classe. Magias "sempre preparadas" (subclasse, espécie, talento) não contam no limite.
- Concentração: ao conjurar magia com `concentration`, aplica 12.4.

### 12.12 Ações de classe com ativação e recursos

- Recursos (`resources`) têm máximo calculado e recarga. O motor mostra o contador e zera/recupera nos descansos (12.3).
- Ativação (`activation`): ao ativar, tenta os `cost` **em ordem** (ex.: Marca do Caçador: 1º uso grátis do Inimigo Favorito; sem usos, um espaço de magia de nível ≥ 1). Se `concentration`, aplica 12.4. Enquanto ativa, os `effects` valem (ex.: +1d6 de dano energético em toda jogada de ataque que acerte o alvo marcado; Fúria: resistência a dano contundente/cortante/perfurante, bônus de dano de Fúria em ataques com FOR, vantagem em testes e salvaguardas de FOR). Encerra por `duration`, `endsWhen` ou manualmente.

### 12.13 Ajustes manuais

Lista `{ target, value, source, note }` na ficha. `target` usa os mesmos valores de `Effect.target` (+ chave de perícia/atributo quando couber). Somam por último e aparecem no detalhamento do número ("+1 · Ajuste: bênção do templo").

### 12.14 Decisões tomadas (04/12/2026)

1. **Multiclasse entra na v1.** Regras em 12.2; a ficha passa a aceitar mais de uma classe (12.15, item 2).
2. **Conteúdo Legacy: opção B (revisada em 04/12/2026).** Entram só os registros do SRD 5.1 **sem equivalente direto no 2024**, marcados "Legacy" na tela e jogados com as regras de 2024 (como o D&D Beyond faz com conteúdo antigo). Fica de fora tudo que só mudou de nome ou de versão (ex.: Quipper = Piranha, Goblin = Goblin Guerreiro, versões 2014 de magias que existem no 2024). Classes, subclasses, antecedente e talento do 5.1 não entram (são os mesmos do 2024 no SRD). A lista de exclusivos vai para aprovação do Matheus antes de gerar. O envelope usa `system: "dnd2024"` para as duas origens.
   - **Raças antigas nas regras de 2024:** o `abilityBonuses` da raça/sub-raça é **ignorado** (os aumentos vêm do antecedente, como no Livro do Jogador 2024 e no Beyond); o campo fica no registro só como informação. Sub-raças levam junto a raça base do 5.1 (Anão, Pequenino).
   - **Texto antigo** que cita regra de 2014 ("Usar um Objeto", monstro sem valor de iniciativa) fica como texto; a marca Legacy avisa.
3. **Regras opcionais** são **opções da campanha**, desligadas por padrão. (A carga detalhada do 5.1 saiu com a opção B.)
4. **Rolagem de atributos e de PV ao subir de nível**: o mestre ativa por campanha. Desligado, a criação usa arranjo padrão ou compra de pontos, e o PV usa o valor fixo. Os dados são sempre sorteados pelo servidor. As opções ficam em `rule_options` (JSONB) da campanha e o front as aplica (10a).
5. **Todos os monstros entram no seed** (382 nas duas origens), traduzidos.

### 12.15 Mudanças na ficha que o conteúdo exige (levar ao chat do projeto)

1. Itens de inventário, magias, ataques e características precisam de `ref?: { slug, origin }` (hoje o inventário tem `source: 'custom'` fixo e o resto não tem vínculo).
2. `identity` precisa de `speciesRef`, `subspeciesRef`, `backgroundRef` e `classes: { ref, subclassRef?, level, hitDie }[]` (multiclasse; nível total = soma). Hoje só há textos e um `level`.
3. Atributos: separar valor base dos aumentos (antecedente, talentos, itens) para recalcular.
4. Inventário: `equipped` e `attuned` (máx. 3).
5. Recursos de classe (`resources`: usos de Fúria, Inspiração de Bardo, pontos de feitiçaria…) e ativações ligadas (Fúria, Marca do Caçador).
6. `spellcasting`: espaços de Pacto separados, truques, grimório (magias conhecidas x preparadas).
7. Ajustes manuais (`adjustments: { target, value, source }[]`).
8. Moedas: o rótulo `pp` na tela tem de ser "PL" (platina).
9. Opções da campanha (D&D): `allowRolledAbilities`, `allowRolledHp`, `optionalRules: string[]` (ex.: `encumbrance`). Ficam em `rule_options` (JSONB) da tabela de campanhas, no detalhe como `ruleOptions`, com `PUT /api/campaigns/{id}/rule-options` só para o mestre (prompt 10a). A API só guarda: quem aplica é o front.
10. `textos.ts`: corrigir descrições das condições para o 2024 (ex.: Petrificado no 2024 dá imunidade à **condição** Envenenado, não a veneno) e as `SUGESTOES` fora do SRD.

### 12.16 Ficha v2 — decisões e formato do `data` (05/12/2026)

**Decisões do Matheus:**
1. A ficha guarda as **escolhas**; o motor calcula os números (salvaguardas, perícias, CA, PV máximo, ataques de arma, CD).
2. As fichas v1 existentes são de teste e **são apagadas**; não há migração v1 → v2.
3. Atributos = valor base + lista de aumentos com origem.
4. Referência ao catálogo só por `{ type, slug, origin }`; a ficha sempre lê o conteúdo atual.
5. Itens, magias, características, ataques e companheiros: mesma lista, com `ref` opcional (com `ref` = catálogo; sem `ref` = customizado, como na v1). Ataques de arma equipada saem do motor.
6. PV: guarda o resultado de cada nível (fixo ou rolado); o máximo é recalculado.
7. O que a regra não cobre vai em ajustes manuais (12.13), sem "valor fixo" por campo.
8. Leitura e escrita no front (`lerDados`), como hoje; a API continua sem validar o `data`.
9. O que o motor só consegue tirar do catálogo (deslocamento, tamanho, sentidos, defesas, atributo de conjuração, espaços máximos) tem um bloco `manual` para a ficha sem `ref`. Com `ref`, sentidos e defesas manuais **somam** aos do catálogo; deslocamento, tamanho, atributo de conjuração e espaços passam a vir do conteúdo e os campos manuais ficam ocultos.

**Formato (`version: 2`)** — campos em inglês camelCase. Aprovado em 05/12/2026; o prompt 4 parte daqui.

```ts
type Ref = { type: string; slug: string; origin: '2024' | 'legacy' }
{
  version: 2, system: 'dnd2024',
  identity: {
    speciesRef?: Ref; subspeciesRef?: Ref; backgroundRef?: Ref
    speciesText: string; backgroundText: string        // só para ficha sem ref (customizada)
    classes: { ref?: Ref; name: string; subclassRef?: Ref; level: number; hitDie: 'd6'|'d8'|'d10'|'d12';
               hpByLevel: number[] }[]                  // classes[0] = classe inicial; hpByLevel[0] = PV do 1º nível dessa classe (sem CON)
    xp?: number; alignment?: string
  }
  abilities: { method: 'standard' | 'pointBuy' | 'rolled' | 'manual'; base: Record<Atributo, number> }
  abilityIncreases: { id: string; ability: Atributo; amount: number;
                      source: { kind: 'background' | 'species' | 'feat' | 'item' | 'adjustment'; ref?: Ref; note?: string } }[]
  choices: Record<string, string[]>                     // "class:guerreiro:pericias" → ["athletics","perception"]; "background:soldado:jogo" → [...]
                                                        // chave = "<type>:<slug>:<choice.id>" do registro dono (class, background, species, subspecies, feat, feature)
  feats: { id: string; ref: Ref; source: string; atLevel?: number }[]   // talento de origem, Aumento no Valor de Atributo, Dádiva Épica
  extraProficiencies: { type: 'armor'|'weapon'|'tool'|'language'|'skill'|'save'|'expertise'|'other'; key?: string; name: string; note?: string }[]
  hp: { current: number; temp: number }
  hitDice: { used: Partial<Record<'d6'|'d8'|'d10'|'d12', number>> }  // multiclasse = dados diferentes
  deathSaves, conditions, exhaustion, inspiration       // como na v1
  inventory: { equipment: Item[]; backpack: Item[] }
  // Item = { id; ref?: Ref; baseRef?: Ref; name; qty; weight; notes; equipped: boolean; attuned: boolean }  (máx. 3 attuned)
  // baseRef (prompt 5): a armadura/escudo comum de um item mágico com várias bases (Armadura +1); sem ele, só o bônus do item soma na CA
  coins                                                 // como na v1 (rótulo de `pp` na tela = "PL")
  spellcasting: {
    spells: { id; ref?: Ref; name; level; prepared: boolean; alwaysPrepared: boolean;
              source: string /* slug da classe, "species", "feat:<slug>", "item:<id>" */; concentration; damage; notes }[]
    spellbook: Ref[]                                    // Mago
    slotsUsed: Record<'1'..'9', number>; pactSlotsUsed: number
  }
  levelUps: { level: number /* total depois */; classRef: Ref; newClass: boolean; subclassSet: boolean
              choicesBefore: Record<string, string[] | null>; featIds: string[]; abilityIncreaseIds: string[]
              spellIds: string[]; spellbook: Ref[] }[]   // prompt 8: o que cada "Subir de nível" acrescentou
  resources: Record<string, { used: number }>           // id do Resource do conteúdo (ex.: "usos-de-furia")
  activations: { id: string; active: boolean; concentration?: boolean }[]   // Fúria, Marca do Caçador…
  concentration?: { kind: 'spell' | 'activation'; id: string }            // só uma ativa (12.4)
  attacks: Ataque[]                                     // só customizados; os de arma saem do motor
  features: { id; ref?: Ref; name; source; text }[]     // só customizadas; as do conteúdo saem das refs
  companions: { id; ref?: Ref /* monster */; name; type; hp; ac; speed; notes }[]
  adjustments: { id: string; target: string; key?: string; value: number; source: string; note?: string }[]
  manual: {                                             // decisão 9: usado quando não há ref que forneça o dado
    speedMeters: { walk: number; swim?: number; climb?: number; fly?: number; burrow?: number }
    size: string                                        // key do tamanho ("medium")
    senses: { darkvision: string; other: string }       // texto, como na v1
    defenses: { type: 'resistance'|'immunity'|'vulnerability'|'advantage'; text: string }[]   // como na v1
    spellcastingAbility: Atributo
    slotsMax: Record<'1'..'9', number>
  }
  personality                                           // como na v1
}
```

- O que sai do motor e **não** é gravado: modificadores, proficiência, salvaguardas, perícias, iniciativa, CA, PV máximo, deslocamentos, sentidos, defesas, espaços de magia máximos, CD e ataque de magia, ataques de arma, lista de características.
- Ficha sem `ref` nenhum (customizada) continua funcionando com os campos de texto, o bloco `manual` e os ajustes/proficiências extras.
- Opções da campanha (`allowRolledAbilities`, `allowRolledHp`, `optionalRules`) ficam na campanha, não na ficha (decisão no prompt 10).

**Criação passo a passo (prompt 6, 07/12/2026):** o formato acima não mudou; o assistente segue estas convenções.
- `choices` guarda as escolhas da classe, das características de nível 1, do antecedente, da espécie/subespécie e dos talentos; as de magia (`kind: "spell"`) ficam só em `spellcasting` (spells e spellbook).
- Talento escolhido por uma escolha (Estilo de Luta, Versátil) entra também em `feats`, com `source` = dono da escolha (`feature:<slug>`, `species:<slug>`); o de origem do antecedente com `source: "background:<slug>"`. O motor não lê o `feat` do antecedente.
- Idiomas da criação (Comum + 2): `extraProficiencies` com `type: "language"` e `key` = slug (nenhuma espécie 2024 declara essa escolha).
- O motor aplica `grants`/`effects` da opção escolhida numa característica (`options[]`, ex.: Ordem Divina → Protetor), lê escolhas `option` de perícias/ferramentas (Habilidoso) e o valor `{ ability, min }` (mod. do atributo com mínimo).
- `Choice.choose` aceita `{ counter }` (contador da tabela da classe no nível) e `{ start, perLevel }` (grimório); `from` aceita `{ choice: id }` (opções = o escolhido em outra escolha do mesmo registro).

**Catálogo na ficha (prompt 7, 07/12/2026):** o formato acima não mudou; as convenções:
- Registro com `ref` (item, magia, característica, talento, companheiro): nome, peso, nível, concentração, dano e descrição são lidos do catálogo; `name`, `weight`, `level`, `concentration`, `damage` e `text` gravados são só reserva. Sem `ref`, tudo como antes.
- Item do catálogo cuja `ref` já está no inventário soma em `qty`; item mágico que exige sintonização é sempre uma linha nova. Equipamento com `quantity` (Flechas, 20) entra por unidade (`qty` = pacotes × `quantity`; `weight` = `weightKg` / `quantity`).
- Característica do catálogo: `features[]` com `ref`, `source: ''` e `text` = `summary` (reserva); o motor aplica os `grants`/`effects` dela (e da opção escolhida), sem repetir a que a classe já dá. Talento do catálogo: `feats[]` com `source: 'manual'`.
- Companheiro do catálogo: `companions[]` com `ref` do `monster`, `hp` = `hp.average`, `ac` = `ac[0].value`, `speed` = `speedText` (editáveis).
- Trocar classe, espécie (com a subespécie que sai junto) ou antecedente no "Editar personagem" apaga, depois da confirmação, só as `choices` com a chave `<type>:<slug>:` do dono trocado.
- A listagem de `feature` aceita o filtro `class` (`owner.class`) e devolve `ownerClass`.

**Subir de nível e multiclasse (prompt 8, 07/12/2026):** campo novo `levelUps` (aprovado pelo Matheus); o resto do formato não mudou.
- Cada "Subir de nível" empilha um registro com o que acrescentou: a classe (`classRef`, `newClass`), a subclasse escolhida nele (`subclassSet`), o valor anterior de cada chave de `choices` que mudou (`null` = não existia), os ids dos `feats`, `abilityIncreases` e magias criados e as refs que entraram no grimório. "Desfazer último nível" desempilha e reverte exatamente isso. Os níveis da criação não têm registro.
- As escolhas que crescem (Invocações, Metamagia, Maestria em Arma, truques) somam valores no fim da mesma chave; a característica repetida (Aumento no Valor de Atributo nos níveis 4, 6, 8…) usa a mesma chave, e o talento vai para `feats` com `atLevel` = nível total e `source` = `feature:<slug>`.
- Classe nova: `level: 1` e `hpByLevel` com o fixo ou o rolado (sem o máximo do dado); escolhas de `multiclass.choices` com a chave `class:<slug>:<id>`.
- Com a `ref` da classe, o nível só muda pelo "Subir de nível" e pelo "Desfazer"; o "Editar personagem" mostra o nível como texto.
- `Choice.choose` aceita `{ byClassLevel }` (Metamagia) e `Choice.atClassLevel` (Arcana Mística).

**Descansos, recursos, ativações e concentração (prompt 9a, 07/12/2026):** o formato da ficha não mudou (`resources`, `activations`, `concentration`, `hitDice`, `slotsUsed` e `pactSlotsUsed` já existiam); as convenções:
- `resources[id].used` guarda só os usos gastos; o máximo (e a recarga, que pode mudar por nível: `rechargeFromLevel`) vem do motor e `used` acima dele é mostrado limitado. Id do recurso: o do conteúdo; `livre:<slug da magia>` para conjuração grátis sem recurso da classe; `carga:<id do item>` para as cargas de item mágico.
- `activations: [{ id, active, concentration? }]`, com o `id` da ativação do conteúdo; `concentration` marca a que depende da concentração (encerrar desliga as marcadas). `concentration: { kind: 'spell', id }` usa o `Magia.id` (ou `concedida:<slug>` para a magia que uma característica concede e não está na lista); `kind: 'activation'` usa o id da ativação.
- Descanso longo: `dawn` conta como longo; recupera todos os Dados de Vida gastos (12.3), não metade.
- 9b (07/12/2026): `attacks[]` ganhou `kind?` (`melee`, `ranged`, `spell`, `unarmed`) e `ability?` (aprovado pelo Matheus), para os bônus de ativação casarem com o ataque; sem migração. As condições marcadas (`conditions`, chave em inglês) e as que elas incluem vêm do catálogo pelo slug (`blinded` → `cego`…); a exaustão é calculada no motor (−2 × nível em d20, −1,5 m × nível no deslocamento). `adjustments` com `target: 'abilityScore'` e `key` entram como aumento de atributo (mesmo teto); `attackRoll` e `damageRoll` valem nas rolagens dos ataques.
- Efeitos de ativação ligada: o motor aplica `bonus`, `penalty`, `set`, `setMin`, `multiply` (deslocamento), resistência, imunidade e vulnerabilidade; os de d20 (vantagem, desvantagem, falha e crítico automáticos) e os de dado ficam como lembrete até o 9b.
