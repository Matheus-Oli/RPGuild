namespace RPGuild.Application.Contas;

/// <summary>
/// O que a pessoa conta de si no perfil. Tudo é opcional e aparece para quem abrir o perfil dela.
/// </summary>
/// <param name="Bio">Texto curto, ou null.</param>
/// <param name="CostumaJogarComo">Um dos valores de <see cref="RegrasDePerfil.Papeis"/>, ou null.</param>
/// <param name="SistemasFavoritos">Slugs dos sistemas, na ordem que a pessoa escolheu.</param>
public sealed record ApresentacaoDoPerfil(string? Bio, string? CostumaJogarComo, IReadOnlyList<string> SistemasFavoritos)
{
    public static readonly ApresentacaoDoPerfil Vazia = new(null, null, []);
}
