namespace RPGuild.Application.Uploads;

/// <summary>
/// Imagens aceitas no upload e a extensão do arquivo no storage. A mesma lista está configurada no bucket.
/// </summary>
public static class TiposDeImagem
{
    private static readonly Dictionary<string, string> Extensoes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = "jpg",
        ["image/png"] = "png",
        ["image/webp"] = "webp",
        ["image/gif"] = "gif",
    };

    public static IReadOnlyCollection<string> Permitidos => Extensoes.Keys;

    public static bool EhPermitido(string? contentType) => contentType is not null && Extensoes.ContainsKey(contentType);

    /// <summary>
    /// Imagens aceitas para o mapa da campanha: as mesmas, menos o GIF.
    /// </summary>
    public static IReadOnlyCollection<string> PermitidosNoMapa { get; } = ["image/jpeg", "image/png", "image/webp"];

    public static bool EhPermitidoNoMapa(string? contentType) =>
        contentType is not null && PermitidosNoMapa.Contains(contentType, StringComparer.OrdinalIgnoreCase);

    public static string Extensao(string contentType) =>
        Extensoes.TryGetValue(contentType, out var extensao)
            ? extensao
            : throw new ArgumentException($"Tipo de imagem não permitido: {contentType}.", nameof(contentType));
}
