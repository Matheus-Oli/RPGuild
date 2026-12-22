using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Uploads;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// As imagens dos itens, guardadas no conteúdo pela URL pública do storage. Ficam enquanto o mapa existir, porque o
/// desfazer e as versões antigas podem trazer o item de volta; saem com o mapa ou com a campanha.
/// </summary>
public sealed partial class ImagensDosMapasMentais(
    IMapaMentalRepository mapas, IStorageService storage, ILogger<ImagensDosMapasMentais> logger)
{
    [GeneratedRegex(@"^mindmaps/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|gif)$")]
    private static partial Regex PathDeUpload();

    /// <summary>
    /// Só entra imagem subida pelo site (tipo "mindmap"): um endereço de fora veria quem abre o mapa.
    /// </summary>
    public bool SaoDoSite(IEnumerable<NoDoMapaMental> nos) =>
        nos.All(n => n.Imagem is null || Path(n.Imagem.Url) is not null);

    /// <summary>
    /// Os paths das imagens do mapa (ou de todos os mapas da campanha, sem <paramref name="mapaId"/>) e das versões dele.
    /// </summary>
    public async Task<IReadOnlySet<string>> PathsAsync(Guid campanhaId, Guid? mapaId, CancellationToken cancellationToken) =>
        (await mapas.ConteudosAsync(campanhaId, mapaId, cancellationToken))
            .SelectMany(c => ConteudoDoMapaMental.Ler(c).Nos)
            .Select(n => n.Imagem is null ? null : Path(n.Imagem.Url))
            .OfType<string>()
            .ToHashSet(StringComparer.Ordinal);

    /// <summary>
    /// Depois do commit: apaga do storage os paths que nenhum mapa usa mais. Falha só vai para o log.
    /// </summary>
    public async Task ApagarSemUsoAsync(IReadOnlySet<string> paths, CancellationToken cancellationToken)
    {
        foreach (var path in paths)
        {
            try
            {
                if (!await mapas.UsaImagemAsync(path, cancellationToken))
                {
                    await storage.ApagarAsync(path, cancellationToken);
                }
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Falha ao apagar a imagem {Path} do storage", path);
            }
        }
    }

    private string? Path(string url) =>
        CaminhoDeImagemDeMapaMental.PathDaUrl(url, storage.ObterUrlPublica) is { } path && PathDeUpload().IsMatch(path) ? path : null;
}
