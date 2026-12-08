namespace RPGuild.Application.Uploads;

public static class TiposDeUpload
{
    public const string Avatar = "avatar";
    public const string Capa = "cover";
    public const string Banner = "banner";
    public const string Retrato = "portrait";
    public const string Documento = "document";
    public const string Mapa = "map";

    public static bool EhSuportado(string? tipo) => tipo is Avatar or Capa or Banner or Retrato or Documento or Mapa;

    /// <summary>
    /// O path de um upload novo, na pasta do usuário: avatars/ para o avatar, campaigns/ para capa e banner,
    /// characters/ para o retrato da ficha, documents/ para as imagens dos documentos, maps/ para a imagem do mapa da
    /// campanha.
    /// </summary>
    public static string GerarPath(string tipo, Guid userId, string contentType) => tipo switch
    {
        Avatar => CaminhoDeAvatar.Gerar(userId, contentType),
        Capa or Banner => CaminhoDeImagemDeCampanha.Gerar(userId, contentType),
        Retrato => CaminhoDeRetrato.Gerar(userId, contentType),
        Documento => CaminhoDeImagemDeDocumento.Gerar(userId, contentType),
        Mapa => CaminhoDeMapa.Gerar(userId, contentType),
        _ => throw new ArgumentException($"Tipo de upload não suportado: {tipo}.", nameof(tipo)),
    };
}
