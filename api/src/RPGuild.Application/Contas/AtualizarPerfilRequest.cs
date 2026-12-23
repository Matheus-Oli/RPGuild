namespace RPGuild.Application.Contas;

/// <param name="AvatarPath">Path no storage (avatars/{userId}/...), ou null para ficar sem avatar.</param>
/// <param name="Bio">Texto curto do perfil, ou null.</param>
/// <param name="CostumaJogarComo">Um dos valores de <see cref="RegrasDePerfil.Papeis"/>, ou null.</param>
/// <param name="SistemasFavoritos">Slugs dos sistemas favoritos; null ou vazio = nenhum.</param>
public sealed record AtualizarPerfilRequest(
    string Nome,
    string Nick,
    string? AvatarPath,
    string? Bio = null,
    string? CostumaJogarComo = null,
    IReadOnlyList<string>? SistemasFavoritos = null);
