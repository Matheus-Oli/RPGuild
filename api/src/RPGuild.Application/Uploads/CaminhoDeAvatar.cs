namespace RPGuild.Application.Uploads;

/// <summary>
/// Onde fica o avatar no bucket: avatars/{userId}/{guid}.{ext}. Quem escolhe o path é a API, nunca o front.
/// </summary>
public static class CaminhoDeAvatar
{
    private static readonly PastaDoUsuario Pasta = new("avatars");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    /// <summary>
    /// Se o path está dentro da pasta do próprio usuário, sem "..", "." ou segmentos vazios que escapem dela.
    /// </summary>
    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);
}

/// <summary>
/// Onde ficam a capa e o banner de campanha no bucket: campaigns/{userId}/{guid}.{ext}. A pasta é de quem sobe,
/// porque a campanha ainda não existe na hora do upload.
/// </summary>
public static class CaminhoDeImagemDeCampanha
{
    private static readonly PastaDoUsuario Pasta = new("campaigns");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);
}

/// <summary>
/// Onde fica o retrato da ficha no bucket: characters/{userId}/{guid}.{ext}. A pasta é de quem sobe, porque a ficha
/// pode ainda não existir na hora do upload.
/// </summary>
public static class CaminhoDeRetrato
{
    private static readonly PastaDoUsuario Pasta = new("characters");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);
}

/// <summary>
/// Onde ficam as imagens dos documentos no bucket: documents/{userId}/{guid}.{ext}. A pasta é de quem sobe; no
/// conteúdo do documento a imagem vai pela URL pública, e o path é tirado dela (<see cref="PathDaUrl"/>).
/// </summary>
public static class CaminhoDeImagemDeDocumento
{
    private static readonly PastaDoUsuario Pasta = new("documents");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);

    /// <summary>
    /// O path no bucket de uma URL pública de imagem de documento, ou null se a URL não é do storage (ou não é da pasta
    /// documents/). <paramref name="urlPublica"/> monta a URL pública de um path (IStorageService.ObterUrlPublica).
    /// </summary>
    public static string? PathDaUrl(string url, Func<string, string> urlPublica) => Pasta.PathDaUrl(url, urlPublica);
}

/// <summary>
/// Onde fica a imagem do mapa da campanha no bucket: maps/{userId}/{guid}.{ext}. A pasta é de quem sobe (o mestre).
/// </summary>
public static class CaminhoDeMapa
{
    private static readonly PastaDoUsuario Pasta = new("maps");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);
}

/// <summary>
/// Onde ficam as imagens dos itens dos mapas mentais no bucket: mindmaps/{userId}/{guid}.{ext}. Como a do documento, vai
/// no conteúdo pela URL pública.
/// </summary>
public static class CaminhoDeImagemDeMapaMental
{
    private static readonly PastaDoUsuario Pasta = new("mindmaps");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static string? PathDaUrl(string url, Func<string, string> urlPublica) => Pasta.PathDaUrl(url, urlPublica);
}

/// <summary>
/// Onde ficam as fotos das conversas no bucket: messages/{userId}/{guid}.{ext}. A pasta é de quem manda.
/// </summary>
public static class CaminhoDeFotoDeMensagem
{
    private static readonly PastaDoUsuario Pasta = new("messages");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);
}

/// <summary>
/// Onde fica a foto de um grupo no bucket: groups/{userId}/{guid}.{ext}. A pasta é de quem sobe (o dono do grupo).
/// </summary>
public static class CaminhoDeFotoDeGrupo
{
    private static readonly PastaDoUsuario Pasta = new("groups");

    public static string Gerar(Guid userId, string contentType) => Pasta.Gerar(userId, contentType);

    public static bool PertenceAo(Guid userId, string? path) => Pasta.PertenceAo(userId, path);
}

/// <summary>
/// Uma pasta por usuário dentro de uma pasta do bucket ({pasta}/{userId}/{guid}.{ext}).
/// </summary>
internal sealed class PastaDoUsuario(string pasta)
{
    public string Gerar(Guid userId, string contentType) =>
        $"{Prefixo(userId)}{Guid.NewGuid()}.{TiposDeImagem.Extensao(contentType)}";

    public bool PertenceAo(Guid userId, string? path)
    {
        var prefixo = Prefixo(userId);
        if (string.IsNullOrWhiteSpace(path) || !path.StartsWith(prefixo, StringComparison.Ordinal))
        {
            return false;
        }

        var resto = path[prefixo.Length..];
        return resto.Length > 0
            && !resto.Contains('\\')
            && resto.Split('/').All(segmento => segmento is not ("" or "." or ".."));
    }

    /// <summary>
    /// O path de uma URL pública desta pasta, ou null se ela é de outro lugar.
    /// </summary>
    public string? PathDaUrl(string url, Func<string, string> urlPublica)
    {
        var prefixo = urlPublica($"{pasta}/");
        if (!url.StartsWith(prefixo, StringComparison.Ordinal) || url.Contains('?') || url.Contains('#'))
        {
            return null;
        }

        return $"{pasta}/{string.Join('/', url[prefixo.Length..].Split('/').Select(Uri.UnescapeDataString))}";
    }

    private string Prefixo(Guid userId) => $"{pasta}/{userId}/";
}
