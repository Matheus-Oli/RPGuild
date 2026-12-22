using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Fichas;

/// <summary>
/// Fabula Ultima: um efeito que outra criatura manda para esta ficha (Condenar, Encorajar, dons do Esper, poções, o dano
/// de um ataque). Entra na caixa de entrada da ficha (<c>data.incomingEffects</c>); o dono aplica ou recusa.
/// </summary>
/// <param name="Hp">Negativo: perde (dano); positivo: recupera.</param>
/// <param name="DamageType">Com <paramref name="Hp"/> negativo: o tipo do dano, para a ficha aplicar a afinidade.</param>
/// <param name="Statuses">As condições que o efeito causa.</param>
/// <param name="Clear">As condições que o efeito tira.</param>
/// <param name="Temporary">Um efeito que dura (passo E): o que muda e até quando.</param>
public sealed record EfeitoRecebidoRequest(
    [property: JsonPropertyName("from")] string From,
    [property: JsonPropertyName("label")] string Label,
    [property: JsonPropertyName("hp")] int Hp,
    [property: JsonPropertyName("mp")] int Mp,
    [property: JsonPropertyName("damageType")] string? DamageType,
    [property: JsonPropertyName("ignoreResistance")] bool IgnoreResistance,
    [property: JsonPropertyName("statuses")] string[]? Statuses,
    [property: JsonPropertyName("clear")] string[]? Clear,
    [property: JsonPropertyName("note")] string? Note,
    [property: JsonPropertyName("temporary")] EfeitoTemporarioRequest? Temporary);

/// <param name="Kind">
/// <c>sizeUp</c> (atributo um tamanho maior), <c>damageTaken</c> (toda fonte causa +Value de dano), <c>mustTarget</c>
/// (precisa mirar quem mandou), <c>resistAll</c> (Resistente a todo dano) ou <c>note</c> (só o texto).
/// </param>
/// <param name="Until"><c>turn</c> (até o próximo turno de quem mandou), <c>scene</c> (fim da cena) ou <c>manual</c>.</param>
public sealed record EfeitoTemporarioRequest(
    [property: JsonPropertyName("kind")] string Kind,
    [property: JsonPropertyName("attribute")] string? Attribute,
    [property: JsonPropertyName("value")] int Value,
    [property: JsonPropertyName("until")] string Until);

public static class EfeitosRecebidos
{
    public const int Maximo = 20;
    public const int TextoMaximo = 60;
    public const int NotaMaxima = 300;
    public const int PontosMaximos = 999;

    public static readonly string[] Condicoes = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
    public static readonly string[] TiposDeDano = ["physical", "air", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
    public static readonly string[] Tipos = ["sizeUp", "damageTaken", "mustTarget", "resistAll", "note"];
    public static readonly string[] Duracoes = ["turn", "scene", "manual"];
    public static readonly string[] Atributos = ["dex", "ins", "mig", "wlp"];

    private static bool TextoValido(string? t, int maximo, bool obrigatorio) =>
        string.IsNullOrWhiteSpace(t) ? !obrigatorio : t.Trim().Length <= maximo;

    private static bool CondicoesValidas(string[]? lista) =>
        lista is null || (lista.Length <= Condicoes.Length && lista.All(Condicoes.Contains));

    public static bool Valido(EfeitoTemporarioRequest t) =>
        Tipos.Contains(t.Kind)
        && Duracoes.Contains(t.Until)
        && t.Value is >= 0 and <= 99
        && (t.Kind == "sizeUp" ? t.Attribute is not null && Atributos.Contains(t.Attribute) : t.Attribute is null);

    public static bool Valida(EfeitoRecebidoRequest r) =>
        TextoValido(r.From, TextoMaximo, true)
        && TextoValido(r.Label, TextoMaximo, true)
        && TextoValido(r.Note, NotaMaxima, false)
        && Math.Abs(r.Hp) <= PontosMaximos
        && Math.Abs(r.Mp) <= PontosMaximos
        && (r.DamageType is null || TiposDeDano.Contains(r.DamageType))
        && CondicoesValidas(r.Statuses)
        && CondicoesValidas(r.Clear)
        && (r.Temporary is null || Valido(r.Temporary))
        // Um efeito precisa mudar alguma coisa (ou ao menos trazer o texto).
        && (r.Hp != 0 || r.Mp != 0 || r.Statuses is { Length: > 0 } || r.Clear is { Length: > 0 }
            || r.Temporary is not null || !string.IsNullOrWhiteSpace(r.Note));

    /// <summary>O efeito como vai para <c>data.incomingEffects</c>.</summary>
    public static JsonObject ParaAFicha(EfeitoRecebidoRequest r, Guid id)
    {
        static JsonArray Lista(string[]? l) => [.. (l ?? []).Distinct().Select(x => (JsonNode)x)];
        var efeito = new JsonObject
        {
            ["id"] = id.ToString(),
            ["from"] = r.From.Trim(),
            ["label"] = r.Label.Trim(),
            ["hp"] = r.Hp,
            ["mp"] = r.Mp,
            ["damageType"] = r.DamageType,
            ["ignoreResistance"] = r.IgnoreResistance,
            ["statuses"] = Lista(r.Statuses),
            ["clear"] = Lista(r.Clear),
            ["note"] = (r.Note ?? string.Empty).Trim(),
            ["temporary"] = r.Temporary is null
                ? null
                : new JsonObject
                {
                    ["kind"] = r.Temporary.Kind,
                    ["attribute"] = r.Temporary.Attribute,
                    ["value"] = r.Temporary.Value,
                    ["until"] = r.Temporary.Until,
                },
        };
        return efeito;
    }
}
