using System.Text.Json.Nodes;

namespace RPGuild.Application.Fichas;

/// <summary>
/// JSON Merge Patch (RFC 7396): objeto no patch faz merge recursivo, <c>null</c> apaga a chave e qualquer outro valor
/// substitui o que havia.
/// </summary>
public static class MergePatch
{
    public static JsonNode? Aplicar(JsonNode? alvo, JsonNode? patch)
    {
        if (patch is not JsonObject campos)
        {
            return patch?.DeepClone();
        }

        var resultado = alvo as JsonObject ?? [];
        foreach (var (chave, valor) in campos)
        {
            if (valor is null)
            {
                resultado.Remove(chave);
                continue;
            }

            var atual = resultado[chave];
            resultado.Remove(chave);
            resultado[chave] = Aplicar(atual, valor);
        }

        return resultado;
    }
}
