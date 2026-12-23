using System.Text.RegularExpressions;

namespace RPGuild.Application.Contas;

public static partial class RegrasDePerfil
{
    public const int BioTamanhoMaximo = 300;

    public const int PapelTamanhoMaximo = 8;

    public const int MaximoDeSistemasFavoritos = 10;

    public const int SlugDeSistemaTamanhoMaximo = 20;

    /// <summary>
    /// Como a pessoa costuma jogar: mestre, jogador ou os dois.
    /// </summary>
    public static readonly IReadOnlyList<string> Papeis = ["gm", "player", "both"];

    /// <summary>
    /// Só o formato: o front ignora um sistema que não conhece.
    /// </summary>
    public static bool SlugDeSistemaValido(string? slug) => slug is not null && SlugDeSistema().IsMatch(slug);

    [GeneratedRegex(@"^[a-z0-9-]{1,20}$")]
    private static partial Regex SlugDeSistema();
}
