using System.Text.Json;
using RPGuild.Application.Conteudo;

namespace RPGuild.Infrastructure.Conteudo;

public sealed class ArquivosDoSeed(ConteudoDndOptions options) : IArquivosDoSeed
{
    private static readonly string[] Origens = ["2024", "legacy"];

    public string Pasta => options.PastaCompleta();

    public async Task<LeituraDoSeed> LerAsync(CancellationToken cancellationToken)
    {
        var registros = new List<RegistroDoSeed>();
        var erros = new List<string>();

        foreach (var origem in Origens)
        {
            var pasta = Path.Combine(Pasta, origem);
            if (!Directory.Exists(pasta))
            {
                continue;
            }

            foreach (var caminho in Directory.GetFiles(pasta, "*.json").Order(StringComparer.Ordinal))
            {
                var arquivo = $"{origem}/{Path.GetFileName(caminho)}";
                try
                {
                    await using var stream = File.OpenRead(caminho);
                    using var documento = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
                    if (documento.RootElement.ValueKind != JsonValueKind.Array)
                    {
                        erros.Add($"{arquivo}: o arquivo precisa ser um array de registros.");
                        continue;
                    }

                    var posicao = 0;
                    foreach (var item in documento.RootElement.EnumerateArray())
                    {
                        posicao++;
                        if (item.ValueKind != JsonValueKind.Object)
                        {
                            erros.Add($"{arquivo} › #{posicao}: o registro precisa ser um objeto.");
                            continue;
                        }

                        registros.Add(Ler(item, arquivo, origem, posicao));
                    }
                }
                catch (JsonException ex)
                {
                    erros.Add($"{arquivo}: JSON inválido ({ex.Message}).");
                }
            }
        }

        return new LeituraDoSeed(registros, erros);
    }

    // Clone: o JsonDocument é descartado ao fim da leitura do arquivo.
    private static RegistroDoSeed Ler(JsonElement item, string arquivo, string pasta, int posicao) => new(
        arquivo,
        pasta,
        posicao,
        Texto(item, "system"),
        Texto(item, "type"),
        Texto(item, "slug"),
        Texto(item, "name"),
        Texto(item, "origin"),
        item.TryGetProperty("version", out var versao) && versao.ValueKind == JsonValueKind.Number && versao.TryGetInt32(out var numero)
            ? numero
            : null,
        item.TryGetProperty("data", out var dados) ? dados.Clone() : null);

    private static string? Texto(JsonElement item, string propriedade) =>
        item.TryGetProperty(propriedade, out var valor) && valor.ValueKind == JsonValueKind.String ? valor.GetString() : null;
}
