using System.Collections.Frozen;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace RPGuild.Application.Conteudo;

/// <summary>
/// Regras da seção 8 da especificação do Conteúdo D&amp;D (<c>docs/conteudo-dnd/especificacao.md</c>): envelope,
/// unicidade, referências, vocabulário de <c>effects</c> e contagens. Qualquer erro barra a carga inteira.
/// </summary>
public static partial class ValidadorDoSeed
{
    public static readonly FrozenSet<string> Origens = FrozenSet.Create(StringComparer.Ordinal, "2024", "legacy");

    /// <summary>
    /// Tipos da seção 5.
    /// </summary>
    public static readonly FrozenSet<string> Tipos = FrozenSet.Create(
        StringComparer.Ordinal,
        "ability", "skill", "condition", "damageType", "language", "weaponProperty", "weaponMastery", "magicSchool",
        "alignment", "creatureType", "size", "rarity", "action", "rule", "table", "class", "subclass", "feature",
        "species", "subspecies", "background", "feat", "spell", "equipment", "magicItem", "monster");

    /// <summary>
    /// <c>Effect.target</c> da seção 4.1.
    /// </summary>
    public static readonly FrozenSet<string> AlvosDeEfeito = FrozenSet.Create(
        StringComparer.Ordinal,
        "ac", "attackRoll", "damageRoll", "abilityCheck", "savingThrow", "d20Test", "initiative", "speed", "hpMax",
        "abilityScore", "spellAttack", "spellSaveDc", "passive", "sense", "damageTaken", "conditionImmunity",
        "concentration", "actions", "speech", "critical", "carryingCapacity", "hitPointDice");

    /// <summary>
    /// <c>Effect.mode</c> da seção 4.1.
    /// </summary>
    public static readonly FrozenSet<string> ModosDeEfeito = FrozenSet.Create(
        StringComparer.Ordinal,
        "bonus", "penalty", "set", "setMin", "reduce", "multiply", "advantage", "disadvantage", "autoFail", "autoCrit",
        "resistance", "immunity", "vulnerability", "ends", "blocked");

    // Campos de Grants (seção 4.2) que guardam slugs. "weapons" também aceita as categorias de arma (CategoriasDeArma).
    private static readonly (string Campo, string[] Alvos)[] CamposDeGrants =
    [
        ("weapons[]", ["equipment"]),
        ("tools[]", ["equipment"]),
        ("languages[]", ["language"]),
        ("spells[]", ["spell"]),
        ("feats[]", ["feat"]),
        ("features[]", ["feature"]),
    ];

    // simple e martial da seção 4.2, mais as categorias filtradas que as classes usam: marciais leves (Monge) e marciais
    // com acuidade ou leves (Ladino).
    private static readonly FrozenSet<string> CategoriasDeArma = FrozenSet.Create(
        StringComparer.Ordinal, "simple", "martial", "martialLight", "martialFinesseOrLight");

    /// <summary>
    /// Campos de referência por tipo (seção 5). <c>[]</c> percorre um array; um objeto no fim do caminho é lido como
    /// <c>{slug, origin?}</c>. Alvos null: o slug pode ser de qualquer tipo da origem. Referência do Legacy sem
    /// <c>origin</c> que não existe no Legacy é procurada no 2024.
    /// </summary>
    private static readonly FrozenDictionary<string, (string Caminho, string[]? Alvos)[]> Referencias =
        new Dictionary<string, (string Caminho, string[]? Alvos)[]>
        {
            ["condition"] = [("includes[]", ["condition"])],
            ["rule"] = [("seeAlso[]", null)],
            ["class"] =
            [
                ("subclasses[]", ["subclass"]),
                ("progression[].features[]", ["feature"]),
                ("spellList[]", ["spell"]),
                ("startingEquipment[].items[].slug", ["equipment"]),
                .. Grants("grants"),
                .. Grants("multiclass.grants"),
            ],
            ["subclass"] =
            [
                ("class", ["class"]),
                ("progression[].features[]", ["feature"]),
                ("alwaysPreparedSpells[].spells[]", ["spell"]),
            ],
            ["feature"] =
            [
                ("owner.class", ["class"]),
                ("owner.subclass", ["subclass"]),
                ("optionOf", ["feature"]),
                ("prerequisites.feature", ["feature"]),
                .. Grants("grants"),
            ],
            ["species"] = [("subspecies[]", ["subspecies"]), .. Grants("traits[].grants")],
            ["subspecies"] = [("species", ["species"]), .. Grants("traits[].grants")],
            ["background"] =
            [
                ("feat", ["feat"]),
                ("startingEquipment[].items[].slug", ["equipment"]),
                .. Grants("grants"),
            ],
            ["feat"] = [("prerequisites.feature", ["feature"]), .. Grants("grants")],
            ["spell"] = [("classes[]", ["class"]), ("subclasses[]", ["subclass"])],
            ["equipment"] = [("contents[].slug", ["equipment"]), ("craft[]", ["equipment", "magicItem"])],
            ["magicItem"] = [("variantOf", ["magicItem"]), ("spells[].slug", ["spell"]), .. Grants("grants")],
            ["monster"] = [("forms[]", ["monster"]), ("gear[].slug", ["equipment"])],
        }.ToFrozenDictionary(StringComparer.Ordinal);

