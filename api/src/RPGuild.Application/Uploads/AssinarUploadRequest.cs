namespace RPGuild.Application.Uploads;

/// <param name="Tipo">Para que é a imagem. "avatar", "capa", "banner", "retrato" ou "documento".</param>
/// <param name="ContentType">Tipo do arquivo que o front vai subir (image/png...).</param>
public sealed record AssinarUploadRequest(string Tipo, string ContentType);
