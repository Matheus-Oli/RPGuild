namespace RPGuild.Application.Contas;

/// <summary>
/// Perfil como está guardado, com as preferências de cor (null = o padrão do front). A URL pública do avatar é montada no caso de uso, que conhece o storage.
/// </summary>
public sealed record DadosDoPerfil(Guid Id, string Nome, string Nick, string Email, string? AvatarPath, string? CorDoDado = null, string? CorDaBandeja = null);