    /// <summary>
    /// Contagens da seção 8 por (origem, tipo). No Legacy (opção B, só os exclusivos), tipo fora da tabela conta como 0.
    /// </summary>
    private static readonly FrozenDictionary<(string Origem, string Tipo), int> Contagens = new Dictionary<(string, string), int>
    {
        [("2024", "class")] = 12,
        [("2024", "subclass")] = 12,
        [("2024", "species")] = 9, [("legacy", "species")] = 4,
        [("2024", "subspecies")] = 24, [("legacy", "subspecies")] = 2,
        [("2024", "background")] = 4,
        [("2024", "feat")] = 17,
        [("2024", "spell")] = 339,
        [("2024", "magicItem")] = 277, [("legacy", "magicItem")] = 1,
        [("2024", "monster")] = 330, [("legacy", "monster")] = 9,
        [("2024", "condition")] = 15,
        [("2024", "damageType")] = 13,
        [("2024", "skill")] = 18,
        [("2024", "ability")] = 6,
        [("2024", "language")] = 19,
        [("2024", "weaponProperty")] = 10,
        [("2024", "weaponMastery")] = 8,
        [("2024", "magicSchool")] = 8,
        [("2024", "alignment")] = 10,
        [("2024", "equipment")] = 239, [("legacy", "equipment")] = 26,
    }.ToFrozenDictionary();

    // Detalhe das contagens do 2024: magias por nível e talentos por categoria.
    private static readonly (string Tipo, string Campo, FrozenDictionary<string, int> Esperado)[] ContagensPorCampo2024 =
    [
        ("spell", "level", new Dictionary<string, int>
        {
            ["0"] = 27, ["1"] = 57, ["2"] = 57, ["3"] = 42, ["4"] = 34, ["5"] = 38, ["6"] = 31, ["7"] = 20, ["8"] = 17, ["9"] = 16,
        }.ToFrozenDictionary()),
        ("feat", "category", new Dictionary<string, int>
        {
            ["origin"] = 4, ["general"] = 2, ["fightingStyle"] = 4, ["epicBoon"] = 7,
        }.ToFrozenDictionary()),
    ];

    /// <summary>
    /// Valida os registros lidos. Devolve as mensagens de erro ("arquivo › slug: problema"); vazio = pode carregar.
    /// </summary>
    /// <param name="sistemas">Slugs dos sistemas que existem no banco (<c>game_systems</c>).</param>
    public static IReadOnlyList<string> Validar(IReadOnlyList<RegistroDoSeed> registros, IReadOnlySet<string> sistemas)
    {
        var erros = new List<string>();
        var validos = new List<RegistroDoSeed>();

        foreach (var registro in registros)
        {
            var errosDoRegistro = ValidarEnvelope(registro, sistemas);
            erros.AddRange(errosDoRegistro);
            if (errosDoRegistro.Count == 0)
            {
                validos.Add(registro);
            }
        }

        ValidarUnicidade(validos, erros);
        ValidarReferencias(validos, erros);
        ValidarEfeitos(validos, erros);
        ValidarContagens(validos, erros);

        return erros;
    }

