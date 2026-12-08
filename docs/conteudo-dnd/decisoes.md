# RPGuild — Conteúdo D&D: decisões e achados

Complementa o "Briefing auxiliar de regras DnD". O documento completo é "RPGuild - Conteúdo DnD - especificação" (+ glossário CSV). Atualizado em 04/12/2026.

## Decisões fechadas
- Fonte 2024: **SRD 5.2.1** (não 5.2). Legacy: SRD 5.1.
- Fontes de dados: `5e-bits/5e-database` (JSON) + `nemo-illusionist/ttrpg_srd_markdown` (texto integral). Links do D&D Beyond (listagens, Regras Básicas, UA) não servem de fonte.
- Escopo: tudo do SRD 5.2.1, incluindo **todos os monstros**. Do SRD 5.1, só o que não tem equivalente no 2024 (ver Legacy abaixo).
- Modo de entrega (B): os JSONs do seed são gerados prontos no chat auxiliar de regras, já traduzidos com o glossário; o Claude Code só monta a infra, valida e carrega.
- Nomes: texto em PT-BR + campo `originalName` com o nome oficial em inglês.
- Seed JSON em `/api/seed/dnd`; glossário, regras e lacunas em `/docs/conteudo-dnd`.
- Detalhe: toda característica tem descrição; efeitos estruturados só no que o motor automatiza.
- 2014 x 2024: registros separados, apenas pelo campo `origin` (sem vínculo `substitui`).
- Itens mágicos e talentos: todos do SRD; efeitos estruturados quando mexem em números.
- Campos dentro do JSON: inglês camelCase (igual ao `data` da ficha). Textos em PT-BR.
- Unidades: métrico de mesa: 5 pés = 1,5 m; 1 libra = 0,5 kg.
- Multiclasse entra na v1.
- **Legacy — opção B (04/12/2026, substitui "Legacy completo"):** entram só os registros do SRD 5.1 sem equivalente direto no 2024 (raças Meio-Elfo e Meio-Orc com as raças base das sub-raças, magias, monstros e itens exclusivos), marcados "Legacy" e jogados com as **regras de 2024**, como no D&D Beyond. O motor não tem regras do 5.1. Raça antiga: o aumento de atributo dela é ignorado (vem do antecedente). Lista de exclusivos aprovada pelo Matheus antes de gerar (lote 11, depois dos monstros).
- Regras opcionais são opção da campanha, desligadas por padrão.
- Rolagem de atributos e PV: o mestre ativa por campanha.
- Slug de característica leva a classe/subclasse na frente; nomes compostos traduzidos por partes.

## Achados no código (04/12)
- O formato do `data` da ficha está em `web/src/features/fichas/sistemas/dnd2024/dados.ts` (Zod). `tipos.ts` e `registro.ts` ficam em `sistemas/` e definem só a interface do sistema.
- Chaves da ficha em inglês (`blinded`, `stealth`, `str`): o conteúdo usa `data.key` para ligar o registro à chave da ficha.
- Mudanças que a ficha precisa: lista na seção 12.15 da especificação (levar ao chat do projeto).
- `textos.ts` (CONDICAO) mistura 2014 e 2024: ex.: Petrificado diz "imune a veneno" (2014); no 2024 é imune à condição Envenenado.

## Atribuição CC-BY 4.0
Textos oficiais do SRD 5.2.1 e do SRD 5.1 na seção 11 da especificação.
