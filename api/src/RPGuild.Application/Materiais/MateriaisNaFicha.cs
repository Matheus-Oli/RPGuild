using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Fichas;

namespace RPGuild.Application.Materiais;

/// <summary>
/// Os materiais dentro do <c>data</c> da ficha de Fabula Ultima (<c>data.materials</c>: lista de
/// <c>{id, name, value, qty, note}</c>, o mesmo formato do front). O front define; aqui só se lê e se soma ou tira.
/// </summary>
internal static class MateriaisNaFicha
{
    public const int NomeMaximo = 80;

    public static JsonArray Lista(JsonObject dados) => dados["materials"] as JsonArray ?? [];

    public static int Inteiro(JsonNode? no)
    {
        try
        {
            return no is JsonValue v && v.TryGetValue<double>(out var d) ? (int)Math.Round(d) : 0;
        }
        catch (Exception ex) when (ex is FormatException or InvalidOperationException)
        {
            return 0;
        }
    }

    public static string Texto(JsonNode? no) => no is JsonValue v && v.TryGetValue<string>(out var s) ? s : string.Empty;

    public static JsonObject? PorId(JsonArray lista, string id) =>
        lista.OfType<JsonObject>().FirstOrDefault(m => Texto(m["id"]) == id);

    /// <summary>
    /// Soma as unidades a um material da ficha com o mesmo nome e valor, ou cria o material. False se a ficha já tem o
    /// máximo de tipos ou a soma passaria de 999.
    /// </summary>
    public static bool Somar(JsonArray lista, string nome, int valor, string nota, int quantidade)
    {
        var igual = lista.OfType<JsonObject>().FirstOrDefault(
            m => string.Equals(Texto(m["name"]), nome, StringComparison.OrdinalIgnoreCase) && Inteiro(m["value"]) == valor);
        if (igual is not null)
        {
            var total = Inteiro(igual["qty"]) + quantidade;
            if (total > RPGuild.Domain.Materiais.MaterialDaCampanha.QuantidadeMaxima)
            {
                return false;
            }

            igual["qty"] = total;
            return true;
        }

        if (lista.Count >= RegrasDeMateriais.MaximoDeTiposNaFicha)
        {
            return false;
        }

        lista.Add(new JsonObject
        {
            ["id"] = Guid.NewGuid().ToString(),
            ["name"] = nome,
            ["value"] = valor,
            ["qty"] = quantidade,
            ["note"] = nota,
        });
        return true;
    }

    /// <summary>
    /// Tira unidades de um material da ficha (e tira o material da lista se zerar). False se não há o bastante.
    /// </summary>
    public static bool Tirar(JsonArray lista, string id, int quantidade)
    {
        var material = PorId(lista, id);
        if (material is null || Inteiro(material["qty"]) < quantidade)
        {
            return false;
        }

        var resta = Inteiro(material["qty"]) - quantidade;
        if (resta <= 0)
        {
            lista.Remove(material);
        }
        else
        {
            material["qty"] = resta;
        }

        return true;
    }

    public static JsonElement ComoElemento(JsonNode no) =>
        JsonDocument.Parse(no.ToJsonString(RegrasDeFicha.Json)).RootElement.Clone();
}