    private static List<string> ValidarEnvelope(RegistroDoSeed registro, IReadOnlySet<string> sistemas)
    {
        var erros = new List<string>();
        void Erro(string problema) => erros.Add(Mensagem(registro, problema));

        if (string.IsNullOrWhiteSpace(registro.System))
        {
            Erro("\"system\" ausente.");
        }
        else if (!sistemas.Contains(registro.System))
        {
            Erro($"\"system\" \"{registro.System}\" não existe em game_systems.");
        }

        if (string.IsNullOrWhiteSpace(registro.Type))
        {
            Erro("\"type\" ausente.");
        }
        else if (!Tipos.Contains(registro.Type))
        {
            Erro($"\"type\" \"{registro.Type}\" não é um tipo da seção 5.");
        }

        if (string.IsNullOrWhiteSpace(registro.Slug))
        {
            Erro("\"slug\" ausente.");
        }
        else if (!FormatoDoSlug().IsMatch(registro.Slug))
        {
            Erro($"\"slug\" \"{registro.Slug}\" fora do formato (a-z, 0-9 e hífens entre as palavras).");
        }

        if (string.IsNullOrWhiteSpace(registro.Name))
        {
            Erro("\"name\" ausente.");
        }

        if (string.IsNullOrWhiteSpace(registro.Origin))
        {
            Erro("\"origin\" ausente.");
        }
        else if (registro.Origin != registro.Pasta)
        {
            Erro($"\"origin\" \"{registro.Origin}\" diferente da pasta \"{registro.Pasta}\".");
        }

        if (registro.Version is not > 0)
        {
            Erro("\"version\" ausente ou inválida (inteiro a partir de 1).");
        }

        if (registro.Data is not { ValueKind: JsonValueKind.Object } dados)
        {
            Erro("\"data\" ausente ou não é um objeto.");
            return erros;
        }

        if (!TextoPreenchido(dados, "originalName"))
        {
            Erro("\"data.originalName\" ausente.");
        }

        if (!TextoPreenchido(dados, "description"))
        {
            Erro("\"data.description\" ausente.");
        }

        if (!dados.TryGetProperty("source", out var fonte) || fonte.ValueKind != JsonValueKind.Object)
        {
            Erro("\"data.source\" ausente.");
        }

        return erros;
    }

    private static void ValidarUnicidade(List<RegistroDoSeed> registros, List<string> erros)
    {
        var slugs = new Dictionary<(string, string, string), RegistroDoSeed>();
        var chaves = new Dictionary<(string, string, string, string), RegistroDoSeed>();

        foreach (var registro in registros)
        {
            if (!slugs.TryAdd((registro.Type!, registro.Origin!, registro.Slug!), registro))
            {
                var primeiro = slugs[(registro.Type!, registro.Origin!, registro.Slug!)];
                erros.Add(Mensagem(registro, $"slug repetido no tipo {registro.Type} ({registro.Origin}); já está em {primeiro.Arquivo} #{primeiro.Posicao}."));
            }

            if (registro.Data!.Value.TryGetProperty("key", out var chave) && chave.ValueKind == JsonValueKind.String)
            {
                var valor = chave.GetString()!;
                var dono = DonoDaCaracteristica(registro);
                if (!chaves.TryAdd((registro.Type!, registro.Origin!, dono, valor), registro))
                {
                    var primeiro = chaves[(registro.Type!, registro.Origin!, dono, valor)];
                    var onde = dono.Length == 0 ? "" : $", dono {dono}";
                    erros.Add(Mensagem(registro, $"data.key \"{valor}\" repetida no tipo {registro.Type} ({registro.Origin}{onde}); já está em {primeiro.Arquivo} › {primeiro.Slug}."));
                }
            }
        }
    }

    // Na característica, a key é a do conceito (ExtraAttack, Spellcasting...) e se repete entre classes; ela é única
    // por dono (classe, subclasse e nível). Nos outros tipos, vazio.
    private static string DonoDaCaracteristica(RegistroDoSeed registro)
    {
        if (registro.Type != "feature" || !registro.Data!.Value.TryGetProperty("owner", out var dono) || dono.ValueKind != JsonValueKind.Object)
        {
            return "";
        }

        string Campo(string nome) => dono.TryGetProperty(nome, out var valor) ? valor.ToString() : "";

        return $"{Campo("class")}/{Campo("subclass")}/{Campo("level")}";
    }

