namespace RPGuild.Application.Uploads;

/// <param name="Tipo">Para que é a imagem. "avatar", "cover", "banner", "portrait", "document", "map", "mindmap" ou "message".</param>
/// <param name="ContentType">Tipo do arquivo que o front vai subir (image/png...). O mapa não aceita GIF.</param>
public sealed record AssinarUploadRequest(string Tipo, string ContentType);
