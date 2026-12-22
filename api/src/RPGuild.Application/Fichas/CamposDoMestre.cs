using System.Text.Json;

namespace RPGuild.Application.Fichas;

/// <summary>
/// O que o mestre pode mudar direto na ficha de um jogador (PV, nível, XP e dinheiro), por sistema: um patch só com
/// <c>data</c> e, dentro dele, só as chaves abaixo. O resto da ficha continua sendo só do dono.
/// </summary>
/// <remarks>
/// D&amp;D 2024: PV atual e temporário, XP, moedas e <c>levelUpsGranted</c> (as subidas de nível que o mestre liberou; o
/// jogador sobe pelo assistente). Call of Cthulhu: PV, PM, Sanidade, Sorte e finanças. Fabula Ultima: PV, PM, PI,
/// nível, XP e zenit.
/// </remarks>
public static class CamposDoMestre
{
    // null = folha: aceita número, texto, booleano ou null (nunca objeto ou lista).
    private static readonly Dictionary<string, object?> Dnd = new()
    {
        ["hp"] = Folhas("current", "temp"),
        ["identity"] = Folhas("xp"),
        ["coins"] = Folhas("cp", "sp", "gp", "ep", "pp", "showEp", "showPp"),
        ["levelUpsGranted"] = null,
    };

    private static readonly Dictionary<string, object?> Coc = new()
    {
        ["hp"] = Folhas("current"),
        ["magic"] = Folhas("current"),
        ["sanity"] = Folhas("current"),
        ["luck"] = Folhas("current"),
        ["finances"] = Folhas("cash", "assets", "spendingLevel"),
    };

    private static readonly Dictionary<string, object?> Fu = new()
    {
        ["hp"] = Folhas("current"),
        ["mp"] = Folhas("current"),
        ["ip"] = Folhas("current"),
        ["level"] = null,
        ["exp"] = null,
        ["inventory"] = Folhas("zenit"),
    };

    private static readonly Dictionary<string, Dictionary<string, object?>> PorSistema = new()
    {
        ["dnd2024"] = Dnd,
        ["coc"] = Coc,
        ["fu"] = Fu,
    };

    public static bool SoOsDoMestre(JsonElement patch, string dadosGuardados)
    {
        if (patch.EnumerateObject().Count() != 1
            || !patch.TryGetProperty("data", out var dados)
            || dados.ValueKind != JsonValueKind.Object
            || !dados.EnumerateObject().Any())
        {
            return false;
        }

        string? sistema;
        try
        {
            using var guardados = JsonDocument.Parse(dadosGuardados);
            sistema = guardados.RootElement.ValueKind == JsonValueKind.Object
                && guardados.RootElement.TryGetProperty("system", out var s)
                && s.ValueKind == JsonValueKind.String
                    ? s.GetString()
                    : null;
        }
        catch (JsonException)
        {
            return false;
        }

        return sistema is not null && PorSistema.TryGetValue(sistema, out var permitidos) && Cabe(dados, permitidos);
    }

    private static Dictionary<string, object?> Folhas(params string[] chaves) => chaves.ToDictionary(c => c, _ => (object?)null);

    private static bool Cabe(JsonElement objeto, Dictionary<string, object?> permitidos) =>
        objeto.EnumerateObject().Any()
        && objeto.EnumerateObject().All(p =>
            permitidos.TryGetValue(p.Name, out var filhos)
            && (filhos is Dictionary<string, object?> sub
                ? p.Value.ValueKind == JsonValueKind.Object && Cabe(p.Value, sub)
                : p.Value.ValueKind is not (JsonValueKind.Object or JsonValueKind.Array)));
}