    private static void ValidarReferencias(List<RegistroDoSeed> registros, List<string> erros)
    {
        var porTipo = registros.Select(r => (r.Origin!, r.Type!, r.Slug!)).ToHashSet();
        var porOrigem = registros.Select(r => (r.Origin!, r.Slug!)).ToHashSet();

        foreach (var registro in registros)
        {
            if (!Referencias.TryGetValue(registro.Type!, out var campos))
            {
                continue;
            }

            foreach (var (caminho, alvos) in campos)
            {
                foreach (var (slug, origemIndicada) in Valores(registro.Data!.Value, caminho.Split('.'), 0))
                {
                    if (caminho.EndsWith("grants.weapons[]", StringComparison.Ordinal) && CategoriasDeArma.Contains(slug))
                    {
                        continue;
                    }

                    var origem = origemIndicada ?? registro.Origin!;
                    if (!Origens.Contains(origem))
                    {
                        erros.Add(Mensagem(registro, $"{caminho}: origem \"{origem}\" da referência \"{slug}\" não existe."));
                        continue;
                    }

                    bool Existe(string o) => alvos is null
                        ? porOrigem.Contains((o, slug))
                        : alvos.Any(tipo => porTipo.Contains((o, tipo, slug)));

                    // Opção B: o Legacy joga com as regras e o equipamento do 2024. Sem origem indicada, o que não
                    // existe no Legacy é procurado no 2024.
                    var existe = Existe(origem) || (origemIndicada is null && origem == "legacy" && Existe("2024"));
                    if (!existe)
                    {
                        var onde = alvos is null ? "nenhum tipo" : string.Join(" ou ", alvos);
                        var origens = origemIndicada is null && origem == "legacy" ? "legacy nem 2024" : origem;
                        erros.Add(Mensagem(registro, $"{caminho}: \"{slug}\" não existe em {onde} ({origens})."));
                    }
                }
            }
        }
    }

    private static void ValidarEfeitos(List<RegistroDoSeed> registros, List<string> erros)
    {
        foreach (var registro in registros)
        {
            foreach (var (caminho, efeito) in Efeitos(registro.Data!.Value, "data"))
            {
                if (efeito.ValueKind != JsonValueKind.Object)
                {
                    erros.Add(Mensagem(registro, $"{caminho}: o efeito precisa ser um objeto."));
                    continue;
                }

                ValidarTermo(registro, efeito, caminho, "target", AlvosDeEfeito, erros);
                ValidarTermo(registro, efeito, caminho, "mode", ModosDeEfeito, erros);
            }
        }
    }

    private static void ValidarTermo(RegistroDoSeed registro, JsonElement efeito, string caminho, string campo, FrozenSet<string> vocabulario, List<string> erros)
    {
        var valor = efeito.TryGetProperty(campo, out var termo) && termo.ValueKind == JsonValueKind.String ? termo.GetString() : null;
        if (valor is null)
        {
            erros.Add(Mensagem(registro, $"{caminho}.{campo} ausente."));
        }
        else if (!vocabulario.Contains(valor))
        {
            erros.Add(Mensagem(registro, $"{caminho}.{campo} \"{valor}\" fora do vocabulário da seção 4.1."));
        }
    }

