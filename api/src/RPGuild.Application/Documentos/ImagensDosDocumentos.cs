using System.Text.Json;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Uploads;

namespace RPGuild.Application.Documentos;

/// <summary>
/// As imagens do conteúdo: nós "image" do TipTap com attrs.src = URL pública do storage. Imagem nova precisa estar na
/// pasta documents/ do dono; as que já estavam no documento continuam aceitas. Depois de gravar, o que saiu do conteúdo é
/// apagado do storage, se nenhum outro documento ainda usa.
/// </summary>
public sealed class ImagensDosDocumentos(IDocumentoRepository documentos, IStorageService storage, ILogger<ImagensDosDocumentos> logger)
{
    /// <summary>
    /// Os attrs.src dos nós "image", em qualquer profundidade.
    /// </summary>
    public static IReadOnlySet<string> Srcs(JsonElement conteudo)
    {
        var srcs = new HashSet<string>(StringComparer.Ordinal);
        Coletar(conteudo, srcs);
        return srcs;
    }

    public static IReadOnlySet<string> Srcs(string conteudo)
    {
        using var documento = JsonDocument.Parse(conteudo);
        return Srcs(documento.RootElement);
    }

    /// <summary>
    /// Toda imagem que não estava na versão anterior precisa ser um upload do dono (tipo documento).
    /// </summary>
    public bool NovasSaoDoDono(Guid donoId, JsonElement novo, string anterior)
    {
        var antigas = Srcs(anterior);
        return Srcs(novo)
            .Where(src => !antigas.Contains(src))
            .All(src => CaminhoDeImagemDeDocumento.PertenceAo(donoId, Path(src)));
    }

    /// <summary>
    /// Os paths no storage das imagens do conteúdo (as de fora do storage ficam de fora).
    /// </summary>
    public IReadOnlySet<string> Paths(string conteudo) => Paths(Srcs(conteudo));

    public IReadOnlySet<string> Paths(JsonElement conteudo) => Paths(Srcs(conteudo));

    /// <summary>
    /// Depois do commit: apaga do storage os paths que nenhum documento usa mais. Falha só vai para o log.
    /// </summary>
    public async Task ApagarSemUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken)
    {
        if (paths.Count == 0)
        {
            return;
        }

        IReadOnlyCollection<string> emUso;
        try
        {
            emUso = await documentos.PathsEmUsoAsync(paths, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao conferir se as imagens {Paths} ainda são usadas; nada foi apagado", paths);
            return;
        }

        foreach (var path in paths.Except(emUso))
        {
            // O documento já foi salvo: um arquivo órfão no bucket não justifica falhar a requisição.
            try
            {
                await storage.ApagarAsync(path, cancellationToken);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Falha ao apagar a imagem {Path} do storage", path);
            }
        }
    }

    private string? Path(string src) => CaminhoDeImagemDeDocumento.PathDaUrl(src, storage.ObterUrlPublica);

    private HashSet<string> Paths(IEnumerable<string> srcs) =>
        srcs.Select(Path).OfType<string>().ToHashSet(StringComparer.Ordinal);

    private static void Coletar(JsonElement no, HashSet<string> srcs)
    {
        switch (no.ValueKind)
        {
            case JsonValueKind.Object:
                if (no.TryGetProperty("type", out var tipo) && tipo.ValueKind == JsonValueKind.String && tipo.GetString() == "image"
                    && no.TryGetProperty("attrs", out var attrs) && attrs.ValueKind == JsonValueKind.Object
                    && attrs.TryGetProperty("src", out var src) && src.ValueKind == JsonValueKind.String)
                {
                    srcs.Add(src.GetString()!);
                }

                foreach (var propriedade in no.EnumerateObject())
                {
                    Coletar(propriedade.Value, srcs);
                }

                break;
            case JsonValueKind.Array:
                foreach (var item in no.EnumerateArray())
                {
                    Coletar(item, srcs);
                }

                break;
        }
    }
}
