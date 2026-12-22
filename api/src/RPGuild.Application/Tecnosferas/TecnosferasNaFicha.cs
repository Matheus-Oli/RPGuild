using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Tecnosferas;

namespace RPGuild.Application.Tecnosferas;

/// <summary>
/// As tecnosferas dentro do <c>data</c> da ficha de Fabula Ultima (<c>data.technospheres</c>): <c>mnemospheres</c>
/// (<c>{id, name, classCatalog, skills, heroic, notes}</c>), <c>hoplospheres</c> (<c>{id, catalog, notes}</c>),
/// <c>slots</c> (por item: espaço e ids das esferas encaixadas) e <c>integrated</c> (ids). O front define o formato.
/// </summary>
internal static class TecnosferasNaFicha
{
    public static JsonObject Bloco(JsonObject dados)
    {
        if (dados["technospheres"] is not JsonObject bloco)
        {
            bloco = new JsonObject();
            dados["technospheres"] = bloco;
        }

        return bloco;
    }

    private static string ChaveDaLista(string tipo) => tipo == EsferaDoBau.Mnemosfera ? "mnemospheres" : "hoplospheres";

    public static JsonArray Lista(JsonObject bloco, string tipo)
    {
        var chave = ChaveDaLista(tipo);
        if (bloco[chave] is not JsonArray lista)
        {
            lista = [];
            bloco[chave] = lista;
        }

        return lista;
    }

    public static int Maximo(string tipo) =>
        tipo == EsferaDoBau.Mnemosfera ? RegrasDeTecnosferas.MaximoDeMnemosferasNaFicha : RegrasDeTecnosferas.MaximoDeHoplosferasNaFicha;

    /// <summary>
    /// Põe a esfera do baú na ficha, com um id novo. False se a ficha já tem o máximo.
    /// </summary>
    public static bool Adicionar(JsonObject dados, EsferaDoBau esfera)
    {
        var lista = Lista(Bloco(dados), esfera.Tipo);
        if (lista.Count >= Maximo(esfera.Tipo))
        {
            return false;
        }

        var origem = JsonNode.Parse(esfera.Payload) as JsonObject ?? [];
        var no = new JsonObject { ["id"] = Guid.NewGuid().ToString() };
        if (esfera.Tipo == EsferaDoBau.Mnemosfera)
        {
            no["name"] = esfera.Nome;
            no["classCatalog"] = origem["classCatalog"]?.DeepClone();
            no["skills"] = origem["skills"]?.DeepClone() ?? new JsonArray();
            no["heroic"] = origem["heroic"]?.DeepClone();
            no["notes"] = origem["notes"]?.DeepClone() ?? string.Empty;
        }
        else
        {
            no["catalog"] = origem["catalog"]?.DeepClone();
            no["notes"] = origem["notes"]?.DeepClone() ?? string.Empty;
        }

        lista.Add(no);
        return true;
    }

    /// <summary>
    /// Tira a esfera da ficha (e dos encaixes e das integradas) e devolve os dados dela para o baú. Null se não há.
    /// </summary>
    public static (string Tipo, string Nome, string Payload)? Retirar(JsonObject dados, string id)
    {
        var bloco = Bloco(dados);
        foreach (var tipo in new[] { EsferaDoBau.Mnemosfera, EsferaDoBau.Hoplosfera })
        {
            var lista = Lista(bloco, tipo);
            var no = lista.OfType<JsonObject>().FirstOrDefault(n => n["id"]?.GetValue<string>() == id);
            if (no is null)
            {
                continue;
            }

            lista.Remove(no);
            DesencaixarETirarDasIntegradas(bloco, id);
            if (tipo == EsferaDoBau.Mnemosfera)
            {
                var nome = no["name"]?.GetValue<string>();
                var payload = new JsonObject
                {
                    ["classCatalog"] = no["classCatalog"]?.DeepClone(),
                    ["skills"] = no["skills"]?.DeepClone() ?? new JsonArray(),
                    ["heroic"] = no["heroic"]?.DeepClone(),
                    ["notes"] = no["notes"]?.DeepClone() ?? string.Empty,
                };
                return (tipo, string.IsNullOrWhiteSpace(nome) ? "Mnemosfera" : nome.Trim(), payload.ToJsonString(RegrasDeFicha.Json));
            }

            var catalogo = no["catalog"]?.GetValue<string>() ?? string.Empty;
            var hoplo = new JsonObject { ["catalog"] = catalogo, ["notes"] = no["notes"]?.DeepClone() ?? string.Empty };
            return (tipo, catalogo, hoplo.ToJsonString(RegrasDeFicha.Json));
        }

        return null;
    }

    private static void DesencaixarETirarDasIntegradas(JsonObject bloco, string id)
    {
        if (bloco["slots"] is JsonObject slots)
        {
            foreach (var (_, slot) in slots)
            {
                if (slot is JsonObject o && o["spheres"] is JsonArray esferas)
                {
                    foreach (var s in esferas.Where(s => s?.GetValue<string>() == id).ToList())
                    {
                        esferas.Remove(s);
                    }
                }
            }
        }

        if (bloco["integrated"] is JsonArray integradas)
        {
            foreach (var s in integradas.Where(s => s?.GetValue<string>() == id).ToList())
            {
                integradas.Remove(s);
            }
        }
    }

    public static JsonElement ComoElemento(JsonNode no) =>
        JsonDocument.Parse(no.ToJsonString(RegrasDeFicha.Json)).RootElement.Clone();
}