    private static void ValidarContagens(List<RegistroDoSeed> registros, List<string> erros)
    {
        foreach (var grupo in registros.GroupBy(r => (Origem: r.Origin!, Tipo: r.Type!)).OrderBy(g => g.Key))
        {
            var esperado = Contagens.TryGetValue(grupo.Key, out var contagem) ? contagem : grupo.Key.Origem == "legacy" ? 0 : (int?)null;
            if (esperado is not null && grupo.Count() != esperado)
            {
                erros.Add($"Contagem › {grupo.Key.Tipo} ({grupo.Key.Origem}): {grupo.Count()} registros; a seção 8 pede {esperado}.");
            }
        }

        foreach (var (tipo, campo, esperado) in ContagensPorCampo2024)
        {
            var doTipo = registros.Where(r => r.Origin == "2024" && r.Type == tipo).ToList();
            if (doTipo.Count == 0)
            {
                continue;
            }

            var contados = doTipo
                .GroupBy(r => r.Data!.Value.TryGetProperty(campo, out var valor) ? valor.ToString() : "(sem valor)")
                .ToDictionary(g => g.Key, g => g.Count());
            foreach (var valor in esperado.Keys.Union(contados.Keys).Order(StringComparer.Ordinal))
            {
                var achados = contados.GetValueOrDefault(valor);
                var pedidos = esperado.GetValueOrDefault(valor);
                if (achados != pedidos)
                {
                    erros.Add($"Contagem › {tipo} (2024) com {campo} = {valor}: {achados} registros; a seção 8 pede {pedidos}.");
                }
            }
        }
    }

    // Percorre o caminho e devolve os slugs (com a origem, quando a referência é um objeto {slug, origin}).
    private static IEnumerable<(string Slug, string? Origem)> Valores(JsonElement atual, string[] segmentos, int indice)
    {
        if (indice == segmentos.Length)
        {
            if (atual.ValueKind == JsonValueKind.String)
            {
                yield return (atual.GetString()!, null);
            }
            else if (atual.ValueKind == JsonValueKind.Object && atual.TryGetProperty("slug", out var slug) && slug.ValueKind == JsonValueKind.String)
            {
                var origem = atual.TryGetProperty("origin", out var o) && o.ValueKind == JsonValueKind.String ? o.GetString() : null;
                yield return (slug.GetString()!, origem);
            }

            yield break;
        }

        var segmento = segmentos[indice];
        var lista = segmento.EndsWith("[]", StringComparison.Ordinal);
        var nome = lista ? segmento[..^2] : segmento;
        if (atual.ValueKind != JsonValueKind.Object || !atual.TryGetProperty(nome, out var valor))
        {
            yield break;
        }

        if (!lista)
        {
            foreach (var item in Valores(valor, segmentos, indice + 1))
            {
                yield return item;
            }

            yield break;
        }

        if (valor.ValueKind != JsonValueKind.Array)
        {
            yield break;
        }

        foreach (var elemento in valor.EnumerateArray())
        {
            foreach (var item in Valores(elemento, segmentos, indice + 1))
            {
                yield return item;
            }
        }
    }

    // Todo "effects" do registro, em qualquer profundidade (data.effects, activation.effects, traits[].effects...).
    private static IEnumerable<(string Caminho, JsonElement Efeito)> Efeitos(JsonElement atual, string caminho)
    {
        if (atual.ValueKind == JsonValueKind.Object)
        {
            foreach (var propriedade in atual.EnumerateObject())
            {
                var filho = $"{caminho}.{propriedade.Name}";
                if (propriedade.Name == "effects" && propriedade.Value.ValueKind == JsonValueKind.Array)
                {
                    var i = 0;
                    foreach (var efeito in propriedade.Value.EnumerateArray())
                    {
                        yield return ($"{filho}[{i++}]", efeito);
                    }

                    continue;
                }

                foreach (var item in Efeitos(propriedade.Value, filho))
                {
                    yield return item;
                }
            }
        }
        else if (atual.ValueKind == JsonValueKind.Array)
        {
            var i = 0;
            foreach (var elemento in atual.EnumerateArray())
            {
                foreach (var item in Efeitos(elemento, $"{caminho}[{i++}]"))
                {
                    yield return item;
                }
            }
        }
    }

    private static (string, string[]?)[] Grants(string prefixo) =>
        [.. CamposDeGrants.Select(c => ($"{prefixo}.{c.Campo}", (string[]?)c.Alvos))];

    private static bool TextoPreenchido(JsonElement dados, string propriedade) =>
        dados.TryGetProperty(propriedade, out var valor) && valor.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(valor.GetString());

    private static string Mensagem(RegistroDoSeed registro, string problema) =>
        $"{registro.Arquivo} › {registro.Identificacao}: {problema}";

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex FormatoDoSlug();
}
