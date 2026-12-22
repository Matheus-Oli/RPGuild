# Fabula Ultima — Passo 0: branch, sistema ativo e especificação viva

Feito em 15/12/2026, na branch `feature/fabula-ultima` (saiu da `main` atualizada, depois do PR #53).

## O que entrou

### API

- `game_systems` ganhou o Fabula Ultima: id 6, slug `fu`, nome "Fabula Ultima", ativo (seed em
  `CampanhaConfiguration.cs`, migration `FabulaUltimaAtivo`, que só insere a linha; o `Down` apaga).
- Nada mais no back: a criação de campanha só exige sistema ativo; as regras opcionais padrão continuam vazias para
  sistemas que não são o CoC.
- Teste ajustado: `SistemasTests.ListarSistemas_Logado_DevolveOsSeisComDnd2024CocEFabulaUltimaAtivos` espera o
  `fu` ativo no fim da lista (antes `..._DevolveOsCincoComSoODnd2024Ativo`, nome que já estava desatualizado).

### Front

- `web/src/features/fichas/sistemas/fu/`: definição placeholder (`index.ts`), `data` versão 1 só com `version` e
  `system` (`dados.ts`) e o card único "Em construção" (`EmConstrucao.tsx`). Sem testes rolados, sem assistente: o
  "Nova ficha" abre o formulário simples (nome e retrato).
- Registrado em `sistemas/registro.ts`; nome curto "Fabula Ultima" nas etiquetas (`campanhas/textos.ts`).

### Docs

- `docs/fabula-ultima/especificacao.md`: decisões, escopo, licença (seções 3 e 6 citadas), regras centrais, formato
  proposto do `data`, o que o sorteador precisa, o que reaproveitar do CoC e o roteiro de 16 passos (0 a 15).
- `docs/estado-atual.md`: seção do Fabula Ultima; a do CoC agora diz que o PR #51 foi mergeado.
- `api/README.md` e `web/README.md`: uma linha cada sobre o novo sistema.

## Como foi verificado

- API: 496 testes unitários e 435 de integração (Docker) passando.
- Front: `tsc -b`, `eslint .` e `prettier --check .` passando. `npm run build`: `tsc` e os dois `vite build` passam; o
  último passo (`node scripts/prerender.mjs`) quebra no Windows com `ERR_UNSUPPORTED_ESM_URL_SCHEME` (o `import()` de
  um caminho absoluto `C:\...`). É anterior a este passo (o script veio do PR de SEO) e não acontece no CI (Linux).
- Tela (local): `GET /api/systems` lista o `fu` ativo; campanha "Mesa de Fabula Ultima" criada com o sistema e um NPC
  criado pelo "Novo NPC", que abre a ficha com o card "Em construção".

## Decisões tomadas fora da lista

- **Tour da ficha placeholder:** sem tour próprio, vale o `character` do D&D (os passos sem alvo são pulados; os de
  editar, organizar e bandeja aparecem). O tour próprio fica para o passo 15.
- **Resumo no cabeçalho:** "Fabula Ultima" até o passo 1.
- **Card não recolhível**, ocupando a largura toda (12 colunas).

## Pontos de atenção

- **Livro básico:** a pasta de PDFs só tem os três Atlas e a ficha. Sem o Core Rulebook, as regras da especificação
  vieram do conhecimento geral do sistema e precisam ser conferidas no livro a partir do passo 1.
- **Idioma dos livros:** os Atlas são da edição brasileira (Jambô). Como os termos do jogo ficam em inglês, cada
  nome (classe, Skill, item) precisa da fonte em inglês para não ser uma tradução nossa.
- **Licença, seção 7:** proíbe associar a obra a outras marcas preexistentes; o RPGuild também tem D&D (SRD) e Call
  of Cthulhu. Vale o Matheus avaliar antes do `/creditos`.
